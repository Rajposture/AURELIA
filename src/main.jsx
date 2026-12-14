import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, useReducedMotion } from "motion/react";
import "./styles.css";

const FRAME_COUNT = 300;
const asset = (filename) => `${import.meta.env.BASE_URL}${filename}`;
const frameSource = (index) => asset(`ezgif-frame-${String(index + 1).padStart(3, "0")}.jpg`);

function SequenceCanvas() {
  const canvasRef = useRef(null);
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Keep a small moving window of decoded frames instead of retaining all
    // 300 full-resolution images in memory.
    const cache = new Map();
    const requested = new Uint8Array(FRAME_COUNT);
    const failed = new Uint8Array(FRAME_COUNT);
    let width = 1, height = 1, target = 0, current = 0, lastDrawn = -1, raf = 0;
    let lastTime = performance.now();
    let disposed = false;

    const getProgress = () => {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      return Math.max(0, Math.min(1, -rect.top / travel));
    };

    const pruneCache = (center) => {
      const keepRadius = 22;
      for (const [index] of cache) {
        if (Math.abs(index - center) > keepRadius) {
          cache.delete(index);
          requested[index] = 0;
        }
      }
      while (cache.size > 40) {
        let farthest = -1;
        let distance = -1;
        for (const [index] of cache) {
          const nextDistance = Math.abs(index - center);
          if (nextDistance > distance) {
            distance = nextDistance;
            farthest = index;
          }
        }
        if (farthest < 0) break;
        cache.delete(farthest);
        requested[farthest] = 0;
      }
    };

    const draw = (index) => {
      let resolved = Math.max(0, Math.min(FRAME_COUNT - 1, index));
      if (!cache.has(resolved)) {
        let found = -1;
        for (let distance = 1; distance <= 22; distance++) {
          if (resolved - distance >= 0 && cache.has(resolved - distance)) {
            found = resolved - distance;
            break;
          }
          if (resolved + distance < FRAME_COUNT && cache.has(resolved + distance)) {
            found = resolved + distance;
            break;
          }
        }
        if (found < 0) return;
        resolved = found;
      }
      if (resolved === lastDrawn) return;
      const img = cache.get(resolved);
      if (!img?.naturalWidth) return;
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      lastDrawn = resolved;
    };

    const load = (index, center) => {
      if (index < 0 || index >= FRAME_COUNT || requested[index] || failed[index] || disposed) return;
      requested[index] = 1;
      const img = new Image();
      img.decoding = "async";
      img.src = frameSource(index);
      img.onload = async () => {
        try { if (img.decode) await img.decode(); } catch {}
        if (disposed) return;
        cache.set(index, img);
        pruneCache(Math.round(current));
        if (Math.abs(index - Math.round(current)) <= 2 || lastDrawn < 0) draw(Math.round(current));
      };
      img.onerror = () => {
        requested[index] = 0;
        failed[index] = 1;
      };
    };

    const loadAround = (center) => {
      load(center, center);
      for (let offset = 1; offset <= 14; offset++) {
        load(center - offset, center);
        load(center + offset, center);
      }
      pruneCache(center);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(window.innerWidth * dpr));
      height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      lastDrawn = -1;
      draw(Math.round(current));
    };

    const animate = (now) => {
      raf = 0;
      if (disposed) return;
      const delta = Math.min(.05, Math.max(.001, (now - lastTime) / 1000));
      lastTime = now;
      current += (target - current) * (1 - Math.exp(-11 * delta));
      if (Math.abs(target - current) < .01) current = target;
      draw(Math.round(current));
      if (Math.abs(target - current) >= .01) raf = requestAnimationFrame(animate);
    };

    const scheduleAnimation = () => {
      if (reduceMotion) {
        current = target;
        draw(Math.round(current));
        return;
      }
      if (!raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(animate);
      }
    };

    const updateTarget = () => {
      target = getProgress() * (FRAME_COUNT - 1);
      loadAround(Math.round(target));
      scheduleAnimation();
    };

    resize();
    updateTarget();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", updateTarget, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateTarget);
      cache.clear();
    };
  }, [reduceMotion]);

  return (
    <section className="sequence-section" ref={sectionRef} aria-label="Cinematic villa introduction">
      <div className="sequence-sticky">
        <canvas ref={canvasRef} className="sequence-canvas" aria-hidden="true" />
        <div className="sequence-shade" />
        <div className="sequence-copy">
          <motion.p className="eyebrow light" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8 }}>
            PRIVATE VILLA COLLECTION · 2026
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: .12 }}>
            Beyond luxury.<br /><em>A place to belong.</em>
          </motion.h1>
          <motion.p className="hero-description" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .9, delay: .4 }}>
            Exceptional residences shaped by the coast, considered in every detail.
          </motion.p>
          <motion.a className="button button-gold" href="#residences" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, delay: .55 }}>
            Explore residences <span aria-hidden="true">↗</span>
          </motion.a>
        </div>
        <div className="hero-property-rail" aria-label="Featured residences">
          <a className="hero-property-card" href="#residences">
            <img src={asset("ezgif-frame-075.jpg")} alt="" />
            <span className="hero-card-index">01 / COASTAL</span>
            <span className="hero-card-title">The Ocean Crest</span>
            <span className="hero-card-arrow" aria-hidden="true">↗</span>
          </a>
          <a className="hero-property-card" href="#residences">
            <img src={asset("ezgif-frame-150.jpg")} alt="" />
            <span className="hero-card-index">02 / SIGNATURE</span>
            <span className="hero-card-title">The Aurelia Residence</span>
            <span className="hero-card-arrow" aria-hidden="true">↗</span>
          </a>
          <a className="hero-property-card" href="#residences">
            <img src={asset("ezgif-frame-225.jpg")} alt="" />
            <span className="hero-card-index">03 / HORIZON</span>
            <span className="hero-card-title">The Solstice Villa</span>
            <span className="hero-card-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="scroll-cue"><span /> SCROLL TO DISCOVER</div>
      </div>
    </section>
  );
}

