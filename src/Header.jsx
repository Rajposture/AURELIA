import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll } from "motion/react";
import { EASE } from "./motion.jsx";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/*
  Navigation — adapted from 21st.dev's "tubelight" navbar pattern (Motion layoutId lamp that
  glides between items), rebuilt in the Aurelia design system (plain CSS, no Tailwind/shadcn).
  The lamp follows the hovered item, otherwise the section currently in view (scroll-spy).
*/
const LINKS = [
  { hash: "#home", label: "Home" },
  { hash: "#residences", label: "Residences" },
  { hash: "#story", label: "Our story" },
  { hash: "#features", label: "Features" },
  { hash: "#villa-3d", label: "3D Tour" }
];
const SERVICES = ["Private viewings", "Property advisory", "Owner services"];
const SPY = ["#home", "#residences", "#story", "#features", "#contact", "#villa-3d"];

function useActiveSection() {
  const [active, setActive] = useState("#home");
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.42;
      let current = "#home";
      SPY.forEach((h) => { const el = document.querySelector(h); if (el && el.getBoundingClientRect().top <= line) current = h; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = "#villa-3d";
      setActive(current);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return active;
}

export default function Header({ onNav }) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const active = useActiveSection();
  const toggleRef = useRef(null);
  const panelRef = useRef(null);
  const lamp = hovered ?? active;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  /* mobile menu: lock scroll, close on Escape / desktop resize, keep focus inside */
  useEffect(() => {
    if (!menuOpen) return undefined;
    const html = document.documentElement;
    html.classList.add("menu-locked");
    const first = panelRef.current?.querySelector("a,button");
    first?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") { setMenuOpen(false); toggleRef.current?.focus(); }
      if (e.key === "Tab" && panelRef.current) {
        const items = [toggleRef.current, ...panelRef.current.querySelectorAll("a,button")];
        const i = items.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth > 900) setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => { html.classList.remove("menu-locked"); document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); };
  }, [menuOpen]);

  const go = (hash) => (e) => { setMenuOpen(false); setServicesOpen(false); onNav(hash)(e); };

  return (
    <motion.header
      className={`site-header ${scrolled ? "is-scrolled" : ""} ${menuOpen ? "menu-open" : ""}`}
      initial={reduce ? false : { y: -90, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
    >
      <motion.span className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <a className="brand" href="#home" onClick={go("#home")} aria-label="Aurelia Estates home">
        <img className="brand-mark" src={asset("aurelia-mark.png")} alt="" />
        <img className="brand-word" src={asset("aurelia-wordmark.png")} alt="Aurelia Estates" />
      </a>

      {/* desktop */}
      <nav className="main-nav" aria-label="Main navigation" onMouseLeave={() => setHovered(null)}>
        <div className="nav-track">
          {LINKS.map((l) => (
            <a key={l.hash} href={l.hash} onClick={go(l.hash)} onMouseEnter={() => setHovered(l.hash)} onFocus={() => setHovered(l.hash)} onBlur={() => setHovered(null)} className={active === l.hash ? "is-active" : ""} aria-current={active === l.hash ? "true" : undefined}>
              {lamp === l.hash && (
                <motion.span className="nav-lamp" layoutId="nav-lamp" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                  <span className="nav-lamp-glow" />
                </motion.span>
              )}
              <span className="nav-label">{l.label}</span>
            </a>
          ))}
          <div className={`nav-dropdown ${servicesOpen ? "open" : ""}`} onMouseEnter={() => { setHovered("services"); setServicesOpen(true); }} onMouseLeave={() => setServicesOpen(false)}>
            <button className="nav-dropdown-trigger" type="button" aria-expanded={servicesOpen} aria-haspopup="true" onClick={() => setServicesOpen((o) => !o)} onFocus={() => setHovered("services")}>
              {lamp === "services" && (
                <motion.span className="nav-lamp" layoutId="nav-lamp" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                  <span className="nav-lamp-glow" />
                </motion.span>
              )}
              <span className="nav-label">Services <i className="fa-solid fa-chevron-down chevron" /></span>
            </button>
            <AnimatePresence>
              {servicesOpen && (
                <motion.div className="dropdown-menu" initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.25, ease: EASE }}>
                  {SERVICES.map((s) => <a key={s} href="#contact" onClick={go("#contact")}>{s}</a>)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <a href="#contact" className={`nav-contact ${active === "#contact" ? "is-active" : ""}`} onClick={go("#contact")}>Contact <i className="fa-solid fa-arrow-right" /></a>
      </nav>

      {/* mobile */}
      <button ref={toggleRef} className="menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen((o) => !o)}>
        <span /><span />
      </button>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            ref={panelRef}
            className="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduce ? { opacity: 0 } : { clipPath: "circle(0% at calc(100% - 44px) 36px)" }}
            animate={reduce ? { opacity: 1 } : { clipPath: "circle(150% at calc(100% - 44px) 36px)" }}
            exit={reduce ? { opacity: 0 } : { clipPath: "circle(0% at calc(100% - 44px) 36px)" }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <motion.nav className="mobile-links" aria-label="Mobile navigation" initial="hidden" animate="show" exit="hidden" variants={{ hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } }, show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } } }}>
              {[...LINKS, { hash: "#contact", label: "Contact" }].map((l, i) => (
                <motion.a key={l.hash} href={l.hash} onClick={go(l.hash)} className={active === l.hash ? "is-active" : ""} variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}>
                  <small>0{i + 1}</small>{l.label}
                </motion.a>
              ))}
              <motion.div className="mobile-services" variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}>
                <span>Services</span>
                {SERVICES.map((s) => <a key={s} href="#contact" onClick={go("#contact")}>{s}</a>)}
              </motion.div>
              <motion.a className="btn-gold mobile-cta" href="#contact" onClick={go("#contact")} variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}>
                Book a private viewing <i className="fa-solid fa-arrow-right" />
              </motion.a>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
