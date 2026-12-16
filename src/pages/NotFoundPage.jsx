import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import PageBackdrop from "../PageBackdrop.jsx";

export default function NotFoundPage() {
  useEffect(() => {
    document.title = "Page Not Found — Aurelia Estates";
  }, []);

  return (
    <>
      <PageBackdrop frame={295} scrim={0.62} />
      <main className="page-content subpage">
        <section className="page-hero not-found-hero">
          <span className="eyebrow gold">404 · Uncharted Horizon</span>
          <h1 className="page-title">This page has drifted <em>beyond the coast.</em></h1>
          <p className="page-lede">Return to our main showcase or browse the residences collection.</p>
          <div className="banner-cta-actions">
            <Link className="btn-gold" to="/">
              Back to Home <i className="fa-solid fa-arrow-right" />
            </Link>
            <Link className="btn-ghost" to="/residences">
              Explore Residences
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
