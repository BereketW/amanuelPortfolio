import Clip from "@/components/Clip";

export default function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <div className="about-panel">
        <div className="about-copy">
          <h2 id="about-title" className="head" data-split="lines">
            Every cut has a job
          </h2>
          <p data-reveal>
            Amanuel Teferi edits video of every kind for brands, businesses and creators, from
            fifteen-second reels to full YouTube episodes. Much of it speaks Amharic, with English
            wherever the audience needs it. He cuts for the first second, builds captions that carry the
            story with the sound off, and grades every piece to look at home where it plays.
          </p>
          <ul className="about-facts" data-reveal>
            <li>
              <span className="big head num">50+</span>
              <span>video projects, for clients in Ethiopia and abroad</span>
            </li>
            <li>
              <span className="big head">AM/EN</span>
              <span>
                captions in Amharic (<span lang="am" className="ge">አማርኛ</span>) and English, often both in one edit
              </span>
            </li>
            <li>
              <span className="big head">Any</span>
              <span>length and format, from 9:16 reels to 16:9 long-form</span>
            </li>
          </ul>
        </div>
        <figure className="about-portrait" data-play="p07">
          <Clip id="p07" alt="Dagi Spa gift card reel with Amharic captions" />
          <figcaption className="small">
            Dagi Spa · gift card offer with Amharic captions
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
