import React, { useEffect, useRef } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { createFrameRenderer, createSceneRenderer, probeFrames } from "./stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/* A text/UI block that enters and leaves on the shared scroll progress */
function Beat({ p, inR, outR, dy = 36, dx = 0, className = "", as = "div", children, style, ...rest }) {
  const Tag = motion[as];
  const opacity = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [0, 1, 1, 0]);
  const y = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [dy, 0, 0, -dy * 0.7]);
  const x = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [dx, 0, 0, -dx * 0.6]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));
  return <Tag className={className} style={{ opacity, y, x, pointerEvents, ...style }} {...rest}>{children}</Tag>;
}

function Counter({ p, range, to, suffix = "", comma = false }) {
  const v = useTransform(p, range, [0, to], { clamp: true });
  const text = useTransform(v, (n) => { const r = Math.round(n); return (comma ? r.toLocaleString("en-US") : r) + suffix; });
  return <motion.span>{text}</motion.span>;
}

const heroCards = [
  { n: "01", name: "The Ocean Crest", place: "Malibu Coast" },
  { n: "02", name: "The Aurelia Residence", place: "Cap Ferrat" },
  { n: "03", name: "The Solstice Villa", place: "Amalfi Horizon" },
  { n: "04", name: "Horizon Pavilion", place: "Costa Dourada" }
];

const chapters = [["Arrival", 0.1], ["Horizon", 0.38], ["Depth", 0.76]];

