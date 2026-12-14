import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { Visual } from "./art.jsx";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/** scroll progress of a tall section, lightly smoothed */
function useSection(ref, offset = ["start start", "end end"]) {
  const { scrollYProgress } = useScroll({ target: ref, offset });
  return useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 });
}

/* ───────────── 1 · Manifesto — words light up as you scroll ───────────── */
const manifesto = "Not simply a place to live. A way to experience life.".split(" ");

function Word({ p, i, n, gold }) {
  const a = (i / n) * 0.62 + 0.08;
  const opacity = useTransform(p, [a, a + 0.09], [0.14, 1]);
  const y = useTransform(p, [a, a + 0.09], [14, 0]);
  return <motion.span className={gold ? "w gold" : "w"} style={{ opacity, y }}>{word(i)}&nbsp;</motion.span>;
}
const word = (i) => manifesto[i];

export function Manifesto() {
  const ref = useRef(null);
  const p = useSection(ref);
  const markScale = useTransform(p, [0, 1], [0.7, 1.25]);
  const markRot = useTransform(p, [0, 1], [-8, 8]);
  const noteO = useTransform(p, [0.7, 0.85], [0, 1]);
  const eyeO = useTransform(p, [0, 0.08], [0, 1]);
  return (
    <section className="manifesto-sec" id="story" ref={ref}>
      <div className="sticky-fill centered">
        <motion.img className="ghost-mark" src={asset("aurelia-mark.png")} alt="" style={{ scale: markScale, rotate: markRot }} />
        <motion.span className="eyebrow gold" style={{ opacity: eyeO }}>The Aurelia difference</motion.span>
        <p className="big-quote" aria-label="Not simply a place to live. A way to experience life.">
          {manifesto.map((_, i) => <Word key={i} p={p} i={i} n={manifesto.length} gold={i >= 6} />)}
        </p>
        <motion.span className="quote-note" style={{ opacity: noteO }}>A considered collection of exceptional private residences, selected for their setting, architecture and enduring character.</motion.span>
      </div>
    </section>
  );
}

/* ───────────── 2 · Residences — pinned horizontal gallery ───────────── */
const properties = [
  { n: "01", name: "The Ocean Crest", place: "Coastal Collection", detail: "Cliffside living, framed by endless blue.", specs: ["4 beds", "5 baths", "4,200 sq. ft."], tag: "Oceanfront", art: "coast", frame: 75 },
  { n: "02", name: "The Aurelia Residence", place: "Signature Collection", detail: "A private sanctuary of light and natural materials.", specs: ["5 beds", "6 baths", "5,100 sq. ft."], tag: "Signature", art: "signature", frame: 150 },
  { n: "03", name: "The Solstice Villa", place: "Horizon Collection", detail: "Quiet luxury with a view that never ends.", specs: ["4 beds", "4 baths", "3,800 sq. ft."], tag: "Limited release", art: "horizon", frame: 225 },
  { n: "04", name: "Horizon Pavilion", place: "Evening Collection", detail: "Glass, water and stillness after dark.", specs: ["3 beds", "4 baths", "3,200 sq. ft."], tag: "New", art: "pavilion", frame: 300 }
];

