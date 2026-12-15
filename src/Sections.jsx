import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import BlurText from "./components/reactbits/BlurText.jsx";
import ShinyText from "./components/reactbits/ShinyText.jsx";
import SpotlightCard from "./components/reactbits/SpotlightCard.jsx";
import { EASE, Reveal, RevealImage, rise, stagger } from "./motion.jsx";
import { VillaArt, useFrames } from "./art.jsx";
import { frameUrl } from "./stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

const properties = [
  {
    n: "01",
    name: "The Ocean Crest",
    place: "Coastal Collection",
    detail: "Cliffside living, framed by endless blue.",
    specs: ["4 beds", "5 baths", "4,200 sq. ft."],
    tag: "Oceanfront",
    art: "coast",
    frame: 75
  },
  {
    n: "02",
    name: "The Aurelia Residence",
    place: "Signature Collection",
    detail: "A private sanctuary of light and natural materials.",
    specs: ["5 beds", "6 baths", "5,100 sq. ft."],
    tag: "Signature",
    art: "signature",
    frame: 150
  },
  {
    n: "03",
    name: "The Solstice Villa",
    place: "Horizon Collection",
    detail: "Quiet luxury with a view that never ends.",
    specs: ["4 beds", "4 baths", "3,800 sq. ft."],
    tag: "Limited release",
    art: "horizon",
    frame: 225
  },
  {
    n: "04",
    name: "Horizon Pavilion",
    place: "Evening Collection",
    detail: "Glass, water and stillness after dark.",
    specs: ["3 beds", "4 baths", "3,200 sq. ft."],
    tag: "New",
    art: "pavilion",
    frame: 300
  }
];

