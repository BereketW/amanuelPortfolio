import Clip from "@/components/Clip";
import { clips, formatDuration } from "@/lib/reel";
import { mediaUrl } from "@/lib/media";

export default function Showreel() {
  const c = clips.showreel;
  return (
    <section className="showreel" id="showreel" aria-labelledby="showreel-title">
      <Clip id="showreel" start={10} data-drift data-play="showreel" alt="Showreel: a wall of vertical edits for different clients" />
      <div className="showreel-card" data-reveal>
        <h2 id="showreel-title" className="head" data-split="lines">
          Showreel
        </h2>
        <p className="lead">Fifty-plus projects, cut down to {Math.round(c.duration)} seconds.</p>
        <div className="facts small num">
          <span>
            <b>{c.aspect}</b> · {formatDuration(c.duration)} · sound on
          </span>
          <span>Reels, brand spots, YouTube, long-form</span>
        </div>
        <div className="thumb">
          <picture>
            <source type="image/avif" srcSet={mediaUrl("showreel-thumb.avif")} />
            <img src={mediaUrl("showreel-thumb.webp")} alt="A frame from the showreel" width="1280" height="720" loading="lazy" />
          </picture>
        </div>
        <button className="btn" type="button" data-play="showreel">
          Play with sound <span className="btn-mark" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
