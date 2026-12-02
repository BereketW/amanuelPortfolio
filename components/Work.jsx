"use client";

import { useEffect, useRef, useState } from "react";
import Clip from "@/components/Clip";
import { clips, formatDuration, poster } from "@/lib/reel";
import { reducedMotion, saveData, videoUrl } from "@/lib/media";

const work = ["p02", "p03", "l01", "p07", "p08"];

export default function Work() {
  const sectionRef = useRef(null);
  const videoRefs = useRef([]);
  const [active, setActive] = useState(0);

  // The pinned stage holds while the section scrolls; each project gets an
  // equal share of that distance.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el || window.innerWidth <= 760) return;
      const r = el.getBoundingClientRect();
      const travel = el.offsetHeight - window.innerHeight;
      const p = travel > 0 ? Math.min(0.999, Math.max(0, -r.top / travel)) : 0;
      setActive(Math.floor(p * work.length));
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

  // Only the clip on top plays, and only while the stage is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    let visible = false;
    const still = reducedMotion() || saveData();
    const sync = () => {
      videoRefs.current.forEach((v, i) => {
        if (!v) return;
        if (i === active && visible && !still) {
          const go = () => visible && v.play().catch(() => {});
          if (v.getAttribute("src")) go();
          else videoUrl(work[i]).then((url) => {
            v.src = url;
            go();
          });
        } else {
          v.pause();
        }
      });
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && window.innerWidth > 760;
      sync();
    });
    // Posters come in only as the stage approaches, one cut ahead of the current.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        videoRefs.current.forEach((v, i) => {
          if (v && i <= active + 1 && !v.getAttribute("poster")) v.poster = poster(work[i]);
        });
      },
      { rootMargin: "120% 0px" }
    );
    io.observe(el);
    near.observe(el);
    sync();
    return () => {
      io.disconnect();
      near.disconnect();
    };
  }, [active]);

  const jump = (i) => {
    const el = sectionRef.current;
    const travel = el.offsetHeight - window.innerHeight;
    const y = el.offsetTop + (travel * (i + 0.5)) / work.length;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const current = clips[work[active]];

  return (
    <section className="work" id="work" ref={sectionRef} aria-labelledby="work-title">
      <div className="work-stage">
        <div className="work-left">
          <h2 id="work-title" className="head" data-split="lines">
            Selected
            <br />
            edits
          </h2>

          <ol className="work-index work-index-desktop">
            {work.map((id, i) => {
              const c = clips[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="work-row"
                    aria-current={i === active}
                    onClick={() => (i === active ? null : jump(i))}
                    data-play={i === active ? id : undefined}
                  >
                    <span className="work-mark" aria-hidden="true" />
                    <span className="work-name">{c.client}</span>
                    <span className="work-kind num">
                      {c.kind} · {c.aspect}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="work-right" style={{ background: current.field }}>
          {work.map((id, i) => {
            const c = clips[id];
            return (
              <div
                key={id}
                className="work-layer"
                data-on={i <= active}
                data-aspect={c.aspect}
                style={{ background: c.field, zIndex: i + 1 }}
              >
                <video
                  ref={(v) => (videoRefs.current[i] = v)}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-label={`${c.client}: ${c.title}`}
                />
                <button
                  type="button"
                  className="work-play"
                  data-play={id}
                  aria-label={`Play ${c.client}, ${c.title}, with sound`}
                  tabIndex={i === active ? 0 : -1}
                />
              </div>
            );
          })}
          <p className="work-meta num" aria-live="polite">
            {current.title} · {formatDuration(current.duration)}
          </p>
        </div>

        {/* Phone: each project simply stacks as footage and a line. */}
        <ol className="work-stack">
          {work.map((id) => {
            const c = clips[id];
            return (
              <li key={id} className="work-item" data-aspect={c.aspect} data-play={id}>
                <Clip id={id} alt={`${c.client}: ${c.title}`} />
                <h3>{c.client}</h3>
                <p className="num">
                  {c.title} · {c.aspect} · {formatDuration(c.duration)}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