/* ───────────── Residences — 21st.dev-inspired glass property cards + Motion interactions ───────────── */
export function Residences({ onNav }) {
  const hasFrames = useFrames();
  const reduce = useReducedMotion();

  return (
    <section
      className="sec residences-sec"
      id="residences"
      data-frame="188"
      data-scrim="0.12"
    >
      <div className="sec-head">
        <div>
          <Reveal as="span" className="eyebrow gold" y={16}>
            <ShinyText text="A curated collection" color="#d4af6a" shineColor="#fff4d6" speed={3.2} />
          </Reveal>
          <BlurText
            as="h2"
            text="Homes with"
            accent="a point of view."
            delay={75}
            direction="bottom"
            blur={10}
            distance={28}
          />
        </div>
        <Reveal as="p" delay={0.15} y={20}>
          Distinctive residences in remarkable settings, each chosen for the feeling it creates.
        </Reveal>
      </div>

      <motion.div
        className="prop-grid"
        variants={stagger(0.1)}
        initial={reduce ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        {properties.map((pr, idx) => (
          <motion.a
            key={pr.n}
            className="prop-card"
            href="#contact"
            onClick={onNav("#contact")}
            aria-label={`Enquire about ${pr.name}`}
            variants={rise}
            whileHover={reduce ? undefined : { y: -8 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
          >
            <div className="prop-img">
              {hasFrames ? (
                <RevealImage
                  src={frameUrl(pr.frame - 1)}
                  alt={`${pr.name} luxury villa`}
                  delay={idx * 0.08}
                  blur={8}
                  duration={0.95}
                />
              ) : (
                <VillaArt variant={pr.art} />
              )}
              <span className="property-tag">{pr.tag}</span>
              <span className="prop-arrow" aria-hidden="true">
                <i className="fa-solid fa-arrow-up-right-from-square" />
              </span>
            </div>
            <div className="prop-body">
              <div className="property-meta">
                <span>{pr.place}</span>
                <span>{pr.n}</span>
              </div>
              <h3>{pr.name}</h3>
              <p>{pr.detail}</p>
              <div className="property-specs">
                {pr.specs.map((s, i) => (
                  <React.Fragment key={s}>
                    {i > 0 && <i aria-hidden="true" />}
                    <span>{s}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </motion.a>
        ))}
      </motion.div>
    </section>
  );
}

/* ───────────── Our story + Features — React Bits SpotlightCard ───────────── */
const standard = [
  {
    n: "01",
    icon: "fa-location-dot",
    t: "Exceptional settings",
    d: "Remarkable locations chosen for beauty, access and lasting appeal."
  },
  {
    n: "02",
    icon: "fa-building-columns",
    t: "Distinctive design",
    d: "Timeless architecture with details that reward a closer look."
  },
  {
    n: "03",
    icon: "fa-lock",
    t: "Private by nature",
    d: "Space, calm and thoughtful amenities for a more personal way of living."
  },
  {
    n: "04",
    icon: "fa-bell-concierge",
    t: "Personal service",
    d: "Clear, considered guidance throughout your property journey."
  }
];

export function About() {
  const reduce = useReducedMotion();

  return (
    <section
      className="sec about-sec"
      id="story"
      data-frame="232"
      data-scrim="0.14"
    >
      <div className="about-intro">
        <Reveal as="span" className="eyebrow gold" y={16}>
          <ShinyText text="The Aurelia difference" color="#d4af6a" shineColor="#fff4d6" speed={3.2} />
        </Reveal>
        <BlurText
          as="h2"
          text="Not simply a place to live."
          accent="A way to experience life."
          delay={65}
          direction="bottom"
          blur={10}
          distance={28}
        />
        <Reveal as="p" delay={0.15} y={20}>
          A considered collection of exceptional private residences, selected for their setting, architecture and enduring character.
        </Reveal>
      </div>

      <motion.div
        className="feature-grid"
        id="features"
        variants={stagger(0.09)}
        initial={reduce ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        {standard.map((s) => (
          <motion.div key={s.t} variants={rise} className="feature-wrap">
            <SpotlightCard
              className="feature"
              spotlightColor="#d4af6a"
              intensity={0.22}
              borderGlow={0.7}
              spotlightSize={260}
              proximity={90}
              style={{
                "--spotlight-card-surface": "rgba(255, 255, 255, 0.055)",
                "--spotlight-card-border": "rgba(255, 255, 255, 0.22)"
              }}
            >
              <div className="feature-top">
                <span className="feature-icon"><i className={`fa-solid ${s.icon}`} aria-hidden="true" /></span>
                <span className="feature-num">{s.n}</span>
              </div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
              <span className="feature-rule" aria-hidden="true" />
            </SpotlightCard>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

/* ───────────── Contact / CTA — 21st.dev-inspired split glass CTA card ───────────── */
export function Contact() {
  const [sent, setSent] = useState(false);

  return (
    <section
      className="sec contact-sec"
      id="contact"
      data-frame="272"
      data-scrim="0.12"
    >
      <Reveal className="cta-copy" y={28}>
        <span className="eyebrow gold">
          <ShinyText text="Your private viewing awaits" color="#d4af6a" shineColor="#fff4d6" speed={3.2} />
        </span>
        <BlurText
          as="h2"
          text="Find the place"
          accent="that feels like yours."
          delay={70}
          direction="bottom"
          blur={10}
          distance={28}
        />
        <p>
          Tell us what you are looking for and our team will help you discover a residence that feels entirely your own.
        </p>
        <div className="cta-highlights">
          <span>
            <i className="fa-solid fa-shield-halved" /> Discreet representation
          </span>
          <span>
            <i className="fa-solid fa-clock" /> Response within 24 hours
          </span>
        </div>
      </Reveal>

      <Reveal delay={0.14} y={32} className="contact-form-wrap">
        <form
          className="contact-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
            e.currentTarget.reset();
          }}
        >
          <div className="form-row">
            <label>
              Your name
              <input required name="name" placeholder="Full name" autoComplete="name" />
            </label>
            <label>
              Email address
              <input required type="email" name="email" placeholder="name@example.com" autoComplete="email" />
            </label>
          </div>
          <label>
            Interested in
            <select name="interest" defaultValue="">
              <option value="" disabled>
                Select a residence
              </option>
              {properties.map((x) => (
                <option key={x.n}>{x.name}</option>
              ))}
              <option>General enquiry</option>
            </select>
          </label>
          <label>
            Your message
            <textarea name="message" rows="3" placeholder="Tell us a little about your ideal residence..." />
          </label>
          <motion.button
            className="btn-gold"
            type="submit"
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            Send enquiry <i className="fa-solid fa-arrow-right" />
          </motion.button>
          {sent && (
            <p className="form-feedback" role="status">
              Thank you. This demo form has validated your details; no message has been sent.
            </p>
          )}
        </form>
      </Reveal>
    </section>
  );
}

/* ───────────── Footer — modelled on the reference video, floating over the final scroll frames ───────────── */
export function Footer({ onNav }) {
  const [ok, setOk] = useState(false);
  const link = (hash, label) => (
    <a href={hash} onClick={onNav(hash)}>
      {label}
    </a>
  );

  return (
    <footer className="site-footer" data-frame="299" data-scrim="0.1">
      <Reveal className="footer-card" y={30}>
        <div className="fc-head">
          <span className="fc-eyebrow">Stay connected</span>
          <p>
            Exceptional homes,
            <br />
            extraordinary living.
          </p>
        </div>
        <p className="fc-text">
          Subscribe to receive exclusive residence updates, luxury insights and private-release news.
        </p>
        <form
          className="fc-form"
          onSubmit={(e) => {
            e.preventDefault();
            setOk(true);
            e.currentTarget.reset();
          }}
        >
          <label className="sr-only" htmlFor="nl">
            Email address
          </label>
          <div className="fc-field">
            <input id="nl" type="email" required placeholder="Enter your email" autoComplete="email" />
            <motion.button
              type="submit"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.2 }}
            >
              Subscribe <i className="fa-solid fa-arrow-right" />
            </motion.button>
          </div>
          <small role={ok ? "status" : undefined}>
            <i className="fa-solid fa-lock" />{" "}
            {ok ? "Thank you. This demo does not store your email." : "We respect your privacy."}
          </small>
        </form>
      </Reveal>

      <div className="footer-main">
        <div className="footer-brand">
          <img src={asset("aurelia-logo.png")} alt="Aurelia Estates" />
          <p>
            Exceptional private residences in remarkable settings, with personal service from first viewing to arrival.
          </p>
          <div className="footer-social">
            <a href="#contact" onClick={onNav("#contact")} aria-label="Instagram">
              <i className="fa-brands fa-instagram" />
            </a>
            <a href="#contact" onClick={onNav("#contact")} aria-label="LinkedIn">
              <i className="fa-brands fa-linkedin-in" />
            </a>
            <a href="#contact" onClick={onNav("#contact")} aria-label="WhatsApp">
              <i className="fa-brands fa-whatsapp" />
            </a>
          </div>
        </div>
        <nav className="footer-col" aria-label="Explore">
          <span>Explore</span>
          {link("#home", "Home")}
          {link("#residences", "Residences")}
          {link("#features", "Features")}
          {link("#story", "Our story")}
        </nav>
        <nav className="footer-col" aria-label="Services">
          <span>Services</span>
          {link("#contact", "Private viewings")}
          {link("#contact", "Property advisory")}
          {link("#contact", "Owner services")}
        </nav>
        <div className="footer-col">
          <span>Contact</span>
          <a href="mailto:enquiries@aurelia-estates.example">
            <i className="fa-regular fa-envelope" /> enquiries@aurelia-estates.example
          </a>
          <a href="#contact" onClick={onNav("#contact")}>
            <i className="fa-solid fa-phone" /> Private line · by appointment
          </a>
          <a href="#contact" onClick={onNav("#contact")}>
            <i className="fa-solid fa-location-dot" /> Coastal Collection · Worldwide
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Aurelia Estates. All rights reserved.</span>
        <div className="footer-legal">
          <a href="#contact" onClick={onNav("#contact")}>
            Privacy Policy
          </a>
          <a href="#contact" onClick={onNav("#contact")}>
            Terms of Use
          </a>
          <a className="back-top" href="#home" onClick={onNav("#home")}>
            Back to top <i className="fa-solid fa-arrow-up" />
          </a>
        </div>
      </div>
    </footer>
  );
}
