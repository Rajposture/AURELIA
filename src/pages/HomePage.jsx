import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Backdrop from "../Backdrop.jsx";
import Stage from "../Stage.jsx";
import { Residences, About, Contact } from "../Sections.jsx";
import SpinViewer from "../components/SpinViewer.jsx";

export default function HomePage() {
  const location = useLocation();

  useEffect(() => {
    document.title = "Aurelia Estates — Beyond Luxury. A Place to Belong.";
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash;
    const timer = setTimeout(() => {
      const el = document.querySelector(id);
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const top = el.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    }, 80);
    return () => clearTimeout(timer);
  }, [location.hash]);

  const onNav = (hash) => (e) => {
    e.preventDefault();
    const el = document.querySelector(hash);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = hash === "#home" ? 0 : el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <Backdrop />
      <main className="page-content">
        <Stage onNav={onNav} />
        <Residences />
        <About />
        <Contact />
        <SpinViewer />
      </main>
    </>
  );
}