function Icon({ name }) {
  const icons = {
    architecture: "fa-building-columns",
    privacy: "fa-lock",
    location: "fa-location-dot",
    concierge: "fa-bell-concierge"
  };
  return <i className={`fa-solid ${icons[name] || "fa-star"}`} aria-hidden="true" />;
}

function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const close = () => { setMenuOpen(false); setServicesOpen(false); };
  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      <a className="brand" href="#home" onClick={close} aria-label="Aurelia Estates home">
        <img className="brand-symbol" src={asset("aurelia-mark.svg")} alt="" /><span className="brand-wordmark">AURELIA <small>ESTATES</small></span>
      </a>
      <button className="menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)}>
        <span /><span />
      </button>
      <nav id="primary-navigation" className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
        <a href="#home" onClick={close}>Home</a>
        <a href="#residences" onClick={close}>Residences</a>\n        <a href="#features" onClick={close}>Features</a>
        <div className={`nav-dropdown ${servicesOpen ? "open" : ""}`}>
          <button className="nav-dropdown-trigger" type="button" aria-expanded={servicesOpen} onClick={() => setServicesOpen((open) => !open)}>
            Services <span className="chevron">⌄</span>
          </button>
          <div className="dropdown-menu">
            <a href="#experience" onClick={close}>Private viewings</a>
            <a href="#experience" onClick={close}>Property advisory</a>
            <a href="#contact" onClick={close}>Owner services</a>
          </div>
        </div>
        <a href="#story" onClick={close}>Our story</a>
        <a href="#contact" className="nav-contact" onClick={close}>Contact <span>↗</span></a>
      </nav>
    </header>
  );
}

