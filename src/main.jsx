import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, useReducedMotion } from "motion/react";
import "./styles.css";

const FRAME_COUNT = 300;
const frameSource = (index) => `/ezgif-frame-${String(index + 1).padStart(3, "0")}.jpg`;

function SequenceCanvas() {
  const canvasRef = useRef(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    const images = new Array(FRAME_COUNT);
    const loaded = new Uint8Array(FRAME_COUNT);
    const requested = new Uint8Array(FRAME_COUNT);
    let width = 1, height = 1, target = 0, current = 0, lastDrawn = -1, raf = 0;
    let lastTime = performance.now();
    let disposed = false;

    const getProgress = () => {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      return Math.max(0, Math.min(1, -rect.top / travel));
    };

    const draw = (index) => {
      let resolved = Math.max(0, Math.min(FRAME_COUNT - 1, index));
      if (!loaded[resolved]) {
        let found = -1;
        for (let d = 1; d < FRAME_COUNT; d++) {
          if (resolved - d >= 0 && loaded[resolved - d]) { found = resolved - d; break; }
          if (resolved + d < FRAME_COUNT && loaded[resolved + d]) { found = resolved + d; break; }
        }
        if (found < 0) return;
        resolved = found;
      }
      if (resolved === lastDrawn) return;
      const img = images[resolved];
      if (!img?.naturalWidth) return;
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      lastDrawn = resolved;
    };

    const load = (index) => {
      if (index < 0 || index >= FRAME_COUNT || requested[index] || disposed) return;
      requested[index] = 1;
      const img = new Image();
      img.decoding = "async";
      img.src = frameSource(index);
      img.onload = async () => {
        try { if (img.decode) await img.decode(); } catch {}
        if (disposed) return;
        images[index] = img;
        loaded[index] = 1;
        if (Math.abs(index - Math.round(current)) < 2 || lastDrawn < 0) draw(Math.round(current));
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      width = Math.max(1, Math.round(window.innerWidth * dpr));
      height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      lastDrawn = -1;
      draw(Math.round(current));
    };

    const updateTarget = () => {
      target = getProgress() * (FRAME_COUNT - 1);
      const center = Math.round(target);
      load(center);
      for (let offset = 1; offset <= 12; offset++) {
        load(center - offset);
        load(center + offset);
      }
    };

    const animate = (now) => {
      if (disposed) return;
      const delta = Math.min(.05, Math.max(.001, (now - lastTime) / 1000));
      lastTime = now;
      current += (target - current) * (1 - Math.exp(-11 * delta));
      if (Math.abs(target - current) < .01) current = target;
      draw(Math.round(current));
      raf = requestAnimationFrame(animate);
    };

    // Load a sparse opening set first, then progressively fill the sequence.
    const preload = async () => {
      const priority = [0, 1, 2, 3, 4, 5, 8, 12, 18, 24, 30, 40, 50, 60, 75, 90, 110, 130, 150, 170, 190, 210, 225, 240, 260, 280, 299];
      priority.forEach(load);
      let cursor = 0;
      const background = async () => {
        while (!disposed && cursor < FRAME_COUNT) {
          const index = cursor++;
          load(index);
          await new Promise((resolve) => setTimeout(resolve, 12));
        }
      };
      background();
    };

    resize();
    updateTarget();
    preload();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", updateTarget, { passive: true });
    raf = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateTarget);
    };
  }, []);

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
        <div className="scroll-cue"><span /> SCROLL TO DISCOVER</div>
      </div>
    </section>
  );
}

function Icon({ name }) {
  const paths = {
    architecture: <><path d="M3 20h18M5 20V8l7-5 7 5v12M9 20v-7h6v7" /></>,
    privacy: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    concierge: <><path d="M4 19h16M6 19v-6a6 6 0 0 1 12 0v6M9 8l3-5 3 5" /></>
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const close = () => setMenuOpen(false);
  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      <a className="brand" href="#home" onClick={close} aria-label="Aurelia Estates home">
        <span className="brand-mark">A</span><span>AURELIA <small>ESTATES</small></span>
      </a>
      <button className="menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
        <span /><span />
      </button>
      <nav className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
        <a href="#home" onClick={close}>Home</a>
        <a href="#residences" onClick={close}>Residences</a>
        <div className="nav-dropdown">
          <a href="#experience" onClick={close}>Services <span className="chevron">⌄</span></a>
          <div className="dropdown-menu">
            <a href="#experience" onClick={close}>Private viewings</a>
            <a href="#experience" onClick={close}>Property advisory</a>
            <a href="#contact" onClick={close}>Owner services</a>
          </div>
        </div>
        <a href="#story" onClick={close}>Our story</a>
        <a href="#contact" className="nav-contact" onClick={close}>Enquire <span>↗</span></a>
      </nav>
    </header>
  );
}

function Reveal({ children, className = "", delay = 0 }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .16 }} transition={{ duration: .7, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

const properties = [
  { number: "01", name: "The Ocean Crest", place: "Coastal Collection", detail: "Cliffside living, framed by endless blue.", beds: "4 beds", baths: "5 baths", area: "4,200 sq. ft.", image: "/ezgif-frame-075.jpg", tag: "Oceanfront" },
  { number: "02", name: "The Aurelia Residence", place: "Signature Collection", detail: "A private sanctuary of light and natural materials.", beds: "5 beds", baths: "6 baths", area: "5,100 sq. ft.", image: "/ezgif-frame-150.jpg", tag: "Signature" },
  { number: "03", name: "The Solstice Villa", place: "Horizon Collection", detail: "Quiet luxury with a view that never ends.", beds: "4 beds", baths: "4 baths", area: "3,800 sq. ft.", image: "/ezgif-frame-300.jpg", tag: "Limited release" }
];

function PropertyCard({ property, index }) {
  return (
    <Reveal className="property-card" delay={index * .08}>
      <a className="property-image-wrap" href="#contact" aria-label={`Enquire about ${property.name}`}>
        <img src={property.image} alt={`${property.name} luxury villa`} loading="lazy" />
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
            <img src="/ezgif-frame-225.jpg" alt="Warm, contemporary villa interior opening onto the coast" loading="lazy" />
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
          <div className="manifesto-image"><img src="/ezgif-frame-075.jpg" alt="Aurelia coastal villa at golden hour" loading="lazy" /></div>
          <div className="manifesto-overlay" />
          <Reveal className="manifesto-content"><span className="eyebrow light">OUR PHILOSOPHY</span><p>Luxury is not what you add.<br /><em>It is what you feel.</em></p><span className="manifesto-rule" /><span className="manifesto-caption">AURELIA ESTATES · BEYOND THE EXPECTED</span></Reveal>
        </section>

        <section className="features section-pad">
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
        <div className="footer-top">
          <a className="brand footer-brand" href="#home"><span className="brand-mark">A</span><span>AURELIA <small>ESTATES</small></span></a>
          <p>Beyond luxury.<br /><em>A place to belong.</em></p>
          <a className="back-top" href="#home">Back to top ↑</a>
        </div>
        <div className="footer-columns">
          <div><span className="footer-label">EXPLORE</span><a href="#home">Home</a><a href="#residences">Residences</a><a href="#experience">The experience</a><a href="#story">Our philosophy</a></div>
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
