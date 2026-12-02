"use client";

import { useEffect, useRef, useState } from "react";
import { clips, formatDuration, poster } from "@/lib/reel";
import { reducedMotion, saveData, videoUrl } from "@/lib/media";
import { site } from "@/lib/site";

const links = [
  ["Work", "#work"],
  ["Reel", "#reel"],
  ["Process", "#process"],
  ["About", "#about"],
  ["Contact", "#contact"],
];

// The name holds the corners; the footage cuts beneath it. The words that go
// with each cut live in the pinned layer too, so no text ever scrolls under
// the name: only footage passes behind it.
const screens = [
  { id: "p01", alt: "Amharic explainer reel: a presenter with kinetic captions" },
  { id: "p05", alt: "Marketing explainer reel with cut-out graphics" },
  { id: "l04", alt: "Talking-head YouTube episode with animated titles" },
];

function Meta({ id }) {
  const c = clips[id];
  return (
    <span className="caption num">
      <b>{c.client}</b> · {c.kind} · {c.aspect} · {formatDuration(c.duration)}
    </span>
  );
}

export default function Hero() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const videoRefs = useRef([]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const panels = el.querySelectorAll(".hp");
      const mid = window.innerHeight * 0.55;
      let a = 0;
      panels.forEach((p, i) => {
        if (p.getBoundingClientRect().top < mid) a = i;
      });
      setActive(a);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Only the clip on top of the monitor plays. The first one waits until the
  // page has painted and gone idle, so its poster (preloaded) is what the
  // visitor sees first and the video never competes with the first paint.
  useEffect(() => {
    // the next cut's poster is fetched one step ahead
    videoRefs.current.forEach((v, i) => {
      if (v && i <= active + 1 && !v.getAttribute("poster")) v.poster = poster(screens[i].id);
    });
    if (reducedMotion() || saveData()) return;
    let alive = true;
    const run = () =>
      videoRefs.current.forEach((v, i) => {
        if (!v) return;
        if (i === active) {
          const start = () => alive && v.play().catch(() => {});
          if (v.getAttribute("src")) start();
          else
            videoUrl(screens[i].id).then((url) => {
              if (!alive) return;
              v.src = url;
              start();
            });
        } else {
          v.pause();
        }
      });
    if (document.readyState === "complete") run();
    else {
      const onLoad = () => (window.requestIdleCallback || setTimeout)(run, { timeout: 1200 });
      window.addEventListener("load", onLoad, { once: true });
      return () => {
        alive = false;
        window.removeEventListener("load", onLoad);
      };
    }
    return () => {
      alive = false;
    };
  }, [active]);

  const slot = (i) => ({
    className: "hero-say",
    "data-on": active === i,
    inert: active !== i ? true : undefined,
    "aria-hidden": active !== i ? true : undefined,
  });

  return (
    <section className="hero" id="top" ref={ref} aria-label="Introduction">
      {/* The first frame of the monitor is the largest thing on the first screen. */}
      <link rel="preload" as="image" href={poster(screens[0].id, { format: "webp" })} fetchPriority="high" />
      <div className="hero-pin">
        <h1 className="display">
          <span className="hero-word w1">
            Amanuel
          </span>{" "}
          <span className="hero-word w2">
            Teferi
          </span>
          <span className="sr-only">, video editor</span>
        </h1>

        <div className="hero-slot">
          <div {...slot(0)}>
            <div data-reveal>
              <p>Video editor for brands and creators. Short reels to long episodes, captioned in Amharic and English.</p>
              <div className="hp-actions">
                <button className="btn" type="button" data-play="showreel">
                  Watch the showreel <span className="btn-mark" aria-hidden="true" />
                </button>
                <a className="link" href="#contact">
                  Start a project
                </a>
              </div>
              <p className="hp-ge ge" lang="am">
                {site.nameAmharic}
              </p>
            </div>
          </div>
          <div {...slot(1)}>
            <p>Vertical for the feed, wide for the long watch.</p>
            <Meta id="p05" />
          </div>
          <div {...slot(2)}>
            <p>Wide and long when the story needs the room.</p>
            <Meta id="l04" />
          </div>
        </div>

        <nav className="hp-index" aria-label="Sections" data-on={active === 0} inert={active !== 0 ? true : undefined}>
          <div data-reveal>
            {links.map(([label, href]) => (
              <a key={href} className="link" href={href}>
                {label}
              </a>
            ))}
          </div>
        </nav>
        {/* One program monitor: it holds its place and cuts between clips,
            changing shape from tall to vertical to wide as the edit does. */}
        <div className="hero-monitor" data-shape={active} data-play={screens[active].id}>
          {screens.map((s, i) => (
            <div key={s.id} className="hm-layer" data-on={i <= active} style={{ zIndex: i + 1 }}>
              <video
                ref={(v) => (videoRefs.current[i] = v)}
                poster={i === 0 ? poster(s.id, { format: "webp" }) : undefined}
                muted
                loop
                playsInline
                preload="none"
                aria-label={s.alt}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Spacers: the scroll distance each cut is held for. */}
      <div className="hero-panels" aria-hidden="true">
        {screens.map((s, i) => (
          <div key={s.id} className={`hp hp-${i + 1}`} />
        ))}
      </div>
    </section>
  );
}
