import React, { Suspense, lazy, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig, motion, useReducedMotion } from "motion/react";

import Header from "./Header.jsx";
import { Footer } from "./Sections.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import VaultDrawer from "./components/VaultDrawer.jsx";
import AIConcierge from "./components/AIConcierge.jsx";
import { VaultProvider } from "./context/VaultContext.jsx";
import HomePage from "./pages/HomePage.jsx";
import { frameUrl } from "./stage.js";
import "./styles.css";

const ResidencesPage = lazy(() => import("./pages/ResidencesPage.jsx"));
const ResidenceDetailPage = lazy(() => import("./pages/ResidenceDetailPage.jsx"));
const AboutPage = lazy(() => import("./pages/AboutPage.jsx"));
const ServicesPage = lazy(() => import("./pages/ServicesPage.jsx"));
const ContactPage = lazy(() => import("./pages/ContactPage.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}

/* Warm sub-page ambient backdrop frames during browser idle time for instant transitions */
function useWarmSubpageFrames() {
  useEffect(() => {
    const warm = () => {
      [104, 149, 209, 273].forEach((idx) => {
        const img = new Image();
        img.decoding = "async";
        img.src = frameUrl(idx);
      });
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(warm, 1400);
    return () => window.clearTimeout(t);
  }, []);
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

function AnimatedRoutes() {
  const location = useLocation();
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={location.pathname}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <Suspense fallback={<PageFallback />}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/residences" element={<ResidencesPage />} />
          <Route path="/residences/:slug" element={<ResidenceDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </motion.div>
  );
}

function App() {
  useWarmSubpageFrames();
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <VaultProvider>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <ScrollToTop />
          <Header />
          <ErrorBoundary>
            <div id="main-content">
              <AnimatedRoutes />
            </div>
          </ErrorBoundary>
          <Footer />
          <VaultDrawer />
          <AIConcierge />
        </VaultProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
