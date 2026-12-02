// A strip of 35mm-style film carrying eight frames from each edit, drifting
// along a slow curve in 3D and twisting about its own axis. The film slides
// along the curve; the curve itself stays put. Geometry is deformed on the CPU
// every frame (two rows of vertices), so pointer picking hits the real shape.

import * as THREE from "three";

const FRAMES_PER_CLIP = 8;
const ATLAS_COLS = 8;
const ATLAS_ROWS = 16; // atlas is padded to 16 rows; the first `clipCount` are used

const vertex = /* glsl */ `
  attribute float aShade;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vUv = uv;
    vShade = aShade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uOffset;
  uniform float uLen;
  uniform float uPitch;
  uniform float uFrameW;
  uniform float uFrames;
  uniform float uHoverClip;
  uniform float uHoverMix;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    float x = vUv.x * uLen + uOffset;
    float idx = floor(x / uPitch);
    float local = x - idx * uPitch;
    float fi = mod(idx, uFrames);
    float clip = floor(fi / ${FRAMES_PER_CLIP}.0);
    float v = vUv.y;
    float band = 0.12;

    vec3 film = vec3(0.075, 0.078, 0.075);
    vec3 col = film;

    if (v < band || v > 1.0 - band) {
      // Sprocket holes: four per frame, rounded, punched through the film.
      float hx = fract(x / (uPitch * 0.25));
      float hy = v < band ? v / band : (1.0 - v) / band;
      vec2 q = abs(vec2(hx - 0.5, hy - 0.52)) - vec2(0.16, 0.2);
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06;
      if (d < 0.0) discard;
    } else if (local < uFrameW) {
      vec2 cuv = vec2(local / uFrameW, (v - band) / (1.0 - 2.0 * band));
      float c = mod(fi, ${ATLAS_COLS}.0);
      float r = floor(fi / ${ATLAS_COLS}.0);
      vec2 auv = vec2((c + cuv.x) / ${ATLAS_COLS}.0, 1.0 - (r + 1.0 - cuv.y) / ${ATLAS_ROWS}.0);
      col = texture2D(uAtlas, auv).rgb;

      // While one clip is pointed at, the others fall back toward the film base.
      float other = step(0.5, abs(clip - uHoverClip)) * uHoverMix;
      float grey = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, mix(vec3(grey), film, 0.45), other * 0.75);
    }

    // Light falls off as the film turns away; the back of the film is dimmer.
    col *= mix(0.55, 1.05, vShade);
    if (!gl_FrontFacing) col *= 0.55;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createRibbon(container, { atlasUrl, clipCount, onHover, onSelect, reduced }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  // Full sharpness on desktop; phones cap at 1.5x to keep the GPU cool.
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const frames = clipCount * FRAMES_PER_CLIP;
  const H = 2.0; // film height
  const frameW = H * (1 - 2 * 0.12) * 0.75; // picture area is 3:4
  const pitch = frameW + 0.07;
  const LEN = 30; // visible length of the strip along the curve
  const SEG = 700;
  const runLen = pitch * FRAMES_PER_CLIP;
  const loopLen = pitch * frames;

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array((SEG + 1) * 2 * 3);
  const uvs = new Float32Array((SEG + 1) * 2 * 2);
  const shade = new Float32Array((SEG + 1) * 2);
  const index = [];
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG;
    uvs.set([u, 1, u, 0], i * 4);
    if (i < SEG) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      index.push(a, b, c, b, d, c);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute("aShade", new THREE.BufferAttribute(shade, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);

  const texture = new THREE.TextureLoader().load(atlasUrl, () => (needsRender = true));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.minFilter = THREE.LinearMipmapLinearFilter;

  const uniforms = {
    uAtlas: { value: texture },
    uOffset: { value: 0 },
    uLen: { value: LEN },
    uPitch: { value: pitch },
    uFrameW: { value: frameW },
    uFrames: { value: frames },
    uHoverClip: { value: -1 },
    uHoverMix: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // ---- the curve the film travels along ----
  const curve = (s, t, out) => {
    const k = s / LEN - 0.5; // -0.5 .. 0.5
    out.set(
      k * 26,
      -k * 4.2 + Math.sin(s * 0.32 + t * 0.15) * 1.25,
      Math.sin(s * 0.21 - t * 0.12) * 2.6 - 1.2
    );
    return out;
  };

  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const T = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
  const R2 = new THREE.Vector3(), F = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const lifts = new Float32Array(clipCount);
  const ripple = { s: 0, start: -10 };

  const deform = (t) => {
    const offset = uniforms.uOffset.value;
    const age = t - ripple.start;
    for (let i = 0; i <= SEG; i++) {
      const s = (i / SEG) * LEN;
      curve(s, t, P);
      curve(s - 0.05, t, A);
      curve(s + 0.05, t, B);
      T.subVectors(B, A).normalize();
      R.crossVectors(Z, T).normalize();
      N.crossVectors(T, R);
      const tw = 0.95 * Math.sin(s * 0.27 + 0.7 + t * 0.2) + 0.25 * Math.sin(s * 0.9 - t * 0.35);
      R2.copy(R).multiplyScalar(Math.cos(tw)).addScaledVector(N, Math.sin(tw));
      F.crossVectors(T, R2); // face normal

      // Lift the run of frames that belongs to the clip under the pointer.
      const rel = (((s + offset) % loopLen) + loopLen) % loopLen;
      const clip = Math.floor(rel / runLen);
      const p = rel - clip * runLen;
      const w = smooth(0, pitch * 0.9, p) * smooth(0, pitch * 0.9, runLen - p);
      let dz = lifts[clip] * w * 0.9;

      // A ripple runs out from the frame that was clicked.
      if (age > 0 && age < 1.6) {
        const d = Math.abs(s - ripple.s);
        const k = age / 1.6;
        dz += 0.55 * Math.sin(d * 2.4 - age * 9) * Math.exp(-d * 0.35) * (1 - k) * smooth(0, 0.06, k);
      }
      P.addScaledVector(F, dz * (F.z >= 0 ? 1 : -1));

      positions[i * 6 + 0] = P.x + R2.x * H * 0.5;
      positions[i * 6 + 1] = P.y + R2.y * H * 0.5;
      positions[i * 6 + 2] = P.z + R2.z * H * 0.5;
      positions[i * 6 + 3] = P.x - R2.x * H * 0.5;
      positions[i * 6 + 4] = P.y - R2.y * H * 0.5;
      positions[i * 6 + 5] = P.z - R2.z * H * 0.5;
      const lit = Math.abs(F.z);
      shade[i * 2] = lit;
      shade[i * 2 + 1] = lit;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aShade.needsUpdate = true;
  };

  // ---- sizing: lay the strip more steeply on tall screens ----
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const portrait = w / h < 1;
    group.rotation.z = portrait ? -0.95 : 0;
    group.scale.setScalar(portrait ? 0.62 : Math.min(1, (w / h) / 1.6 + 0.1));
    needsRender = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---- pointer ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverClip = -1;
  let pointerInside = false;
  let lastPointer = null;

  const pick = (clientX, clientY) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(mesh, false)[0];
    if (!hit || !hit.uv) return null;
    const v = hit.uv.y;
    const x = hit.uv.x * LEN + uniforms.uOffset.value;
    const rel = ((x % loopLen) + loopLen) % loopLen;
    if (v < 0.04 || v > 0.96) return null;
    return { clip: Math.floor(rel / runLen), s: hit.uv.x * LEN };
  };

  const setHover = (clip, x, y) => {
    if (clip !== hoverClip) {
      hoverClip = clip;
      if (clip >= 0) uniforms.uHoverClip.value = clip;
    }
    onHover?.(clip, x, y);
  };

  const onMove = (e) => {
    pointerInside = true;
    lastPointer = e;
    const hit = pick(e.clientX, e.clientY);
    setHover(hit ? hit.clip : -1, e.clientX, e.clientY);
    renderer.domElement.style.cursor = hit ? "pointer" : "";
  };
  const onLeave = () => {
    pointerInside = false;
    lastPointer = null;
    setHover(-1);
  };
  const onClick = (e) => {
    const hit = pick(e.clientX, e.clientY);
    if (!hit) return;
    ripple.s = hit.s;
    ripple.start = clock.getElapsedTime();
    onSelect?.(hit.clip);
  };
  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("pointerleave", onLeave);
  renderer.domElement.addEventListener("click", onClick);

  // ---- external control: bring a clip to the middle and light it ----
  let target = null;
  const focusClip = (clip) => {
    if (clip < 0) {
      target = null;
      if (!pointerInside) setHover(-1);
      return;
    }
    uniforms.uHoverClip.value = clip;
    hoverClip = clip;
    // put the middle of that clip's run at the middle of the visible strip
    const want = clip * runLen + runLen / 2 - LEN / 2;
    const cur = uniforms.uOffset.value;
    let delta = (((want - cur) % loopLen) + loopLen) % loopLen;
    if (delta > loopLen / 2) delta -= loopLen;
    target = cur + delta;
  };

  // ---- loop ----
  const clock = new THREE.Clock();
  let running = false;
  let raf = 0;
  let needsRender = true;
  let speed = 0.55;

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    const scrollV = window.__lenis?.velocity ?? 0;
    const wantSpeed = hoverClip >= 0 ? 0.08 : 0.55;
    speed += (wantSpeed - speed) * 0.06;
    if (target !== null) {
      const d = target - uniforms.uOffset.value;
      uniforms.uOffset.value += d * Math.min(1, dt * 4);
      if (Math.abs(d) < 0.01) target = null;
    } else if (!reduced) {
      uniforms.uOffset.value += dt * speed + scrollV * 0.012;
    }

    for (let c = 0; c < clipCount; c++) {
      const want = c === hoverClip ? 1 : 0;
      lifts[c] += (want - lifts[c]) * Math.min(1, dt * 7);
    }
    uniforms.uHoverMix.value += ((hoverClip >= 0 ? 1 : 0) - uniforms.uHoverMix.value) * Math.min(1, dt * 6);

    deform(reduced ? 0 : t);
    // keep the hovered clip under a still pointer as the film drifts
    if (lastPointer && pointerInside && target === null) {
      const hit = pick(lastPointer.clientX, lastPointer.clientY);
      const c = hit ? hit.clip : -1;
      if (c !== hoverClip) setHover(c, lastPointer.clientX, lastPointer.clientY);
    }
    renderer.render(scene, camera);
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

  // Render one still frame immediately so the strip is never blank.
  deform(0);
  renderer.render(scene, camera);

  return {
    focusClip,
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("click", onClick);
      geometry.dispose();
      material.dispose();
      texture.dispose();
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
