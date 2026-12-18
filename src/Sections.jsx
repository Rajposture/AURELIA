import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import BlurText from "./components/reactbits/BlurText.jsx";
import ShinyText from "./components/reactbits/ShinyText.jsx";
import SpotlightCard from "./components/reactbits/SpotlightCard.jsx";
import EnquiryForm from "./components/EnquiryForm.jsx";
import { Reveal, RevealImage, rise, stagger } from "./motion.jsx";
import { VillaArt, useFrames } from "./art.jsx";
import { frameUrl } from "./stage.js";
import { FALLBACK_RESIDENCES } from "./data/residences.js";
import { fetchResidences, subscribeNewsletter, validateEmail } from "./lib/api.js";
import { useVault } from "./context/VaultContext.jsx";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/* ───────────── Residences — featured 4 villas linking to detail & catalog pages ───────────── */
export function Residences() {
  const hasFrames = useFrames();
  const reduce = useReducedMotion();
  const { isSaved, toggleSave } = useVault();
  const [items, setItems] = useState(() => FALLBACK_RESIDENCES.filter((r) => r.featured));

  useEffect(() => {
    let alive = true;
    fetchResidences({ featured: true }).then(({ items: data }) => {
      if (alive && data.length) setItems(data.slice(0, 4));
    });
    return () => { alive = false; };
  }, []);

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
            <ShinyText text="A curated collection" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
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
        <div className="sec-head-aside">
          <Reveal as="p" delay={0.15} y={20}>
            Distinctive residences in remarkable settings, each chosen for the feeling it creates.
          </Reveal>
          <Link className="pill-link" to="/residences">
            Explore full collection <i className="fa-solid fa-arrow-right" />
          </Link>
        </div>
      </div>

      <motion.div
        className="prop-grid"
        variants={stagger(0.1)}
        initial={reduce ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        {items.map((pr, idx) => {
          const saved = isSaved(pr.slug);
          return (
            <motion.div
              key={pr.slug}
              className="prop-card-shell"
              variants={rise}
              whileHover={reduce ? undefined : { y: -8 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
            >
              <Link
                className="prop-card"
                to={`/residences/${pr.slug}`}
                aria-label={`View ${pr.name}`}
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
                </div>
                <div className="prop-body">
                  <div className="property-meta">
                    <span>{pr.collectionLabel}</span>
                    <span>{pr.number}</span>
                  </div>
                  <h3>{pr.name}</h3>
                  <p>{pr.tagline}</p>
                  <div className="property-specs">
                    <span>{pr.beds} beds</span>
                    <i aria-hidden="true" />
                    <span>{pr.baths} baths</span>
                    <i aria-hidden="true" />
                    <span>{pr.sqft.toLocaleString()} sq. ft.</span>
                  </div>
                </div>
              </Link>
              <button
                type="button"
                className={`vault-save-btn ${saved ? "is-saved" : ""}`}
                aria-label={saved ? `Remove ${pr.name} from Vault` : `Save ${pr.name} to Vault`}
                aria-pressed={saved}
                onClick={() => toggleSave(pr.slug)}
              >
                <i className={saved ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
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
      <div className="sec-head">
        <div className="about-intro">
          <Reveal as="span" className="eyebrow gold" y={16}>
            <ShinyText text="The Aurelia difference" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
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
        <div className="sec-head-aside">
          <Link className="pill-link" to="/about">
            Read our story <i className="fa-solid fa-arrow-right" />
          </Link>
        </div>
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

/* ───────────── Contact / CTA — wired to live REST API ───────────── */
export function Contact() {
  return (
    <section
      className="sec contact-sec"
      id="contact"
      data-frame="272"
      data-scrim="0.12"
    >
      <Reveal className="cta-copy" y={28}>
        <span className="eyebrow gold">
          <ShinyText text="Your private viewing awaits" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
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
        <div className="cta-actions">
          <Link className="pill-link" to="/contact">
            Dedicated contact &amp; offices <i className="fa-solid fa-arrow-right" />
          </Link>
        </div>
      </Reveal>

      <Reveal delay={0.14} y={32} className="contact-form-wrap">
        <EnquiryForm sourcePage="home" />
      </Reveal>
    </section>
  );
}

/* ───────────── Footer — shared across every page + live newsletter REST API ───────────── */
export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const onSubscribe = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    if (err) {
      setStatus({ type: "error", text: err });
      return;
    }
    setBusy(true);
    setStatus({ type: "", text: "" });
    try {
      const res = await subscribeNewsletter(email.trim(), "footer");
      setStatus({ type: "ok", text: res.message || "Subscribed to Aurelia private releases." });
      setEmail("");
    } catch (ex) {
      setStatus({ type: "error", text: ex.message });
    } finally {
      setBusy(false);
    }
  };

  const scrollTop = (e) => {
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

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
        <form className="fc-form" noValidate onSubmit={onSubscribe}>
          <label className="sr-only" htmlFor="nl">
            Email address
          </label>
          <div className="fc-field">
            <input
              id="nl"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (status.text) setStatus({ type: "", text: "" }); }}
              placeholder="Enter your email"
              autoComplete="email"
            />
            <motion.button
              type="submit"
              disabled={busy}
              whileHover={busy ? undefined : { scale: 1.03 }}
              whileTap={busy ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.2 }}
            >
              {busy ? "Saving..." : <>Subscribe <i className="fa-solid fa-arrow-right" /></>}
            </motion.button>
          </div>
          <small
            className={status.type === "error" ? "fc-error" : status.type === "ok" ? "fc-ok" : undefined}
            role={status.text ? "status" : undefined}
          >
            <i className={`fa-solid ${status.type === "error" ? "fa-circle-exclamation" : "fa-lock"}`} />{" "}
            {status.text || "We respect your privacy."}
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
            <Link to="/contact" aria-label="Instagram"><i className="fa-brands fa-instagram" /></Link>
            <Link to="/contact" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></Link>
            <Link to="/contact" aria-label="WhatsApp"><i className="fa-brands fa-whatsapp" /></Link>
          </div>
        </div>
        <nav className="footer-col" aria-label="Explore">
          <span>Explore</span>
          <Link to="/">Home</Link>
          <Link to="/residences">Residences</Link>
          <Link to="/about">About Aurelia</Link>
          <Link to="/services">Services</Link>
        </nav>
        <nav className="footer-col" aria-label="Services">
          <span>Services</span>
          <Link to="/contact?service=Private%20viewing">Private viewings</Link>
          <Link to="/contact?service=Property%20advisory">Property advisory</Link>
          <Link to="/contact?service=Owner%20services">Owner services</Link>
          <Link to="/#villa-3d">3D Villa Tour</Link>
        </nav>
        <div className="footer-col">
          <span>Contact</span>
          <a href="mailto:enquiries@aurelia-estates.example">
            <i className="fa-regular fa-envelope" /> enquiries@aurelia-estates.example
          </a>
          <Link to="/contact">
            <i className="fa-solid fa-phone" /> Private line · by appointment
          </Link>
          <Link to="/contact">
            <i className="fa-solid fa-location-dot" /> Coastal Collection · Worldwide
          </Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Aurelia Estates. All rights reserved.</span>
        <div className="footer-legal">
          <Link to="/about">Heritage</Link>
          <Link to="/contact">Privacy &amp; Enquiries</Link>
          <Link to="/admin">Advisor Portal</Link>
          <a className="back-top" href="#top" onClick={scrollTop}>
            Back to top <i className="fa-solid fa-arrow-up" />
          </a>
        </div>
      </div>
    </footer>
  );
}
