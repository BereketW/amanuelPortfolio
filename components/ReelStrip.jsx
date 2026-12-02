"use client";

import { useEffect, useRef, useState } from "react";
import { clips, filmOrder, formatDuration } from "@/lib/reel";
import { usePlayer } from "@/components/Providers";
import { imageUrl, mediaUrl } from "@/lib/media";

/* "The whole reel" as one strip of film: every edit is a frame. The section
   pins for a few screens while scrolling winds the film along its wave; the
   corners read out the frame in the middle, the way a contact sheet would. */

const pad = (n) => String(n).padStart(2, "0");

export default function ReelStrip() {
  const play = usePlayer();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const ribbonRef = useRef(null);
  const [gl, setGl] = useState("on");
  const [active, setActive] = useState(0);
  const [hot, setHot] = useState(-1);

  useEffect(() => {
    let disposed = false;
    // Three.js and the film sheet are only fetched as the strip comes near.
    const boot = async () => {
      const { createRibbon, webglAvailable } = await import("@/components/ribbon");
      if (disposed) return;
      if (!webglAvailable()) {
        setGl("off");
        return;
      }
      // edge printing is set in the page's own face, once it has loaded
      const font = getComputedStyle(document.body).fontFamily;
      await document.fonts.load(`700 40px ${font}`).catch(() => {});
      if (disposed) return;
      ribbonRef.current = createRibbon(stageRef.current, {
        sheetUrl: imageUrl("film"),
        count: filmOrder.length,
        font,
        reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onHover: (f) => setHot(f),
        onActive: (f) => setActive(f),
        onSelect: (f) => play(filmOrder[f]),
      });
      onScroll();
    };

    // progress through the pinned run: 0 at its start, 1 at its end
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el || !ribbonRef.current) return;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      ribbonRef.current.setProgress(run > 0 ? -r.top / run : 0);
    };

    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        boot();
      },
      { rootMargin: "120% 0px" }
    );
    near.observe(sectionRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      disposed = true;
      near.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ribbonRef.current?.destroy();
      ribbonRef.current = null;
    };
  }, [play]);

  const shown = hot >= 0 ? hot : active;
  const c = clips[filmOrder[shown]];

  return (
    <section
      className="strip"
      id="reel"
      ref={sectionRef}
      data-gl={gl}
      style={{ "--frames": filmOrder.length }}
      aria-labelledby="reel-title"
    >
      <h2 id="reel-title" className="sr-only">
        The whole reel
      </h2>

      <div className="strip-pin">
        <div className="strip-stage" ref={stageRef} />

        <p className="strip-hud strip-hud-l num" aria-hidden="true">
          {pad(shown + 1)} / {pad(filmOrder.length)} · {c.client}
        </p>
        <p className="strip-hud strip-hud-r num" aria-hidden="true">
          {c.aspect} · {formatDuration(c.duration)} · {hot >= 0 ? "Click to play" : c.kind}
        </p>
      </div>

      {/* without WebGL: the same frames as a row to swipe through */}
      <div className="strip-fallback">
        {filmOrder.map((id) => (
          <button key={id} type="button" data-play={id}>
            <picture>
              <source type="image/avif" srcSet={mediaUrl(`${id}.avif`)} />
              <img src={mediaUrl(`${id}.webp`)} alt="" width="180" height="240" loading="lazy" />
            </picture>
            <span className="small">{clips[id].client}</span>
          </button>
        ))}
      </div>

      {/* keyboard and screen readers: every frame as a button */}
      <ul className="sr-only" aria-label="Every edit on the strip">
        {filmOrder.map((id, i) => (
          <li key={id}>
            <button
              type="button"
              data-play={id}
              onFocus={() => ribbonRef.current?.focusFrame(i)}
              onBlur={() => ribbonRef.current?.focusFrame(-1)}
            >
              {clips[id].client}: {clips[id].title}, {formatDuration(clips[id].duration)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
