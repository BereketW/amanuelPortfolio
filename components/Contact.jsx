import Clip from "@/components/Clip";
import { briefMailto, site } from "@/lib/site";

export default function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <Clip id="showreel" start={10} alt="A wall of vertical edits from the showreel" />
      <div className="contact-card" data-reveal>
        <h2 id="contact-title" className="head">
          Let’s make yours
        </h2>
        <p>Send the footage and what it is for. You get a first cut to react to, then the final masters.</p>
        <dl className="contact-rows">
          <div>
            <dt>Email</dt>
            <dd>
              <a className="link" href={`mailto:${site.email}`}>
                {site.email}
              </a>
            </dd>
          </div>
          <div>
            <dt>{site.telegram.label}</dt>
            <dd>
              <a className="link" href={site.telegram.href}>
                {site.telegram.handle}
              </a>
            </dd>
          </div>
          <div>
            <dt>Lengths</dt>
            <dd>Short and long</dd>
          </div>
          <div>
            <dt>Captions</dt>
            <dd>Amharic · English</dd>
          </div>
        </dl>
        <a className="btn" href={briefMailto()}>
          Start a project <span className="btn-mark" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
