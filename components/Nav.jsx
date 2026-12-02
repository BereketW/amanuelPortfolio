"use client";

import { useEffect, useRef, useState } from "react";
import { totalSeconds } from "@/lib/reel";
import { briefMailto } from "@/lib/site";

const FPS = 30;

// Scroll position read as a timecode across the length of the whole reel.
function timecode(progress) {
  const frames = Math.round(progress * totalSeconds * FPS);
  const f = frames % FPS;
  const s = Math.floor(frames / FPS);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
}

export default function Nav() {
  const [shown, setShown] = useState(false);
  const tcRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      const hero = document.getElementById("top");
      const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight : window.innerHeight;
      setShown(y > heroEnd);
      if (tcRef.current) tcRef.current.textContent = timecode(max > 0 ? Math.min(1, y / max) : 0);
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

  return (
    <header className="nav" data-shown={shown} inert={!shown ? true : undefined}>
      <a className="nav-name" href="#top">
        Amanuel Teferi
      </a>
      <div className="nav-tc" aria-hidden="true">
        <span className="nav-rec" />
        <b ref={tcRef}>00:00:00:00</b>
        <span className="nav-clip">of the reel, by scroll</span>
      </div>
      <nav className="nav-links" aria-label="Main">
        <a href="#work">Work</a>
        <a href="#reel">Reel</a>
        <a href="#process">Process</a>
        <a href="#about">About</a>
        <a className="btn" href={briefMailto()}>
          Start a project
        </a>
      </nav>
    </header>
  );
}
