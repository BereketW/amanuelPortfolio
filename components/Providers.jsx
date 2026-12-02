"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { clips, formatDuration, poster } from "@/lib/reel";
import { videoUrl } from "@/lib/media";

const PlayerContext = createContext(() => {});
export const usePlayer = () => useContext(PlayerContext);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Providers({ children }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const returnFocus = useRef(null);
  const [current, setCurrent] = useState(null);

  const open = useCallback((id) => {
    if (!clips[id]) return;
    returnFocus.current = document.activeElement;
    setCurrent(id);
  }, []);

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  // Open the dialog once the clip is set, and start it with sound.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!current || !dialog) return;
    if (!dialog.open) dialog.showModal();
    window.__lenis?.stop();
    // The player always streams the full-quality master with sound.
    let alive = true;
    videoUrl(current, { hq: true }).then((url) => {
      const v = videoRef.current;
      if (!alive || !v) return;
      v.src = url;
      v.play().catch(() => {});
    });
    return () => {
      alive = false;
    };
  }, [current]);

  const onClose = () => {
    videoRef.current?.pause();
    window.__lenis?.start();
    setCurrent(null);
    returnFocus.current?.focus?.({ preventScroll: true });
  };

  useSmoothScrollAndReveals();
  usePointerLabel();

  // Any element with data-play="<clip id>" opens that clip.
  useEffect(() => {
    const onClick = (e) => {
      const el = e.target.closest("[data-play]");
      if (!el) return;
      e.preventDefault();
      open(el.getAttribute("data-play"));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  const clip = current ? clips[current] : null;

  return (
    <PlayerContext.Provider value={open}>
      {children}
      <dialog
        ref={dialogRef}
        className="player"
        aria-label={clip ? `${clip.client}: ${clip.title}` : "Video player"}
        onClose={onClose}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
      >
        <div className="player-top">
          <span className="nav-name">Amanuel Teferi</span>
          <button className="btn" type="button" onClick={close} autoFocus>
            Close
          </button>
        </div>
        <div className="player-frame">
          {clip && (
            <video
              ref={videoRef}
              key={clip.id}
              poster={poster(clip.id)}
              controls
              playsInline
              preload="auto"
            />
          )}
        </div>
        {clip && (
          <div className="player-meta">
            <b>
              {clip.client}
              {clip.client !== clip.title ? ` — ${clip.title}` : ""}
            </b>
            <span className="num">
              {clip.kind} · {clip.aspect} · {formatDuration(clip.duration)}
            </span>
          </div>
        )}
      </dialog>
    </PlayerContext.Provider>
  );
}

/* Lenis smooth scrolling tied to GSAP's ticker, plus the entrance layer:
   - [data-split]  headings rise line by line (or char by char) out of a mask
   - [data-reveal] children rise 24px and fade in, staggered, once
   Nothing is hidden until the script runs, so content shows without JS. */
function useSmoothScrollAndReveals() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/SplitText"),
        import("lenis"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);

      const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      await document.fonts.ready;
      if (cancelled) return;

      // On phones a flick scrolls several screens at once; text that waits to be
      // revealed reads as an empty page there, so only footage and the hero move.
      const phone = window.matchMedia("(max-width: 760px)").matches;

      const ctx = gsap.context(() => {
        document.querySelectorAll(phone ? "[data-split='chars']" : "[data-split]").forEach((el) => {
          const mode = el.getAttribute("data-split") || "lines";
          const split = SplitText.create(el, {
            type: mode === "chars" ? "chars,lines" : "lines",
            mask: mode === "chars" ? "chars" : "lines",
            linesClass: "split-line",
          });
          const targets = mode === "chars" ? split.chars : split.lines;
          const isHero = el.closest(".hero-pin");
          gsap.from(targets, {
            yPercent: 110,
            rotate: mode === "chars" ? 4 : 0,
            duration: isHero ? 0.8 : 1.05,
            ease: "expo.out",
            stagger: mode === "chars" ? (isHero ? 0.03 : 0.045) : 0.09,
            delay: isHero ? 0.05 : 0,
            scrollTrigger: isHero ? undefined : { trigger: el, start: "top 110%", once: true },
          });
        });

        document.querySelectorAll("[data-reveal]").forEach((group) => {
          const items = group.children.length ? Array.from(group.children) : [group];
          const inHero = group.closest(".hero-pin");
          if (phone && !inHero) return;
          // Elements with their own CSS transform transition (buttons) fight the
          // tween and can stop short, so it runs with transitions off and
          // leaves no inline styles behind.
          gsap.set(items, { transition: "none" });
          gsap.from(items, {
            y: 24,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.075,
            clearProps: "transform,opacity,transition,translate,rotate,scale",
            delay: inHero ? 0.35 : 0,
            scrollTrigger: inHero ? undefined : { trigger: group, start: "top 110%", once: true },
          });
        });

        // Footage wipes up from the bottom edge as it arrives.
        document.querySelectorAll("[data-wipe]").forEach((el) => {
          const inHero = el.closest(".hp-1");
          gsap.fromTo(
            el,
            { clipPath: "inset(100% 0% 0% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 1.3,
              ease: "expo.inOut",
              delay: inHero ? 0.1 : 0,
              scrollTrigger: inHero ? undefined : { trigger: el, start: "top 85%", once: true },
            }
          );
        });

        // Slow push-in on full-bleed footage while it is on screen.
        document.querySelectorAll("[data-drift]").forEach((el) => {
          gsap.fromTo(
            el,
            { scale: 1.12 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
            }
          );
        });
      });

      ScrollTrigger.refresh();

      cleanup = () => {
        ctx.revert();
        gsap.ticker.remove(tick);
        lenis.destroy();
        window.__lenis = undefined;
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);
}

/* A "Play" label follows a fine pointer over anything playable. */
function usePointerLabel() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const label = document.createElement("div");
    label.className = "cursor";
    label.setAttribute("aria-hidden", "true");
    label.textContent = "Play with sound";
    document.body.appendChild(label);

    let x = 0, y = 0, lx = 0, ly = 0, raf = 0;
    const loop = () => {
      lx += (x - lx) * 0.22;
      ly += (y - ly) * 0.22;
      label.style.transform = `translate(${lx + 18}px, ${ly + 18}px)`;
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      const hot = e.target.closest?.("[data-play]:not(button):not(a)");
      label.dataset.on = hot ? "true" : "false";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      label.remove();
    };
  }, []);
}