function Reveal({ children, className = "", delay = 0 }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .16 }} transition={{ duration: .7, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

const properties = [
  { number: "01", name: "The Ocean Crest", place: "Coastal Collection", detail: "Cliffside living, framed by endless blue.", beds: "4 beds", baths: "5 baths", area: "4,200 sq. ft.", image: "ezgif-frame-075.jpg", tag: "Oceanfront" },
  { number: "02", name: "The Aurelia Residence", place: "Signature Collection", detail: "A private sanctuary of light and natural materials.", beds: "5 beds", baths: "6 baths", area: "5,100 sq. ft.", image: "ezgif-frame-150.jpg", tag: "Signature" },
  { number: "03", name: "The Solstice Villa", place: "Horizon Collection", detail: "Quiet luxury with a view that never ends.", beds: "4 beds", baths: "4 baths", area: "3,800 sq. ft.", image: "ezgif-frame-300.jpg", tag: "Limited release" }
];

function PropertyCard({ property, index }) {
  return (
    <Reveal className="property-card" delay={index * .08}>
      <a className="property-image-wrap" href="#contact" aria-label={`Enquire about ${property.name}`}>
        <img src={asset(property.image)} alt={`${property.name} luxury villa`} loading="lazy" />
        <span className="property-tag">{property.tag}</span>
        <span className="property-arrow">↗</span>
      </a>
      <div className="property-meta"><span>{property.place}</span><span>{property.number}</span></div>
      <h3>{property.name}</h3>
      <p className="property-description">{property.detail}</p>
      <div className="property-specs"><span>{property.beds}</span><i /> <span>{property.baths}</span><i /> <span>{property.area}</span></div>
    </Reveal>
  );
}

function App() {
  const [submitted, setSubmitted] = useState(false);
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);
  const handleNewsletter = (event) => {
    event.preventDefault();
    setNewsletterSubmitted(true);
    event.currentTarget.reset();
  };
  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    event.currentTarget.reset();
  };

  return (
    <>
      <Header />
      <main id="home">
        <SequenceCanvas />

        <section className="intro-strip">
          <Reveal><span className="eyebrow">THE AURELIA DIFFERENCE</span></Reveal>
          <Reveal><p>Not simply a place to live.<br /><em>A way to experience life.</em></p></Reveal>
          <Reveal><span className="intro-note">A considered collection of exceptional private residences, selected for their setting, architecture and enduring character.</span></Reveal>
        </section>

        <section className="residences section-pad" id="residences">
          <div className="section-heading">
            <Reveal><span className="eyebrow">A CURATED COLLECTION</span><h2>Homes with <em>a point of view.</em></h2></Reveal>
            <Reveal><p>Distinctive residences in remarkable settings. Each one chosen for the feeling it creates, long before the details are considered.</p></Reveal>
          </div>
          <div className="property-grid">
            {properties.map((property, index) => <PropertyCard key={property.number} property={property} index={index} />)}
          </div>
          <div className="center-link"><a className="text-link" href="#contact">Discover the collection <span>↗</span></a></div>
        </section>

        <section className="experience" id="experience">
          <div className="experience-image">
            <img src={asset("ezgif-frame-225.jpg")} alt="Warm, contemporary villa interior opening onto the coast" loading="lazy" />
          </div>
          <div className="experience-copy">
            <Reveal><span className="eyebrow">A LIFE WELL CONSIDERED</span><h2>Designed around<br /><em>the extraordinary.</em></h2><p>From the first private viewing to the moment you arrive, our approach is personal, thoughtful and quietly exceptional.</p></Reveal>
            <div className="experience-points">
              <Reveal><div className="experience-point"><Icon name="architecture" /><div><h3>Architecture with intent</h3><p>Materiality, proportion and light in perfect conversation.</p></div></div></Reveal>
              <Reveal><div className="experience-point"><Icon name="privacy" /><div><h3>Privacy, naturally</h3><p>Considered settings that offer space to retreat and reconnect.</p></div></div></Reveal>
              <Reveal><div className="experience-point"><Icon name="concierge" /><div><h3>Personal guidance</h3><p>A dedicated experience, shaped around what matters to you.</p></div></div></Reveal>
            </div>
          </div>
        </section>

        <section className="manifesto" id="story">
          <div className="manifesto-image"><img src={asset("ezgif-frame-075.jpg")} alt="Aurelia coastal villa at golden hour" loading="lazy" /></div>
          <div className="manifesto-overlay" />
          <Reveal className="manifesto-content"><span className="eyebrow light">OUR PHILOSOPHY</span><p>Luxury is not what you add.<br /><em>It is what you feel.</em></p><span className="manifesto-rule" /><span className="manifesto-caption">AURELIA ESTATES · BEYOND THE EXPECTED</span></Reveal>
        </section>

        <section className="features section-pad" id="features">
          <Reveal><span className="eyebrow">THE AURELIA STANDARD</span><h2>Considered at <em>every level.</em></h2></Reveal>
          <div className="feature-grid">
            <Reveal><article className="feature-item"><span className="feature-number">01</span><Icon name="location" /><h3>Exceptional settings</h3><p>Remarkable locations selected for their beauty, access and lasting appeal.</p></article></Reveal>
            <Reveal delay={.08}><article className="feature-item"><span className="feature-number">02</span><Icon name="architecture" /><h3>Distinctive design</h3><p>Architecture that feels timeless, with details that reward a closer look.</p></article></Reveal>
            <Reveal delay={.16}><article className="feature-item"><span className="feature-number">03</span><Icon name="privacy" /><h3>Private by nature</h3><p>Space, calm and thoughtful amenities for a more personal way of living.</p></article></Reveal>
            <Reveal delay={.24}><article className="feature-item"><span className="feature-number">04</span><Icon name="concierge" /><h3>Personal service</h3><p>Clear, considered guidance throughout your property journey.</p></article></Reveal>
          </div>
        </section>

        <section className="contact-cta" id="contact">
          <div className="cta-copy">
            <Reveal><span className="eyebrow light">YOUR PRIVATE VIEWING AWAITS</span><h2>Find the place<br /><em>that feels like yours.</em></h2><p>Tell us what you are looking for. Our team will help you discover a residence that feels entirely your own.</p></Reveal>
          </div>
          <Reveal className="contact-form-wrap">
            <form className="contact-form" onSubmit={handleSubmit}>
              <label>YOUR NAME<input required name="name" placeholder="Full name" autoComplete="name" /></label>
              <label>EMAIL ADDRESS<input required type="email" name="email" placeholder="name@example.com" autoComplete="email" /></label>
              <label>INTERESTED IN<select name="interest" defaultValue=""><option value="" disabled>Select a collection</option><option>Ocean Crest</option><option>Aurelia Residence</option><option>Solstice Villa</option><option>General enquiry</option></select></label>
              <label>YOUR MESSAGE<textarea name="message" rows="3" placeholder="Tell us a little about your ideal residence..." /></label>
              <button className="button button-gold form-submit" type="submit">Send enquiry <span>↗</span></button>
              {submitted && <p className="form-feedback" role="status">Thank you. This demo form has validated your details; no message has been sent to a server.</p>}
              <small className="form-note">This is a demonstration enquiry form. No personal information is transmitted.</small>
            </form>
          </Reveal>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-newsletter">
          <div>
            <span className="footer-label">STAY CONNECTED</span>
            <p>Exceptional homes,<br /><em>extraordinary living.</em></p>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletter}>
            <label className="sr-only" htmlFor="newsletter-email">Email address</label>
            <input id="newsletter-email" type="email" required placeholder="Enter your email address" autoComplete="email" />
            <button type="submit" aria-label="Subscribe to updates">Subscribe <span aria-hidden="true">↗</span></button>
            {newsletterSubmitted && <small role="status">Thank you. This demo does not submit or store your email.</small>}
          </form>
        </div>
        <div className="footer-top">
          <a className="brand footer-brand" href="#home"><img className="brand-symbol" src={asset("aurelia-mark.svg")} alt="" /><span className="brand-wordmark">AURELIA <small>ESTATES</small></span></a>
          <p>Beyond luxury.<br /><em>A place to belong.</em></p>
          <a className="back-top" href="#home">Back to top ↑</a>
        </div>
        <div className="footer-columns">
          <div><span className="footer-label">EXPLORE</span><a href="#home">Home</a><a href="#residences">Residences</a><a href="#features">Features</a><a href="#experience">The experience</a><a href="#story">Our philosophy</a></div>
          <div><span className="footer-label">SERVICES</span><a href="#contact">Private viewings</a><a href="#contact">Property advisory</a><a href="#contact">Owner services</a></div>
          <div><span className="footer-label">CONNECT</span><a href="#contact">Contact</a><a href="#contact">Schedule a viewing</a><a href="mailto:enquiries@aurelia-estates.example">Email enquiries</a></div>
          <div className="footer-note"><span className="footer-label">A MORE CONSIDERED WAY TO LIVE</span><p>Exceptional residences. Thoughtful service. A life beyond the expected.</p></div>
        </div>
        <div className="footer-bottom"><span>© 2025 AURELIA ESTATES. ALL RIGHTS RESERVED.</span><div><a href="#contact">PRIVACY POLICY</a><a href="#contact">TERMS</a><a href="#contact">CONTACT</a></div><span>DESIGNED WITH INTENTION.</span></div>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
