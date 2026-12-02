"use client";

import { useEffect, useRef } from "react";
import { poster } from "@/lib/reel";
import { reducedMotion, saveData, videoUrl } from "@/lib/media";

/* A muted looping clip.
   - Its poster is fetched only when it comes within about a screen of view
     (browsers otherwise fetch every <video poster> at page load).
   - The video itself streams only while it is on screen, and never under
     reduced motion or Save-Data, where the poster stays. */
export default function Clip({ id, start = 0, className, alt, ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        v.poster = poster(id);
      },
      { rootMargin: "120% 0px" }
    );
    near.observe(v);

    if (reducedMotion() || saveData()) return () => near.disconnect();

    let loading = null;
    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          loading ??= videoUrl(id).then((url) => {
            v.src = url + (start ? `#t=${start}` : "");
          });
          loading.then(() => visible && v.play().catch(() => {}));
        } else {
          v.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    io.observe(v);
    // A clip with a start point loops back to it, not to the first frame.
    const again = () => {
      v.currentTime = start;
      v.play().catch(() => {});
    };
    if (start) v.addEventListener("ended", again);
    return () => {
      near.disconnect();
      io.disconnect();
      v.removeEventListener("ended", again);
    };
  }, [id, start]);

  return <video ref={ref} className={className} muted loop={!start} playsInline preload="none" aria-label={alt} {...rest} />;
}
