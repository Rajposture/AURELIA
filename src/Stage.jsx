import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import BlurText from "./components/reactbits/BlurText.jsx";
import { EASE, useShown } from "./motion.jsx";
import { frameUrl } from "./stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/*
  Hero stage — pinned for ~4 screens. The film itself lives in <Backdrop/> (fixed behind the
  whole page); this component only choreographs the three overlay scenes on top of it, in the
  same order as the sequence: Depth (underwater) → Horizon (coast + drone) → Arrival (villa).
  The stage's data-frame-end tells the backdrop to land on the villa/pool frame when the pin ends.
*/

/* A text/UI block that fades in and out on the hero's scroll progress */
function Beat({ p, inR, outR, className = "", as = "div", lift = 24, children, ...rest }) {
  const Tag = motion[as];
  const opacity = useTransform(p, outR ? [inR[0], inR[1], outR[0], outR[1]] : [inR[0], inR[1]], outR ? [0, 1, 1, 0] : [0, 1]);
  const y = useTransform(p, outR ? [inR[0], inR[1], outR[0], outR[1]] : [inR[0], inR[1]], outR ? [lift, 0, 0, -lift] : [lift, 0]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));
  return <Tag className={className} style={{ opacity, y, pointerEvents }} {...rest}>{children}</Tag>;
}

const heroCards = [
  { n: "01", slug: "the-ocean-crest", name: "The Ocean Crest", place: "Malibu Coast", frame: 75 },
  { n: "02", slug: "the-aurelia-residence", name: "The Aurelia Residence", place: "Cap Ferrat", frame: 150 },
  { n: "03", slug: "the-solstice-villa", name: "The Solstice Villa", place: "Amalfi Horizon", frame: 225 },
  { n: "04", slug: "horizon-pavilion", name: "Horizon Pavilion", place: "Costa Dourada", frame: 300 }
];

const features = [
  ["fa-image", "Panoramic Views", "Uninterrupted ocean and sunset views."],
  ["fa-star", "World Class Design", "Award-winning architecture and interiors."],
  ["fa-bell-concierge", "Concierge Service", "Bespoke services for effortless living."]
];

/* hero entrance (Motion) — the Depth scene is what greets the visitor on load */
const enter = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.35 } }
};
const enterItem = {
  hidden: { opacity: 0, y: 26, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1, ease: EASE } }
};

function Drone() {
  return (
    <svg className="drone-svg" viewBox="0 0 240 90" aria-hidden="true">
      <g fill="#0b0a0f">
        <rect x="22" y="18" width="70" height="5" rx="2.5" />
        <rect x="148" y="18" width="70" height="5" rx="2.5" />
        <ellipse className="rotor" cx="57" cy="14" rx="40" ry="3.2" opacity=".55" />
        <ellipse className="rotor r2" cx="183" cy="14" rx="40" ry="3.2" opacity=".55" />
        <rect x="54" y="14" width="6" height="10" rx="2" />
        <rect x="180" y="14" width="6" height="10" rx="2" />
        <path d="M60 22 L100 34 L140 34 L180 22 L182 27 L140 42 L100 42 L58 27 Z" />
        <rect x="92" y="30" width="56" height="22" rx="9" />
        <path d="M100 50 L84 74 M140 50 L156 74" stroke="#0b0a0f" strokeWidth="4" strokeLinecap="round" />
        <path d="M78 74 L92 74 M148 74 L162 74" stroke="#0b0a0f" strokeWidth="4" strokeLinecap="round" />
        <circle cx="120" cy="56" r="7" />
        <circle cx="120" cy="56" r="3" fill="#2a3442" />
        <circle cx="98" cy="40" r="1.6" fill="#ff7a52" />
      </g>
    </svg>
  );
}

