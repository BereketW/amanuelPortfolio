import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="footer" aria-labelledby="footer-title">
      <h2 id="footer-title" className="display footer-name">
        Amanuel Teferi
      </h2>
      <p className="footer-ge ge" lang="am">
        {site.nameAmharic} · Video editor
      </p>

      <div className="footer-row">
        <ul className="footer-places">
          <li>
            <a className="link" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </li>
          <li>
            <a className="link" href={site.telegram.href}>
              {site.telegram.label} {site.telegram.handle}
            </a>
          </li>
          <li>
            <a className="link" href={site.instagram.href}>
              {site.instagram.label} {site.instagram.handle}
            </a>
          </li>
        </ul>
        <div className="footer-links">
          <div>
            <h3>Work</h3>
            <ul>
              <li><a href="#showreel">Showreel</a></li>
              <li><a href="#work">Selected edits</a></li>
              <li><a href="#reel">The whole reel</a></li>
            </ul>
          </div>
          <div>
            <h3>Info</h3>
            <ul>
              <li><a href="#process">Process</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </div>
          <div>
            <h3>Formats</h3>
            <ul>
              <li>Reels and TikTok</li>
              <li>YouTube Shorts</li>
              <li>YouTube</li>
              <li>Long-form</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="footer-legal">
        <span>© {new Date().getFullYear()} Amanuel Teferi. Client footage shown as portfolio work.</span>
        <a className="link" href="#top">
          Back to top
        </a>
      </div>
    </footer>
  );
}
