import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import Lenis from "lenis";
import Stage from "./Stage.jsx";
import { Manifesto, Residences, Experience, Philosophy, Standard, Contact, Footer } from "./Sections.jsx";
import "./styles.css";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

function Header({ onNav }) {
  const [scrolled, setScrolled] = useState(false);
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 60);
      const st = document.querySelector(".stage");
      setSolid(window.scrollY > (st ? st.offsetHeight - window.innerHeight - 40 : 400));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const go = (hash) => (e) => { setMenuOpen(false); setServicesOpen(false); onNav(hash)(e); };
  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""} ${solid ? "is-solid" : ""}`}>
      <a className="brand" href="#home" onClick={go("#home")} aria-label="Aurelia Estates home">
        <img className="brand-mark" src={asset("aurelia-mark.png")} alt="" />
        <img className="brand-word" src={asset("aurelia-wordmark.png")} alt="Aurelia Estates" />
      </a>
      <button className="menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
      <nav id="primary-navigation" className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
        <a href="#home" onClick={go("#home")}>Home</a>
        <a href="#residences" onClick={go("#residences")}>Residences</a>
        <a href="#features" onClick={go("#features")}>Features</a>
        <div className={`nav-dropdown ${servicesOpen ? "open" : ""}`}>
          <button className="nav-dropdown-trigger" type="button" aria-expanded={servicesOpen} onClick={() => setServicesOpen((o) => !o)}>Services <span className="chevron">⌄</span></button>
          <div className="dropdown-menu">
            <a href="#experience" onClick={go("#experience")}>Private viewings</a>
            <a href="#experience" onClick={go("#experience")}>Property advisory</a>
            <a href="#contact" onClick={go("#contact")}>Owner services</a>
          </div>
        </div>
        <a href="#story" onClick={go("#story")}>Our story</a>
        <a href="#contact" className="nav-contact" onClick={go("#contact")}>Contact <i className="fa-solid fa-arrow-right" /></a>
      </nav>
    </header>
  );
}

function App() {
  const reduce = useReducedMotion();
  const lenisRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  /* inertial smooth scrolling — what makes the scrubbed scenes feel cinematic */
  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    let raf = 0;
    const tick = (t) => { lenis.raf(t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); lenisRef.current = null; };
  }, [reduce]);

  const onNav = (hash) => (e) => {
    e.preventDefault();
    const el = document.querySelector(hash);
    if (!el) return;
    if (lenisRef.current) lenisRef.current.scrollTo(hash === "#home" ? 0 : el, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else if (hash === "#home") window.scrollTo({ top: 0, behavior: "smooth" });
    else el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <motion.div className="page-progress" style={{ scaleX: bar }} />
      <Header onNav={onNav} />
      <main>
        <Stage lenisRef={lenisRef} />
        <Manifesto />
        <Residences />
        <Experience />
        <Philosophy />
        <Standard />
        <Contact />
      </main>
      <Footer onNav={onNav} />
    </>
  );
}

createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