export default function Stage({ onNav }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, reduce ? { duration: 0 } : { stiffness: 460, damping: 48, mass: 0.22 });

  /* scene timing (stage progress 0..1 ≈ film frames 0..138) */
  const depthO = useTransform(p, [0.15, 0.23], [1, 0]);
  const depthY = useTransform(p, [0, 0.23], [0, -60]);
  const depthPE = useTransform(depthO, (o) => (o > 0.4 ? "auto" : "none"));
  const arrivalO = useTransform(p, [0.69, 0.77, 0.95, 1], [0, 1, 1, 0]);
  const arrivalPE = useTransform(arrivalO, (o) => (o > 0.4 ? "auto" : "none"));
  const cardsY = useTransform(p, [0.69, 0.8], [60, 0]);
  const shade = useTransform(p, [0, 0.2, 0.5, 0.8, 1], [0.22, 0.16, 0.32, 0.36, 0.16]);
  /* drone crosses the coast while "Where Elegance Meets the Ocean" is on screen */
  const droneX = useTransform(p, [0.28, 0.72], ["105vw", "-40vw"]);
  const droneY = useTransform(p, [0.28, 0.5, 0.72], ["6vh", "0vh", "4vh"]);
  const droneS = useTransform(p, [0.28, 0.72], [1.25, 0.7]);
  const droneO = useTransform(p, [0.28, 0.32, 0.66, 0.72], [0, 1, 1, 0]);
  const droneR = useTransform(p, [0.28, 0.5, 0.72], [-6, -3, -8]);

  const horizonShown = useShown(useTransform(p, [0.33, 0.4], [0, 1]), 0.4);
  const arrivalShown = useShown(arrivalO, 0.3);

  return (
    <section className="stage" id="home" ref={ref} aria-label="Villa introduction" data-frame-end="138" data-scrim-end="0.1">
      <div className="stage-sticky">
        <motion.div className="stage-shade" style={{ opacity: shade }} />

        {/* Scene 1 · Depth (underwater) — visible on load */}
        <motion.div className="sc-depth" style={{ opacity: depthO, y: depthY, pointerEvents: depthPE }}>
          <div className="depth-top">
            <motion.div className="depth-copy" variants={enter} initial={reduce ? false : "hidden"} animate="show">
              <motion.p variants={enterItem} className="eyebrow gold">Luxury diving &amp; coastal estates</motion.p>
              <motion.p variants={enterItem} className="depth-discover">D I S C O V E R</motion.p>
              <BlurText as="h2" className="depth-title" text="Luxury" animateBy="letters" trigger="load" delay={70} stepDuration={0.45} direction="bottom" blur={14} distance={40} />
              <motion.p variants={enterItem} className="depth-sub">B E N E A T H · T H E · S U R F A C E</motion.p>
              <motion.p variants={enterItem} className="depth-text">Where the coastline continues below the waterline — private reefs, quiet depths and residences that open to both.</motion.p>
            </motion.div>
            <motion.div className="depth-actions" initial={reduce ? false : { opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.9 }}>
              <a className="btn-ghost" href="#residences" onClick={onNav("#residences")}>Explore residences <i className="fa-solid fa-arrow-right" /></a>
              <a className="btn-ghost dim" href="#contact" onClick={onNav("#contact")}><i className="fa-regular fa-circle-play" /> Private viewing</a>
            </motion.div>
          </div>
          <motion.div className="depth-bar" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE, delay: 1.1 }}>
            <div className="depth-social">
              <a href="#contact" onClick={onNav("#contact")} aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
              <a href="#contact" onClick={onNav("#contact")} aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
              <a href="#contact" onClick={onNav("#contact")} aria-label="WhatsApp"><i className="fa-brands fa-whatsapp" /></a>
            </div>
            <span className="depth-info"><i className="fa-solid fa-phone" /> Private line · by appointment</span>
            <span className="depth-info hide-sm"><i className="fa-solid fa-location-dot" /> Coastal Collection · Worldwide</span>
            <a className="scroll-cue" href="#residences" onClick={onNav("#residences")}>Scroll to explore <span><i className="fa-solid fa-arrow-down" /></span></a>
          </motion.div>
        </motion.div>

        {/* drone fly-by (as in the reference) */}
        <motion.div className="drone" style={{ x: droneX, y: droneY, scale: droneS, opacity: droneO, rotate: droneR }} aria-hidden="true">
          <Drone />
        </motion.div>

        {/* Scene 2 · Horizon (coast) */}
        <div className="sc-horizon">
          <div className="horizon-copy">
            <Beat p={p} inR={[0.33, 0.4]} outR={[0.6, 0.67]} className="horizon-head">
              {horizonShown
                ? <BlurText as="h2" text={"Where Elegance\nMeets the"} accent="Ocean" trigger="load" delay={90} direction="bottom" blur={12} distance={36} />
                : <h2 className="pre-blur">Where Elegance<br />Meets the <em>Ocean</em></h2>}
            </Beat>
            <Beat p={p} as="p" className="lede" inR={[0.35, 0.42]} outR={[0.6, 0.67]}>A rare collection of oceanfront residences crafted for those who value timeless design and exceptional living.</Beat>
            <Beat p={p} className="btn-row" inR={[0.37, 0.44]} outR={[0.6, 0.67]}>
              <a className="btn-white" href="#residences" onClick={onNav("#residences")}>View Residences <span><i className="fa-solid fa-arrow-right" /></span></a>
              <a className="btn-text" href="#contact" onClick={onNav("#contact")}><i className="fa-regular fa-circle-play" /> Book a viewing</a>
            </Beat>
          </div>
          <Beat p={p} className="horizon-aside" inR={[0.36, 0.44]} outR={[0.6, 0.67]} lift={0}>
            {features.map(([ic, t, d]) => (
              <div key={t} className="glass-row"><i className={`fa-solid ${ic}`} /><div><strong>{t}</strong><span>{d}</span></div></div>
            ))}
          </Beat>
          <Beat p={p} className="horizon-stats" inR={[0.39, 0.46]} outR={[0.6, 0.67]}>
            <div><b>12+</b><span>Exclusive Residences</span></div>
            <div><b>30,000+</b><span>Sq. Ft. of Living Space</span></div>
            <div><b>180°</b><span>Oceanfront Views</span></div>
            <div><b>24/7</b><span>Private Concierge</span></div>
          </Beat>
        </div>

        {/* Scene 3 · Arrival (villa) */}
        <motion.div className="sc-arrival" style={{ opacity: arrivalO, pointerEvents: arrivalPE }}>
          <div className="arrival-top">
            <div className="arrival-head">
              <p className="eyebrow gold">Private villa collection · 2026</p>
              {arrivalShown
                ? <BlurText as="h1" className="arrival-title" text="Aurelia" animateBy="letters" trigger="load" delay={55} direction="bottom" blur={12} distance={30} />
                : <h1 className="arrival-title pre-blur">Aurelia</h1>}
              <p className="arrival-sub">Beyond luxury. <em>A place to belong.</em></p>
              <div className="depth-social arrival-social">
                <a href="#contact" onClick={onNav("#contact")} aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
                <a href="#contact" onClick={onNav("#contact")} aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
                <a href="#contact" onClick={onNav("#contact")} aria-label="WhatsApp"><i className="fa-brands fa-whatsapp" /></a>
              </div>
            </div>
            <div className="arrival-badge">
              <div className="badge-ring"><img src={asset("aurelia-mark.png")} alt="" /></div>
              <span className="badge-pill"><i className="fa-solid fa-star" /> Signature 2026</span>
            </div>
          </div>
          <motion.div className="arrival-cards" style={{ y: cardsY }}>
            <div className="card-rail">
              {heroCards.map((c) => (
                <motion.div key={c.n} whileHover={reduce ? undefined : { y: -8 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
                  <Link to={`/residences/${c.slug}`} className="glass-card">
                    <img className="gc-img" src={frameUrl(c.frame - 1)} alt="" loading="lazy" decoding="async" />
                    <span className="gc-num">{c.n}</span>
                    <span className="gc-title">{c.name}</span>
                    <span className="gc-place"><i className="fa-solid fa-location-dot" /> {c.place}</span>
                    <span className="gc-icons"><i className="fa-solid fa-bed" /><i className="fa-solid fa-water-ladder" /></span>
                  </Link>
                </motion.div>
              ))}
            </div>
            <Link className="pill-link" to="/residences">View all residences <i className="fa-solid fa-arrow-right" /></Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
