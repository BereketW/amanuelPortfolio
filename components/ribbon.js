// A strip of 35mm film, one frame per edit, laid along a slow wave in 3D and
// twisting about its own length. Scrolling winds the film along the wave; the
// wave itself breathes slowly. Geometry is deformed on the CPU every frame
// (two rows of vertices, re-measured by arc length so frames never stretch),
// so pointer picking hits the real shape.
//
// The look follows a real negative strip: a glossy grey base that catches the
// light as it turns, rounded perforations punched through it, 3:2 pictures
// with a thin dark rule, and edge printing (stock name above, frame numbers
// and arrows below).

import * as THREE from "three";

const COLS = 4; // film sheet: 4 x 4 cells of 3:2 stills, strip order
const ROWS = 4;
const BAND = 0.135; // each perforated edge, as a share of the film's height
const HOLES = 7; // perforations per frame
const EDGE_ROW = 64; // edge-print texture: one row per edge per frame
// a row is as long, relative to its height, as one frame of the strip is
// relative to the printed band, so the lettering keeps its proportions
const EDGE_W = Math.round(EDGE_ROW * ((1 - 2 * BAND) * 1.5 * 1.03) / (BAND * 0.34));

const vertex = /* glsl */ `
  attribute vec3 aNormal;
  varying vec2 vUv;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vN = normalize(aNormal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uSheet;
  uniform sampler2D uEdge;
  uniform float uOffset;
  uniform float uLen;
  uniform float uPitch;
  uniform float uFrameW;
  uniform float uGap;
  uniform float uFrames;
  uniform float uLift;
  uniform float uHot;
  varying vec2 vUv;
  varying vec3 vN;

  float box(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    float x = vUv.x * uLen + uOffset;
    float idx = floor(x / uPitch);
    float local = x - idx * uPitch;           // along this frame, 0..pitch
    float fi = mod(idx, uFrames);
    float v = vUv.y;
    float band = ${BAND.toFixed(3)};

    vec3 base = vec3(0.3, 0.3, 0.305);     // film base, a cool dark grey
    vec3 col = base;
    float gloss = 1.0;                         // how much the light glints here

    if (v < band || v > 1.0 - band) {
      // 0 at the film's outer edge, 1 where the picture starts
      float b = v < band ? v / band : (1.0 - v) / band;
      // perforations: rounded, punched clean through
      float hp = uPitch / ${HOLES}.0;
      float hx = (mod(local + hp * 0.5, hp) - hp * 0.5) / hp;     // -0.5..0.5
      float d = box(vec2(hx * hp, (b - 0.64) * band), vec2(hp * 0.3, band * 0.25), band * 0.08);
      if (d < 0.0) discard;
      // edge printing in the outer strip
      if (b > 0.03 && b < 0.37) {
        float ty = (b - 0.03) / 0.34;
        // upright on both edges: the top row hangs from the film's top edge,
        // the bottom row stands on its bottom edge
        float top = step(0.5, v);
        float row = fi * 2.0 + 1.0 - top;
        float within = top > 0.5 ? ty : 1.0 - ty;
        vec2 euv = vec2(local / uPitch, 1.0 - (row + within) / (uFrames * 2.0));
        float ink = texture2D(uEdge, euv).r;
        col = mix(col, vec3(0.86), ink);
      }
    } else if (local > uGap * 0.5 && local < uGap * 0.5 + uFrameW) {
      vec2 cuv = vec2((local - uGap * 0.5) / uFrameW, (v - band) / (1.0 - 2.0 * band));
      float c = mod(fi, ${COLS}.0);
      float r = floor(fi / ${COLS}.0);
      vec2 suv = vec2((c + cuv.x) / ${COLS}.0, 1.0 - (r + 1.0 - cuv.y) / ${ROWS}.0);
      vec3 pic = texture2D(uSheet, suv).rgb;
      // a thin dark rule around each picture, as on a contact sheet
      vec2 e = min(cuv, 1.0 - cuv) * vec2(uFrameW, 1.0 - 2.0 * band);
      float rule = smoothstep(0.0, 0.018, min(e.x, e.y));
      col = mix(base * 0.55, pic, rule);
      // the frame under the pointer comes up a touch brighter
      col *= 1.0 + 0.06 * uLift * step(abs(fi - uHot), 0.5);
      gloss = 0.35;
    }

    // light: soft key from the upper left, a hard glint where the film faces it
    vec3 n = gl_FrontFacing ? vN : -vN;
    vec3 L = normalize(vec3(-0.35, 0.55, 1.0));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float diff = 0.62 + 0.38 * max(dot(n, L), 0.0);
    float spec = pow(max(dot(n, H), 0.0), 42.0) * 0.55 + pow(max(dot(n, H), 0.0), 6.0) * 0.12;
    col = col * diff + spec * gloss;
    // the back of the film reads dimmer, the picture seen through the base
    if (!gl_FrontFacing) col *= 0.62;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Edge printing, drawn once to a canvas: for frame i, row 2i is the top edge
// (stock name and code), row 2i+1 the bottom edge (frame number, arrows).
function edgeTexture(count, font) {
  const c = document.createElement("canvas");
  c.width = EDGE_W;
  c.height = EDGE_ROW * count * 2;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.textBaseline = "middle";
  const size = EDGE_ROW * 0.8;
  g.font = `700 ${size}px ${font}`;
  const arrow = (x, y) => {
    const s = size * 0.42;
    g.beginPath();
    g.moveTo(x, y - s * 0.6);
    g.lineTo(x + s, y);
    g.lineTo(x, y + s * 0.6);
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < count; i++) {
    const top = (i * 2 + 0.5) * EDGE_ROW;
    const bot = (i * 2 + 1.5) * EDGE_ROW;
    g.fillText("AMANUEL 400", EDGE_W * 0.1, top);
    g.fillText("AT-13", EDGE_W * 0.76, top);
    const n = String(i + 1);
    g.fillText(n, EDGE_W * 0.1, bot);
    arrow(EDGE_W * 0.3, bot);
    g.fillText(`${n}A`, EDGE_W * 0.58, bot);
    arrow(EDGE_W * 0.8, bot);
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export function createRibbon(container, { sheetUrl, count, font, onHover, onActive, onSelect, reduced }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const H = 3.0; // film height
  const frameW = H * (1 - 2 * BAND) * 1.5; // pictures are 3:2
  const gap = H * 0.045;
  const pitch = frameW + gap;
  const SPAN = 34; // length of the curve's parameter
  const SEG = 600;

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array((SEG + 1) * 2 * 3);
  const normals = new Float32Array((SEG + 1) * 2 * 3);
  const uvs = new Float32Array((SEG + 1) * 2 * 2);
  const index = [];
  for (let i = 0; i < SEG; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    index.push(a, b, c, b, d, c);
  }
  geometry.setIndex(index);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aNormal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);

  let needsRender = true;
  const sheet = new THREE.TextureLoader().load(sheetUrl, () => (needsRender = true));
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = renderer.capabilities.getMaxAnisotropy();
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  const edge = edgeTexture(count, font);

  const uniforms = {
    uSheet: { value: sheet },
    uEdge: { value: edge },
    uOffset: { value: 0 },
    uLen: { value: SPAN },
    uPitch: { value: pitch },
    uFrameW: { value: frameW },
    uGap: { value: gap },
    uFrames: { value: count },
    uLift: { value: 0 },
    uHot: { value: -1 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // ---- the wave the film travels along ----
  const curve = (s, t, out) => {
    const k = s / SPAN - 0.5; // -0.5 .. 0.5
    out.set(
      k * 27,
      Math.sin(s * 0.36 + t * 0.11 + 0.9) * 1.05 + Math.sin(s * 0.13 - t * 0.07) * 0.35,
      Math.sin(s * 0.27 - t * 0.09 + 0.4) * 1.9 - 1.6
    );
    return out;
  };

  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const T = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
  const R2 = new THREE.Vector3(), F = new THREE.Vector3(), prev = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const arc = new Float32Array(SEG + 1);
  let lift = 0;
  let hotFrame = -1;
  const ripple = { s: 0, start: -10 };

  const deform = (t) => {
    const age = t - ripple.start;
    let total = 0;
    for (let i = 0; i <= SEG; i++) {
      const s = (i / SEG) * SPAN;
      curve(s, t, P);
      if (i > 0) total += P.distanceTo(prev);
      prev.copy(P);
      arc[i] = total;
      curve(s - 0.04, t, A);
      curve(s + 0.04, t, B);
      T.subVectors(B, A).normalize();
      R.crossVectors(Z, T).normalize();
      N.crossVectors(T, R);
      // the film turns on its length as it rides the wave
      const tw = 0.62 * Math.sin(s * 0.31 + 0.5 + t * 0.13) + 0.18 * Math.sin(s * 0.83 - t * 0.21);
      R2.copy(R).multiplyScalar(Math.cos(tw)).addScaledVector(N, Math.sin(tw));
      F.crossVectors(T, R2).normalize();

      // a ripple runs out from the frame that was clicked
      if (age > 0 && age < 1.6) {
        const d = Math.abs(s - ripple.s);
        const k = age / 1.6;
        P.addScaledVector(F, 0.5 * Math.sin(d * 2.2 - age * 9) * Math.exp(-d * 0.3) * (1 - k) * smooth(0, 0.06, k));
      }

      positions.set([P.x + R2.x * H * 0.5, P.y + R2.y * H * 0.5, P.z + R2.z * H * 0.5], i * 6);
      positions.set([P.x - R2.x * H * 0.5, P.y - R2.y * H * 0.5, P.z - R2.z * H * 0.5], i * 6 + 3);
      normals.set([F.x, F.y, F.z, F.x, F.y, F.z], i * 6);
    }
    // measure the film by its real length so every frame keeps its 3:2
    for (let i = 0; i <= SEG; i++) {
      const u = arc[i] / total;
      uvs[i * 4] = u;
      uvs[i * 4 + 1] = 1;
      uvs[i * 4 + 2] = u;
      uvs[i * 4 + 3] = 0;
    }
    uniforms.uLen.value = total;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aNormal.needsUpdate = true;
    geometry.attributes.uv.needsUpdate = true;
  };

  // arc position of the point on the film nearest the middle of the screen
  const middleArc = () => {
    let best = 0, bestD = Infinity;
    for (let i = 0; i <= SEG; i += 4) {
      const x = (positions[i * 6] + positions[i * 6 + 3]) * 0.5;
      const d = Math.abs(x);
      if (d < bestD) (bestD = d), (best = i);
    }
    return arc[best];
  };

  // ---- sizing ----
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // about three frames across a wide screen, as many as fit on a narrow one
    group.scale.setScalar(1.42 * Math.min(1, Math.max((w / h) / 1.6, 0.6)));
    // the wave rides a little above its axis; sit it on the screen's middle
    group.position.y = w / h < 1 ? -0.9 : -0.45;
    needsRender = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- pointer ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerInside = false;
  let lastPointer = null;

  const pick = (clientX, clientY) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(mesh, false)[0];
    if (!hit || !hit.uv) return null;
    const v = hit.uv.y;
    if (v < BAND || v > 1 - BAND) return null;
    const x = hit.uv.x * uniforms.uLen.value + uniforms.uOffset.value;
    const frame = ((Math.floor(x / pitch) % count) + count) % count;
    return { frame, s: (hit.uv.x * SPAN) };
  };

  const setHot = (f, x, y) => {
    if (f !== hotFrame) {
      hotFrame = f;
      if (f >= 0) uniforms.uHot.value = f;
      onHover?.(f, x, y);
    }
  };

  const onMove = (e) => {
    pointerInside = true;
    lastPointer = e;
    const hit = pick(e.clientX, e.clientY);
    setHot(hit ? hit.frame : -1, e.clientX, e.clientY);
    renderer.domElement.style.cursor = hit ? "pointer" : "";
  };
  const onLeave = () => {
    pointerInside = false;
    lastPointer = null;
    setHot(-1);
  };
  const onClick = (e) => {
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    ripple.s = hit.s;
    ripple.start = clock.getElapsedTime();
    onSelect?.(hit.frame);
  };
  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("pointerleave", onLeave);
  renderer.domElement.addEventListener("click", onClick);

  // ---- winding: progress 0..1 brings frame 1 .. frame N to the middle ----
  let progress = 0;
  let focus = null; // a frame chosen from the keyboard list overrides scroll
  const offsetFor = (frame) => frame * pitch + gap * 0.5 + frameW * 0.5 - middleArc();
  const setProgress = (p) => {
    progress = Math.min(1, Math.max(0, p));
    needsRender = true;
  };
  const focusFrame = (f) => {
    focus = f < 0 ? null : f;
    if (f >= 0) setHot(f);
    else if (!pointerInside) setHot(-1);
  };

  // ---- loop ----
  const clock = new THREE.Clock();
  let running = false;
  let raf = 0;
  let active = -1;
  let first = true;

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = reduced ? 0 : clock.getElapsedTime();

    deform(t);
    const want = offsetFor(focus ?? progress * (count - 1));
    const cur = uniforms.uOffset.value;
    uniforms.uOffset.value = first ? want : cur + (want - cur) * Math.min(1, dt * (reduced ? 20 : 5));
    first = false;

    lift += ((hotFrame >= 0 ? 1 : 0) - lift) * Math.min(1, dt * 8);
    uniforms.uLift.value = lift;

    // which frame sits in the middle of the screen
    const mid = Math.floor((middleArc() + uniforms.uOffset.value) / pitch);
    const m = ((mid % count) + count) % count;
    if (m !== active) {
      active = m;
      onActive?.(m);
    }

    // keep the frame under a still pointer as the film moves
    if (lastPointer && pointerInside) {
      const hit = pick(lastPointer.clientX, lastPointer.clientY);
      setHot(hit ? hit.frame : -1, lastPointer.clientX, lastPointer.clientY);
    }
    renderer.render(scene, camera);
    needsRender = false;
  };

  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) {
      running = true;
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    } else if (!e.isIntersecting && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  });
  io.observe(container);

  // one still frame straight away so the strip is never blank
  deform(0);
  uniforms.uOffset.value = offsetFor(0);
  renderer.render(scene, camera);

  return {
    setProgress,
    focusFrame,
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("click", onClick);
      geometry.dispose();
      material.dispose();
      sheet.dispose();
      edge.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
