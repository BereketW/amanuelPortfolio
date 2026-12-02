"use client";

import { useEffect, useRef, useState } from "react";
import { atlasOrder, clips, formatDuration } from "@/lib/reel";
import { usePlayer } from "@/components/Providers";
import { mediaUrl } from "@/lib/media";

export default function ReelStrip() {
  const play = usePlayer();
  const stageRef = useRef(null);
  const labelRef = useRef(null);
  const ribbonRef = useRef(null);
  const [gl, setGl] = useState("on");
  const [hot, setHot] = useState(-1);

  useEffect(() => {
    let disposed = false;
    // Three.js and the frame atlas are only fetched as the strip comes near.
    const boot = async () => {
      const { createRibbon, webglAvailable } = await import("@/components/ribbon");
      if (disposed) return;
      if (!webglAvailable()) {
        setGl("off");
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stage = stageRef.current;
      ribbonRef.current = createRibbon(stage, {
        atlasUrl: mediaUrl("atlas.webp"),
        clipCount: atlasOrder.length,
        reduced,
        onHover: (clip, x, y) => {
          setHot(clip);
          const label = labelRef.current;
          if (!label) return;
          if (clip < 0) {
            label.dataset.on = "false";
            return;
          }
          const c = clips[atlasOrder[clip]];
          label.textContent = [c.client, c.kind !== c.client && c.kind, formatDuration(c.duration), "click to play"]
            .filter(Boolean)
            .join(" · ");
          const r = stage.getBoundingClientRect();
          if (x !== undefined) {
            const lx = Math.min(x - r.left + 16, r.width - label.offsetWidth - 8);
            label.style.transform = `translate(${lx}px, ${y - r.top + 18}px)`;
          }
          label.dataset.on = "true";
        },
        onSelect: (clip) => play(atlasOrder[clip]),
      });
    };
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        boot();
      },
      { rootMargin: "120% 0px" }
    );
    near.observe(stageRef.current);
    return () => {
      disposed = true;
      near.disconnect();
      ribbonRef.current?.destroy();
      ribbonRef.current = null;
    };
  }, [play]);

  const focusClip = (i) => {
    ribbonRef.current?.focusClip(i);
    setHot(i);
  };


  return (
    <section className="strip" id="reel" data-gl={gl} aria-labelledby="reel-title">
      <div className="strip-head">
        <h2 id="reel-title" className="head" data-split="lines">
          The whole reel
        </h2>
        <p data-reveal>
          Thirteen edits. Point at a frame to see
          whose it is; click to play.
        </p>
      </div>

      <div className="strip-stage" ref={stageRef}>
        <div className="strip-label" ref={labelRef} aria-hidden="true" />
      </div>

      <div className="strip-fallback">
        {atlasOrder.map((id) => (
          <button key={id} type="button" data-play={id}>
            <picture>
              <source type="image/avif" srcSet={mediaUrl(`${id}.avif`)} />
              <img src={mediaUrl(`${id}.webp`)} alt="" width="180" height="240" loading="lazy" />
            </picture>
            <span className="small">{clips[id].client}</span>
          </button>
        ))}
      </div>

      <ul className="strip-index" data-reveal aria-label="Every edit on the strip">
        {atlasOrder.map((id, i) => {
          const c = clips[id];
          return (
            <li key={id}>
              <button
                type="button"
                data-play={id}
                data-hot={hot === i}
                onMouseEnter={() => focusClip(i)}
                onMouseLeave={() => focusClip(-1)}
                onFocus={() => focusClip(i)}
                onBlur={() => focusClip(-1)}
              >
                <span className="strip-name">
                  {c.client}
                  <span className="small">{c.client === c.title ? "Amanuel’s own cut" : c.title}</span>
                </span>
                <span className="num small">
                  {c.aspect} · {formatDuration(c.duration)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
