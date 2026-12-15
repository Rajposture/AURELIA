import React, { useState } from "react";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

export default function Footer({ onNav }) {
  const [ok, setOk] = useState(false);
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-bg" style={{ backgroundImage: `url(${asset("ezgif-frame-200.jpg")})` }} aria-hidden="true" />
      <div className="footer-inner">
        <div className="footer-panel">
          <div className="footer-panel-copy">
            <span className="footer-kicker">Stay connected</span>
            <p>Exceptional homes,<br />extraordinary living.</p>
          </div>
          <p className="footer-panel-text">Subscribe for private residence updates, design insights and off-market previews.</p>
          <form onSubmit={(e) => { e.preventDefault(); setOk(true); e.currentTarget.reset(); }}>
            <label className="sr-only" htmlFor="nl">Email address</label>
            <input id="nl" type="email" required placeholder="Enter your email" autoComplete="email" />
            <button type="submit">Subscribe <i className="fa-solid fa-arrow-right" /></button>
            <small role="status">{ok ? "Thank you. This demo does not store your email." : <><i className="fa-solid fa-lock" /> We respect your privacy.</>}</small>
          </form>
        </div>

        <div className="footer-cols">
          <div className="footer-brand">
            <img src={asset("aurelia-logo.png")} alt="Aurelia Estates" />
            <p>Exceptional private residences, chosen for their setting, design and enduring character.</p>
            <div className="footer-social">
              <a href="#contact" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
              <a href="#contact" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
              <a href="#contact" aria-label="WhatsApp"><i className="fa-brands fa-whatsapp" /></a>
            </div>
          </div>
          <nav aria-label="Explore"><span>Explore</span>
            <a href="#home" onClick={onNav("#home")}>Home</a>
            <a href="#residences" onClick={onNav("#residences")}>Residences</a>
            <a href="#features" onClick={onNav("#features")}>Features</a>
            <a href="#story" onClick={onNav("#story")}>Our story</a>
          </nav>
          <nav aria-label="Services"><span>Services</span>
            <a href="#contact" onClick={onNav("#contact")}>Private viewings</a>
            <a href="#contact" onClick={onNav("#contact")}>Property advisory</a>
            <a href="#contact" onClick={onNav("#contact")}>Owner services</a>
          </nav>
          <address><span>Contact</span>
            <a href="mailto:enquiries@aurelia-estates.example"><i className="fa-regular fa-envelope" /> enquiries@aurelia-estates.example</a>
            <p><i className="fa-solid fa-phone" /> Private line · by appointment</p>
            <p><i className="fa-solid fa-location-dot" /> Coastal Collection · Worldwide</p>
          </address>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Aurelia Estates. All rights reserved.</span>
          <div><a href="#contact" onClick={onNav("#contact")}>Privacy</a><a href="#contact" onClick={onNav("#contact")}>Terms</a></div>
          <a className="back-top" href="#home" onClick={onNav("#home")}>Back to top <i className="fa-solid fa-arrow-up" /></a>
        </div>
      </div>
    </footer>
  );
}
