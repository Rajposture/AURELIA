import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion, useScroll } from "motion/react";
import { EASE } from "./motion.jsx";
import { useVault } from "./context/VaultContext.jsx";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/residences", label: "Residences" },
  { to: "/about", label: "About" },
  { to: "/#villa-3d", label: "3D Tour", hash: "#villa-3d" }
];

const SERVICES = [
  { to: "/services", label: "All bespoke services" },
  { to: "/contact?service=Private%20viewing", label: "Private viewings" },
  { to: "/contact?service=Property%20advisory", label: "Property advisory" },
  { to: "/contact?service=Owner%20services", label: "Owner services" }
];

export default function Header() {
  const reduce = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const { savedSlugs, openVault } = useVault();
  const { scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const toggleRef = useRef(null);
  const panelRef = useRef(null);

  const isRouteActive = (to) => {
    if (to === "/") return location.pathname === "/" && location.hash !== "#villa-3d";
    if (to === "/#villa-3d") return location.pathname === "/" && location.hash === "#villa-3d";
    if (to === "/residences") return location.pathname.startsWith("/residences");
    return location.pathname === to;
  };

  const activeKey =
    location.pathname.startsWith("/services")
      ? "services"
      : location.pathname === "/contact"
        ? "/contact"
        : LINKS.find((l) => isRouteActive(l.to))?.to || "/";

  const lamp = hovered ?? activeKey;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 36);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false);
    setServicesOpen(false);
  }, [location.pathname, location.search, location.hash]);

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
    return () => {
      html.classList.remove("menu-locked");
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const handleTourClick = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    setServicesOpen(false);
    if (location.pathname === "/") {
      const el = document.querySelector("#villa-3d");
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
      }
      navigate("/#villa-3d", { replace: true });
    } else {
      navigate("/#villa-3d");
    }
  };

  return (
    <motion.header
      className={`site-header ${scrolled || location.pathname !== "/" ? "is-scrolled" : ""} ${menuOpen ? "menu-open" : ""}`}
      initial={reduce ? false : { y: -90, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
    >
      <motion.span className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <Link className="brand" to="/" aria-label="Aurelia Estates home">
        <img className="brand-mark" src={asset("aurelia-mark.png")} alt="" />
        <img className="brand-word" src={asset("aurelia-wordmark.png")} alt="Aurelia Estates" />
      </Link>

      {/* desktop */}
      <nav className="main-nav" aria-label="Main navigation" onMouseLeave={() => setHovered(null)}>
        <div className="nav-track">
          {LINKS.map((l) => {
            const active = activeKey === l.to;
            const commonProps = {
              onMouseEnter: () => setHovered(l.to),
              onFocus: () => setHovered(l.to),
              onBlur: () => setHovered(null),
              className: active ? "is-active" : "",
              "aria-current": active ? "page" : undefined
            };
            const inner = (
              <>
                {lamp === l.to && (
                  <motion.span className="nav-lamp" layoutId="nav-lamp" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                    <span className="nav-lamp-glow" />
                  </motion.span>
                )}
                <span className="nav-label">{l.label}</span>
              </>
            );
            return l.hash ? (
              <a key={l.to} href={l.to} onClick={handleTourClick} {...commonProps}>{inner}</a>
            ) : (
              <Link key={l.to} to={l.to} {...commonProps}>{inner}</Link>
            );
          })}

          <div
            className={`nav-dropdown ${servicesOpen ? "open" : ""}`}
            onMouseEnter={() => { setHovered("services"); setServicesOpen(true); }}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              className={`nav-dropdown-trigger ${activeKey === "services" ? "is-active" : ""}`}
              type="button"
              aria-expanded={servicesOpen}
              aria-haspopup="true"
              aria-current={activeKey === "services" ? "page" : undefined}
              onClick={() => navigate("/services")}
              onFocus={() => setHovered("services")}
              onKeyDown={(e) => { if (e.key === "Escape") setServicesOpen(false); }}
            >
              {lamp === "services" && (
                <motion.span className="nav-lamp" layoutId="nav-lamp" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                  <span className="nav-lamp-glow" />
                </motion.span>
              )}
              <span className="nav-label">
                Services <i className="fa-solid fa-chevron-down chevron" />
              </span>
            </button>
            <AnimatePresence>
              {servicesOpen && (
                <motion.div
                  className="dropdown-menu"
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  {SERVICES.map((s) => (
                    <Link key={s.to} to={s.to}>{s.label}</Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <button
          type="button"
          className="nav-vault-btn"
          aria-label={`Open VIP Client Vault (${savedSlugs.length} saved)`}
          onClick={() => openVault("shortlist")}
        >
          <i className={savedSlugs.length > 0 ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} aria-hidden="true" />
          <span>Vault</span>
          {savedSlugs.length > 0 && <strong className="nav-vault-count">{savedSlugs.length}</strong>}
        </button>
        <Link to="/contact" className={`nav-contact ${location.pathname === "/contact" ? "is-active" : ""}`}>
          Contact <i className="fa-solid fa-arrow-right" />
        </Link>
      </nav>

      {/* mobile */}
      <div className="mobile-header-actions">
        <button
          type="button"
          className="mobile-vault-trigger"
          aria-label={`Open VIP Client Vault (${savedSlugs.length} saved)`}
          onClick={() => { setMenuOpen(false); openVault("shortlist"); }}
        >
          <i className={savedSlugs.length > 0 ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} aria-hidden="true" />
          {savedSlugs.length > 0 && <span>{savedSlugs.length}</span>}
        </button>
        <button
          ref={toggleRef}
          className="menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span /><span />
        </button>
      </div>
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
            <motion.nav
              className="mobile-links"
              aria-label="Mobile navigation"
              initial="hidden"
              animate="show"
              exit="hidden"
              variants={{
                hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
                show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } }
              }}
            >
              {[
                { to: "/", label: "Home" },
                { to: "/residences", label: "Residences" },
                { to: "/about", label: "About" },
                { to: "/services", label: "Services" },
                { to: "/#villa-3d", label: "3D Tour", hash: "#villa-3d" },
                { to: "/contact", label: "Contact" }
              ].map((l, i) => (
                <motion.div
                  key={l.to}
                  variants={{
                    hidden: { opacity: 0, y: 26 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } }
                  }}
                >
                  {l.hash ? (
                    <a href={l.to} onClick={handleTourClick} className={`mobile-link-row ${isRouteActive(l.to) ? "is-active" : ""}`}>
                      <small>0{i + 1}</small>{l.label}
                    </a>
                  ) : (
                    <Link to={l.to} className={`mobile-link-row ${isRouteActive(l.to) ? "is-active" : ""}`}>
                      <small>0{i + 1}</small>{l.label}
                    </Link>
                  )}
                </motion.div>
              ))}
              <motion.div
                className="mobile-services"
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } }
                }}
              >
                <span>Direct Advisory</span>
                {SERVICES.slice(1).map((s) => (
                  <Link key={s.to} to={s.to}>{s.label}</Link>
                ))}
                <button
                  type="button"
                  className="mobile-vault-row"
                  onClick={() => { setMenuOpen(false); openVault("track"); }}
                >
                  Track private viewing status <i className="fa-solid fa-compass" />
                </button>
              </motion.div>
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } }
                }}
              >
                <Link className="btn-gold mobile-cta" to="/contact">
                  Book a private viewing <i className="fa-solid fa-arrow-right" />
                </Link>
              </motion.div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
