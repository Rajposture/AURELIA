import React from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import Backdrop from "./Backdrop.jsx";
import Header from "./Header.jsx";
import Stage from "./Stage.jsx";
import { Residences, About, Contact, Footer } from "./Sections.jsx";
import SpinViewer from "./components/SpinViewer.jsx";
import "./styles.css";

function App() {
  const onNav = (hash) => (e) => {
    e.preventDefault();
    const el = document.querySelector(hash);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = hash === "#home" ? 0 : el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <Header onNav={onNav} />
      <main className="page-content">
        <Stage onNav={onNav} />
        <Residences onNav={onNav} />
        <About />
        <Contact />
        <SpinViewer />
      </main>
      <Footer onNav={onNav} />
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
