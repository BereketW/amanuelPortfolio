"use client";

import { useEffect, useRef, useState } from "react";
import { clips, poster, projectFacts, reelProjects } from "@/lib/reel";
import { reducedMotion, saveData, videoUrl } from "@/lib/media";

/* "The whole reel": every client as one project. On wide screens the
   project's name, note and figures sit pinned on the left while its footage
   scrolls past on the right; the frame nearest the middle of the screen is
   lit and the rest stay dimmed. On phones each project is a card. */

function Facts({ project }) {
  return (
    <ul className="reel-facts">
      {projectFacts(project).map((f) => (
        <li key={f.label}>
          <span className="reel-value num">{f.value}</span>
          <span className="reel-label">{f.label}</span>
        </li>
      ))}
    </ul>
  );
}

function kindOf(project) {
  return [...new Set(project.clips.map((id) => clips[id].kind))].join(" · ");
}

export default function Reel() {
  const [active, setActive] = useState(0);
  const sectionRef = useRef(null);
  const frameRefs = useRef([]);
  const videoRefs = useRef({});

  // The lit frame is the last one whose top has passed the middle of the screen.
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = window.innerHeight * 0.5;
      let next = 0;
      frameRefs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= mid) next = i;
      });
      setActive((a) => (a === next ? a : next));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(measure));
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Posters for the lit project and its neighbours; only the lit project's
  // footage streams, and only while the section is on screen.
  useEffect(() => {
    const still = reducedMotion() || saveData();
    let visible = false;
    let alive = true;
    const sync = () => {
      reelProjects.forEach((p, i) => {
        p.clips.forEach((id) => {
          const v = videoRefs.current[id];
          if (!v) return;
          if (visible && Math.abs(i - active) <= 1 && !v.getAttribute("poster")) v.poster = poster(id);
          if (i === active && visible && !still) {
            const go = () => alive && visible && v.play().catch(() => {});
            if (v.getAttribute("src")) go();
            else
              videoUrl(id).then((url) => {
                if (!alive) return;
                v.src = url;
                go();
              });
          } else {
            v.pause();
          }
        });
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        sync();
      },
      { rootMargin: "50% 0px" }
    );
    io.observe(sectionRef.current);
    sync();
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [active]);

  return (
    <section className="reel" id="reel" ref={sectionRef} aria-labelledby="reel-title">
      <header className="reel-head">
        <span className="reel-eyebrow">The • reel</span>
        <div className="reel-heading">
          <h2 id="reel-title">The whole reel</h2>
          <span className="reel-count num" aria-label={`${reelProjects.length} clients`}>
            ({String(reelProjects.length).padStart(2, "0")})
          </span>
        </div>
        <p className="reel-sub">Every client, every edit. Scroll through, then click any frame to watch it with sound.</p>
      </header>

      <div className="reel-body">
        <div className="reel-info" aria-live="polite">
          {reelProjects.map((p, i) => (
            <div className="reel-item" key={p.client} data-on={i === active} aria-hidden={i !== active}>
              <span className="reel-kind">{kindOf(p)}</span>
              <h3 className="reel-title">{p.client}</h3>
              <p className="reel-about">{p.about}</p>
              <Facts project={p} />
            </div>
          ))}
        </div>

        <ol className="reel-frames">
          {reelProjects.map((p, i) => {
            const wide = clips[p.clips[0]].aspect === "16:9";
            return (
              <li
                key={p.client}
                className="reel-card"
                data-on={i === active}
                ref={(el) => (frameRefs.current[i] = el)}
              >
                <button
                  type="button"
                  className="reel-frame"
                  data-play={p.clips[0]}
                  data-wide={wide}
                  style={{ "--field": clips[p.clips[0]].field }}
                  aria-label={`Play ${p.client}: ${clips[p.clips[0]].title}, with sound`}
                >
                  {(wide ? p.clips.slice(0, 1) : p.clips).map((id) => (
                    <video
                      key={id}
                      ref={(el) => (videoRefs.current[id] = el)}
                      muted
                      loop
                      playsInline
                      preload="none"
                      aria-hidden="true"
                    />
                  ))}
                </button>
                {/* phones: the project's details sit under its frame */}
                <div className="reel-card-info">
                  <span className="reel-kind">{kindOf(p)}</span>
                  <h3 className="reel-title">{p.client}</h3>
                  <p className="reel-about">{p.about}</p>
                  <Facts project={p} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