export function Residences() {
  const ref = useRef(null);
  const track = useRef(null);
  const p = useSection(ref);
  const [shift, setShift] = useState(0);
  useEffect(() => {
    const measure = () => track.current && setShift(Math.max(0, track.current.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const x = useTransform(p, [0.04, 0.94], [0, -shift]);
  const bar = useTransform(p, [0.04, 0.94], ["0%", "100%"]);
  const count = useTransform(p, (v) => String(Math.min(4, Math.max(1, Math.floor(v * 4.2) + 1))).padStart(2, "0"));
  return (
    <section className="residences-sec" id="residences" ref={ref}>
      <div className="sticky-fill">
        <motion.div className="h-track" ref={track} style={{ x }}>
          <div className="h-intro">
            <span className="eyebrow gold">A curated collection</span>
            <h2>Homes with<br /><em>a point of view.</em></h2>
            <p>Distinctive residences in remarkable settings — each chosen for the feeling it creates, long before the details are considered.</p>
            <span className="drag-hint">Keep scrolling <i className="fa-solid fa-arrow-right-long" /></span>
          </div>
          {properties.map((pr) => <HCard key={pr.n} pr={pr} p={p} />)}
          <a className="h-end" href="#contact"><span>Discover<br />the collection</span><i className="fa-solid fa-arrow-up-right-from-square" /></a>
        </motion.div>
        <div className="h-hud">
          <span className="h-count"><motion.b>{count}</motion.b> / 04</span>
          <div className="h-bar"><motion.i style={{ width: bar }} /></div>
        </div>
      </div>
    </section>
  );
}

function HCard({ pr, p }) {
  const imgX = useTransform(p, [0, 1], ["-6%", "6%"]);
  return (
    <a className="h-card" href="#contact" aria-label={`Enquire about ${pr.name}`}>
      <div className="h-img"><motion.div className="h-img-inner" style={{ x: imgX }}><Visual variant={pr.art} frame={pr.frame} alt={`${pr.name} luxury villa`} /></motion.div><span className="property-tag">{pr.tag}</span><span className="property-arrow"><i className="fa-solid fa-arrow-up-right-from-square" /></span></div>
      <div className="property-meta"><span>{pr.place}</span><span>{pr.n}</span></div>
      <h3>{pr.name}</h3>
      <p>{pr.detail}</p>
      <div className="property-specs">{pr.specs.map((s, i) => <React.Fragment key={s}>{i > 0 && <i />}<span>{s}</span></React.Fragment>)}</div>
    </a>
  );
}

/* ───────────── 3 · Experience — image opens up, steps swap ───────────── */
const steps = [
  { icon: "fa-building-columns", t: "Architecture with intent", d: "Materiality, proportion and light in perfect conversation." },
  { icon: "fa-lock", t: "Privacy, naturally", d: "Considered settings that offer space to retreat and reconnect." },
  { icon: "fa-bell-concierge", t: "Personal guidance", d: "A dedicated experience, shaped around what matters to you." }
];

export function Experience() {
  const ref = useRef(null);
  const p = useSection(ref);
  const clip = useTransform(p, [0, 0.3], ["inset(16% 34% 16% 34% round 28px)", "inset(0% 0% 0% 0% round 0px)"]);
  const scale = useTransform(p, [0, 0.3, 1], [1.35, 1.1, 1.0]);
  const copyO = useTransform(p, [0.1, 0.26], [0, 1]);
  const copyX = useTransform(p, [0.1, 0.26], [60, 0]);
  const fill = useTransform(p, [0.3, 0.95], ["0%", "100%"]);
  const [active, setActive] = useState(0);
  useMotionValueEvent(p, "change", (v) => setActive(v < 0.52 ? 0 : v < 0.74 ? 1 : 2));
  return (
    <section className="experience-sec" id="experience" ref={ref}>
      <div className="sticky-fill exp-grid">
        <motion.div className="exp-media" style={{ clipPath: clip, WebkitClipPath: clip }}>
          <motion.div className="exp-media-inner" style={{ scale }}><Visual variant="signature" frame={225} alt="Warm, contemporary villa interior opening onto the coast" /></motion.div>
        </motion.div>
        <motion.div className="exp-copy" style={{ opacity: copyO, x: copyX }}>
          <span className="eyebrow gold">A life well considered</span>
          <h2>Designed around<br /><em>the extraordinary.</em></h2>
          <p>From the first private viewing to the moment you arrive, our approach is personal, thoughtful and quietly exceptional.</p>
          <div className="exp-steps">
            <div className="exp-line"><motion.i style={{ height: fill }} /></div>
            {steps.map((s, i) => (
              <div key={s.t} className={`exp-step ${i === active ? "on" : ""}`}>
                <i className={`fa-solid ${s.icon}`} />
                <div><h3>{s.t}</h3><p>{s.d}</p></div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ───────────── 4 · Philosophy — zoom + line-by-line ───────────── */
export function Philosophy() {
  const ref = useRef(null);
  const p = useSection(ref);
  const scale = useTransform(p, [0, 1], [1, 1.28]);
  const veil = useTransform(p, [0, 0.5, 1], [0.6, 0.75, 0.85]);
  const l1o = useTransform(p, [0.08, 0.26, 0.42, 0.52], [0, 1, 1, 0.22]);
  const l1y = useTransform(p, [0.08, 0.26], [50, 0]);
  const l2o = useTransform(p, [0.46, 0.64], [0, 1]);
  const l2y = useTransform(p, [0.46, 0.64], [50, 0]);
  const rule = useTransform(p, [0.62, 0.85], ["0px", "140px"]);
  const capO = useTransform(p, [0.78, 0.92], [0, 1]);
  return (
    <section className="philosophy-sec" ref={ref}>
      <div className="sticky-fill centered">
        <motion.div className="phil-bg" style={{ scale }}><Visual variant="horizon" frame={75} alt="Aurelia coastal villa at golden hour" /></motion.div>
        <motion.div className="phil-veil" style={{ opacity: veil }} />
        <div className="phil-copy">
          <span className="eyebrow light">Our philosophy</span>
          <motion.p style={{ opacity: l1o, y: l1y }}>Luxury is not what you add.</motion.p>
          <motion.p className="em" style={{ opacity: l2o, y: l2y }}><em>It is what you feel.</em></motion.p>
          <motion.span className="rule" style={{ width: rule }} />
          <motion.span className="caption" style={{ opacity: capO }}>Aurelia Estates · Beyond the expected</motion.span>
        </div>
      </div>
    </section>
  );
}

/* ───────────── 5 · Standard — cards stack and settle ───────────── */
const standard = [
  { n: "01", icon: "fa-location-dot", t: "Exceptional settings", d: "Remarkable locations selected for their beauty, access and lasting appeal." },
  { n: "02", icon: "fa-building-columns", t: "Distinctive design", d: "Architecture that feels timeless, with details that reward a closer look." },
  { n: "03", icon: "fa-lock", t: "Private by nature", d: "Space, calm and thoughtful amenities for a more personal way of living." },
  { n: "04", icon: "fa-bell-concierge", t: "Personal service", d: "Clear, considered guidance throughout your property journey." }
];

export function Standard() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section className="standard-sec" id="features" ref={ref}>
      <div className="standard-head">
        <span className="eyebrow gold">The Aurelia standard</span>
        <h2>Considered at <em>every level.</em></h2>
      </div>
      <div className="stack">
        {standard.map((s, i) => <StackCard key={s.n} s={s} i={i} n={standard.length} progress={scrollYProgress} />)}
      </div>
    </section>
  );
}

function StackCard({ s, i, n, progress }) {
  const target = 1 - (n - 1 - i) * 0.045;
  const scale = useTransform(progress, [Math.max(0, (i + 0.6) / (n + 0.6)), 1], [1, target]);
  const dim = useTransform(progress, [Math.max(0, (i + 0.6) / (n + 0.6)), 1], [0, 0.45]);
  return (
    <motion.article className="stack-card" style={{ top: `calc(16vh + ${i * 26}px)`, scale }}>
      <span className="feature-number">{s.n}</span>
      <i className={`fa-solid ${s.icon}`} />
      <div><h3>{s.t}</h3><p>{s.d}</p></div>
      <motion.span className="stack-dim" style={{ opacity: dim }} />
    </motion.article>
  );
}

/* ───────────── 6 · Contact ───────────── */
export function Contact() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const hy = useTransform(p, [0, 1], [120, 0]);
  const ho = useTransform(p, [0, 0.6], [0, 1]);
  const fy = useTransform(p, [0.1, 1], [160, 0]);
  const fo = useTransform(p, [0.2, 0.8], [0, 1]);
  const [sent, setSent] = useState(false);
  return (
    <section className="contact-sec" id="contact" ref={ref}>
      <motion.div className="cta-copy" style={{ y: hy, opacity: ho }}>
        <span className="eyebrow light">Your private viewing awaits</span>
        <h2>Find the place<br /><em>that feels like yours.</em></h2>
        <p>Tell us what you are looking for. Our team will help you discover a residence that feels entirely your own.</p>
      </motion.div>
      <motion.form className="contact-form" style={{ y: fy, opacity: fo }} onSubmit={(e) => { e.preventDefault(); setSent(true); e.currentTarget.reset(); }}>
        <label>Your name<input required name="name" placeholder="Full name" autoComplete="name" /></label>
        <label>Email address<input required type="email" name="email" placeholder="name@example.com" autoComplete="email" /></label>
        <label>Interested in<select name="interest" defaultValue=""><option value="" disabled>Select a collection</option>{properties.map((x) => <option key={x.n}>{x.name}</option>)}<option>General enquiry</option></select></label>
        <label>Your message<textarea name="message" rows="3" placeholder="Tell us a little about your ideal residence..." /></label>
        <button className="btn-gold" type="submit">Send enquiry <i className="fa-solid fa-arrow-right" /></button>
        {sent && <p className="form-feedback" role="status">Thank you. This demo form has validated your details; no message has been sent to a server.</p>}
        <small className="form-note">This is a demonstration enquiry form. No personal information is transmitted.</small>
      </motion.form>
    </section>
  );
}

/* ───────────── 7 · Footer ───────────── */
export function Footer({ onNav }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], [-80, 0]);
  const o = useTransform(scrollYProgress, [0, 0.7], [0.1, 1]);
  const [ok, setOk] = useState(false);
  return (
    <footer className="site-footer" ref={ref}>
      <motion.img className="footer-logo" src={asset("aurelia-logo.png")} alt="Aurelia Estates" style={{ y, opacity: o }} />
      <div className="footer-newsletter">
        <p>Exceptional homes,<br /><em>extraordinary living.</em></p>
        <form onSubmit={(e) => { e.preventDefault(); setOk(true); e.currentTarget.reset(); }}>
          <label className="sr-only" htmlFor="nl">Email address</label>
          <input id="nl" type="email" required placeholder="Enter your email address" autoComplete="email" />
          <button type="submit">Subscribe <i className="fa-solid fa-arrow-right" /></button>
          {ok && <small role="status">Thank you. This demo does not submit or store your email.</small>}
        </form>
      </div>
      <div className="footer-cols">
        <div><span>Explore</span><a href="#home" onClick={onNav("#home")}>Home</a><a href="#residences" onClick={onNav("#residences")}>Residences</a><a href="#features" onClick={onNav("#features")}>Features</a><a href="#experience" onClick={onNav("#experience")}>The experience</a><a href="#story" onClick={onNav("#story")}>Our story</a></div>
        <div><span>Services</span><a href="#contact" onClick={onNav("#contact")}>Private viewings</a><a href="#contact" onClick={onNav("#contact")}>Property advisory</a><a href="#contact" onClick={onNav("#contact")}>Owner services</a></div>
        <div><span>Connect</span><a href="#contact" onClick={onNav("#contact")}>Contact</a><a href="#contact" onClick={onNav("#contact")}>Schedule a viewing</a><a href="mailto:enquiries@aurelia-estates.example">Email enquiries</a></div>
      </div>
      <div className="footer-bottom"><span>© 2026 Aurelia Estates. All rights reserved.</span><div><a href="#contact" onClick={onNav("#contact")}>Privacy policy</a><a href="#contact" onClick={onNav("#contact")}>Terms</a><a href="#contact" onClick={onNav("#contact")}>Contact</a></div><a className="back-top" href="#home" onClick={onNav("#home")}>Back to top ↑</a></div>
    </footer>
  );
}
