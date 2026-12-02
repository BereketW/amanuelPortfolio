import Clip from "@/components/Clip";
import { clips, formatDuration } from "@/lib/reel";

const steps = [
  {
    verb: "Cut",
    id: "l03",
    text: "The hook lands in the first second and nothing after it waits around. Every shot has to earn the next one.",
  },
  {
    verb: "Caption",
    id: "p04",
    text: "Kinetic captions in Amharic and English, timed to the word, so the edit still works with the sound off.",
  },
  {
    verb: "Grade",
    id: "p06",
    text: "One look across the whole piece: skin that reads true, brand colours that stay on brand.",
  },
  {
    verb: "Deliver",
    id: "l02",
    text: "Masters in 9:16 for Reels, TikTok and Shorts and 16:9 for YouTube, with intros and end cards to match.",
  },
];

export default function Process() {
  return (
    <section className="process" id="process" aria-label="How an edit gets made">
      {steps.map((s) => {
        const c = clips[s.id];
        return (
          <article key={s.verb} className="process-panel" style={{ background: c.field }}>
            <div className="process-media" data-aspect={c.aspect} data-play={s.id}>
              <Clip id={s.id} alt={`${c.client}: ${c.title}`} />
            </div>
            <div className="process-verb">
              <h2 className="display" data-split="chars">
                {s.verb}
              </h2>
            </div>
            <div className="process-note" data-reveal>
              <p>{s.text}</p>
              <span className="caption">
                <b>{c.client}</b> · {c.title}
              </span>
            </div>
            <div className="process-side" data-reveal>
              <button className="btn" type="button" data-play={s.id}>
                Play with sound · <span className="num">{formatDuration(c.duration)}</span>
                <span className="btn-mark" aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
