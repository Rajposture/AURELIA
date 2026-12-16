import React, { Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";

import Header from "./Header.jsx";
import { Footer } from "./Sections.jsx";
import HomePage from "./pages/HomePage.jsx";
import "./styles.css";

const ResidencesPage = lazy(() => import("./pages/ResidencesPage.jsx"));
const ResidenceDetailPage = lazy(() => import("./pages/ResidenceDetailPage.jsx"));
const AboutPage = lazy(() => import("./pages/AboutPage.jsx"));
const ServicesPage = lazy(() => import("./pages/ServicesPage.jsx"));
const ContactPage = lazy(() => import("./pages/ContactPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}

function PageFallback() {
  return (
    <main className="page-content subpage">
      <div className="page-hero" style={{ minHeight: "60vh", alignContent: "center" }}>
        <span className="eyebrow gold">Loading</span>
      </div>
    </main>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <Header />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/residences" element={<ResidencesPage />} />
            <Route path="/residences/:slug" element={<ResidenceDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        <Footer />
      </BrowserRouter>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