export default function Stage({ lenisRef }) {
  const ref = useRef(null);
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, reduce ? { duration: 0 } : { stiffness: 140, damping: 28, mass: 0.35 });

  /* canvas driver */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer, raf = 0, visible = true, disposed = false;
    const start = performance.now();
    const loop = (now) => {
      raf = 0;
      if (disposed || !visible) return;
      renderer?.render(p.get(), (now - start) / 1000);
      // ambient motion (waves, fish) only for the drawn scene; frames redraw on scroll
      if (renderer && !renderer.isFrames && !reduce) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
    const onResize = () => { renderer?.resize(); kick(); };

    probeFrames().then((hasFrames) => {
      if (disposed) return;
      renderer = hasFrames ? createFrameRenderer(canvas) : createSceneRenderer(canvas);
      renderer.isFrames = hasFrames;
      renderer.resize();
      kick();
    });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: "100px" });
    io.observe(ref.current);
    const off = p.on("change", kick);
    window.addEventListener("resize", onResize, { passive: true });
    return () => { disposed = true; cancelAnimationFrame(raf); io.disconnect(); off(); window.removeEventListener("resize", onResize); renderer?.dispose(); };
  }, [p, reduce]);

  const go = (hash) => (e) => {
    e.preventDefault();
    const el = document.querySelector(hash);
    if (!el) return;
    if (lenisRef?.current) lenisRef.current.scrollTo(el, { offset: -10, duration: 1.6 });
    else el.scrollIntoView({ behavior: "smooth" });
  };

  /* chapter rail */
  const railFill = useTransform(p, [0, 1], ["0%", "100%"]);
  const cue = useTransform(p, [0, 0.05], [1, 0]);
  const dim = useTransform(p, [0, 0.12, 0.3, 0.55, 0.7], [0.55, 0.3, 0.45, 0.3, 0.2]);

  /* scene 1 exits */
  const h1y = useTransform(p, [0.05, 0.2], [0, -90]);
  const h1o = useTransform(p, [0.04, 0.17], [1, 0]);
  const cardsY = useTransform(p, [0.05, 0.2], [0, 260]);
  const cardsO = useTransform(p, [0.08, 0.19], [1, 0]);
  const badgeS = useTransform(p, [0, 0.2], [1, 0.6]);
  const badgeO = useTransform(p, [0.04, 0.18], [1, 0]);
  const cardsPE = useTransform(cardsO, (o) => (o > 0.4 ? "auto" : "none"));

  return (
    <section className="stage" id="home" ref={ref} aria-label="Cinematic villa introduction">
      <div className="stage-sticky">
        <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />
        <motion.div className="stage-shade" style={{ opacity: dim }} />
        <div className="stage-vignette" />

        {/* ─────────── Scene 1 · Arrival ─────────── */}
        <motion.div className="s1-head" style={{ y: h1y, opacity: h1o }}>
          <motion.p className="eyebrow gold" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}>Private villa collection · 2026</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}>Aurelia</motion.h1>
          <motion.p className="s1-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.6 }}>Beyond luxury. <em>A place to belong.</em></motion.p>
          <motion.div className="s1-social" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.8 }}>
            <a href="#contact" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
            <a href="#contact" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
            <a href="#contact" aria-label="WhatsApp"><i className="fa-brands fa-whatsapp" /></a>
          </motion.div>
        </motion.div>

        <motion.div className="s1-badge" style={{ scale: badgeS, opacity: badgeO }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.5 }}>
          <div className="badge-ring"><img src={asset("aurelia-mark.png")} alt="" /></div>
          <span className="badge-pill"><i className="fa-solid fa-star" /> Signature 2026</span>
        </motion.div>

        <motion.div className="s1-cards" style={{ y: cardsY, opacity: cardsO, pointerEvents: cardsPE }}>
          <div className="card-rail">
            {heroCards.map((c, i) => (
              <motion.a key={c.n} href="#residences" onClick={go("#residences")} className="glass-card" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.7 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
                <span className="gc-num">{c.n}</span>
                <span className="gc-title">{c.name}</span>
                <span className="gc-place"><i className="fa-solid fa-location-dot" /> {c.place}</span>
                <span className="gc-icons"><i className="fa-solid fa-bed" /><i className="fa-solid fa-water-ladder" /></span>
              </motion.a>
            ))}
          </div>
          <a className="pill-link" href="#residences" onClick={go("#residences")}>View all residences <i className="fa-solid fa-arrow-right" /></a>
        </motion.div>

        {/* ─────────── Scene 2 · Horizon ─────────── */}
        <div className="s2">
          <div className="s2-copy">
            <Beat p={p} as="h2" inR={[0.27, 0.33]} outR={[0.46, 0.51]} dy={50}>Where Elegance<br />Meets the <em>Ocean</em></Beat>
            <Beat p={p} as="p" className="lede" inR={[0.29, 0.35]} outR={[0.46, 0.5]}>A rare collection of oceanfront residences crafted for those who value timeless design and exceptional living.</Beat>
            <Beat p={p} className="btn-row" inR={[0.31, 0.37]} outR={[0.45, 0.49]}>
              <a className="btn-white" href="#residences" onClick={go("#residences")}>View Residences <span><i className="fa-solid fa-arrow-right" /></span></a>
              <a className="btn-text" href="#experience" onClick={go("#experience")}><i className="fa-regular fa-circle-play" /> Watch Film</a>
            </Beat>
          </div>
          <div className="s2-aside">
            {[["fa-image", "Panoramic Views", "Uninterrupted ocean and sunset views."], ["fa-star", "World Class Design", "Award-winning architecture and interiors."], ["fa-bell-concierge", "Concierge Service", "Bespoke services for effortless living."]].map(([ic, t, d], i) => (
              <Beat key={t} p={p} className="glass-row" inR={[0.3 + i * 0.015, 0.36 + i * 0.015]} outR={[0.45, 0.49]} dx={90}>
                <i className={`fa-solid ${ic}`} /><div><strong>{t}</strong><span>{d}</span></div>
              </Beat>
            ))}
          </div>
          <Beat p={p} className="s2-stats" inR={[0.33, 0.4]} outR={[0.45, 0.49]} dy={50}>
            <div><b><Counter p={p} range={[0.33, 0.42]} to={12} suffix="+" /></b><span>Exclusive Residences</span></div>
            <div><b><Counter p={p} range={[0.33, 0.42]} to={30000} suffix="+" comma /></b><span>Sq. Ft. of Living Space</span></div>
            <div><b><Counter p={p} range={[0.33, 0.42]} to={180} suffix="°" /></b><span>Oceanfront Views</span></div>
            <div><b>24/7</b><span>Private Concierge</span></div>
          </Beat>
        </div>

        {/* ─────────── Scene 3 · Depth ─────────── */}
        <div className="s3">
          <Beat p={p} as="p" className="eyebrow gold s3-eyebrow" inR={[0.64, 0.69]} outR={[0.88, 0.92]}>Luxury diving &amp; coastal estates</Beat>
          <Beat p={p} as="p" className="s3-discover" inR={[0.65, 0.7]} outR={[0.88, 0.92]}>D I S C O V E R</Beat>
          <Beat p={p} as="h2" className="s3-title" inR={[0.66, 0.73]} outR={[0.89, 0.93]} dy={70}><span>L</span>uxury</Beat>
          <Beat p={p} as="p" className="s3-sub" inR={[0.69, 0.74]} outR={[0.88, 0.92]}>B E N E A T H &nbsp; T H E &nbsp; S U R F A C E</Beat>
          <Beat p={p} as="p" className="s3-copy" inR={[0.7, 0.76]} outR={[0.88, 0.92]}>Where the coastline continues below the waterline — private reefs, quiet depths and residences that open to both.</Beat>
          <Beat p={p} className="s3-actions" inR={[0.7, 0.76]} outR={[0.88, 0.92]} dx={80}>
            <a className="btn-ghost" href="#residences" onClick={go("#residences")}>Explore Residences <i className="fa-solid fa-arrow-right" /></a>
            <a className="btn-ghost dim" href="#experience" onClick={go("#experience")}><i className="fa-regular fa-circle-play" /> Watch Film</a>
          </Beat>
          <Beat p={p} className="s3-bar" inR={[0.72, 0.78]} outR={[0.88, 0.92]} dy={30}>
            <span><i className="fa-solid fa-phone" /> Private line · by appointment</span>
            <span><i className="fa-solid fa-location-dot" /> Coastal Collection · Worldwide</span>
            <a href="#story" onClick={go("#story")}>Scroll to explore <i className="fa-solid fa-arrow-down" /></a>
          </Beat>
        </div>

        <motion.div className="scroll-cue" style={{ opacity: cue }}><span /> Scroll to discover</motion.div>

        <div className="chapter-rail" aria-hidden="true">
          <div className="rail-line"><motion.i style={{ height: railFill }} /></div>
          {chapters.map(([name, at]) => <ChapterDot key={name} p={p} name={name} at={at} />)}
        </div>
      </div>
    </section>
  );
}

function ChapterDot({ p, name, at }) {
  const o = useTransform(p, [at - 0.2, at, at + 0.2], [0.35, 1, 0.35]);
  const s = useTransform(p, [at - 0.12, at, at + 0.12], [1, 1.6, 1]);
  return <motion.span className="chapter" style={{ opacity: o }}><motion.i style={{ scale: s }} />{name}</motion.span>;
}
