import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import EnquiryForm from "../components/EnquiryForm.jsx";
import { Reveal } from "../motion.jsx";
import { VillaArt, useFrames } from "../art.jsx";
import { frameUrl } from "../stage.js";
import { FALLBACK_RESIDENCES } from "../data/residences.js";
import { fetchResidenceBySlug } from "../lib/api.js";
import { useVault } from "../context/VaultContext.jsx";

export default function ResidenceDetailPage() {
  const { slug } = useParams();
  const hasFrames = useFrames();
  const { isSaved, toggleSave, openVault } = useVault();
  const [villa, setVilla] = useState(() => FALLBACK_RESIDENCES.find((r) => r.slug === slug) || null);
  const [loading, setLoading] = useState(!villa);
  const [activeFrame, setActiveFrame] = useState(villa?.frame || 150);

  useEffect(() => {
    let alive = true;
    const localMatch = FALLBACK_RESIDENCES.find((r) => r.slug === slug) || null;
    setVilla(localMatch);
    if (localMatch) {
      setActiveFrame(localMatch.frame);
      document.title = `${localMatch.name} — Aurelia Estates`;
    }
    setLoading(!localMatch);
    fetchResidenceBySlug(slug).then(({ item }) => {
      if (!alive) return;
      setVilla(item);
      if (item) {
        setActiveFrame(item.frame);
        document.title = `${item.name} — Aurelia Estates`;
      } else {
        document.title = "Residence Not Found — Aurelia Estates";
      }
      setLoading(false);
    });
    return () => { alive = false; };
  }, [slug]);

  if (loading && !villa) {
    return (
      <>
        <PageBackdrop frame={150} scrim={0.6} />
        <main className="page-content subpage">
          <section className="page-hero not-found-hero">
            <span className="eyebrow gold">Loading Residence</span>
            <h1 className="page-title">Preparing architectural dossier...</h1>
          </section>
        </main>
      </>
    );
  }

  if (!villa) {
    return (
      <>
        <PageBackdrop frame={280} scrim={0.62} />
        <main className="page-content subpage">
          <section className="page-hero">
            <span className="eyebrow gold">Portfolio</span>
            <h1 className="page-title">Residence not found.</h1>
            <p className="page-lede">This residence may have been privately acquired or moved off-market.</p>
            <Link className="btn-gold" to="/residences">
              Return to residences <i className="fa-solid fa-arrow-right" />
            </Link>
          </section>
        </main>
      </>
    );
  }

  const gallery = villa?.galleryFrames?.length ? villa.galleryFrames : [villa?.frame || 150];
  const others = FALLBACK_RESIDENCES.filter((r) => r.slug !== villa?.slug).slice(0, 3);

  return (
    <>
      <PageBackdrop frame={villa?.frame || 150} scrim={0.58} />
      <main className="page-content subpage">
        <section className="page-hero detail-hero">
          <Link className="back-link" to="/residences">
            <i className="fa-solid fa-arrow-left" /> All residences
          </Link>
          <div className="detail-head-row">
            <div>
              <span className="eyebrow gold">
                <ShinyText text={`${villa.collectionLabel} · ${villa.status}`} color="#f3d284" shineColor="#fffaf0" speed={3.2} />
              </span>
              <BlurText
                as="h1"
                className="page-title"
                text={villa.name}
                trigger="load"
                delay={50}
                direction="bottom"
                blur={10}
                distance={24}
              />
              <p className="detail-location">
                <i className="fa-solid fa-location-dot" aria-hidden="true" /> {villa.location} · {villa.region}
              </p>
            </div>
            <div className="detail-price-box">
              <span>Guide price</span>
              <strong>{villa.price}</strong>
              <div className="detail-vault-actions">
                <button
                  type="button"
                  className={`detail-vault-btn ${isSaved(villa.slug) ? "is-saved" : ""}`}
                  onClick={() => toggleSave(villa.slug)}
                >
                  <i className={isSaved(villa.slug) ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} aria-hidden="true" />
                  {isSaved(villa.slug) ? "Saved in Vault" : "Save to Vault"}
                </button>
                <button
                  type="button"
                  className="detail-vault-btn"
                  onClick={() => {
                    if (!isSaved(villa.slug)) toggleSave(villa.slug);
                    openVault("compare");
                  }}
                >
                  <i className="fa-solid fa-table-columns" aria-hidden="true" /> Compare
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="sec detail-body">
          <div className="detail-gallery">
            <div className="detail-main-frame">
              {hasFrames ? (
                <img src={frameUrl(activeFrame - 1)} alt={`${villa.name} architectural view`} />
              ) : (
                <VillaArt variant={villa.art} />
              )}
              <span className="property-tag">{villa.tag}</span>
            </div>
            {hasFrames && gallery.length > 1 && (
              <div className="detail-thumbs" role="tablist" aria-label="Villa gallery views">
                {gallery.map((fr, i) => (
                  <button
                    key={fr}
                    type="button"
                    role="tab"
                    aria-selected={activeFrame === fr}
                    className={`detail-thumb ${activeFrame === fr ? "is-active" : ""}`}
                    onClick={() => setActiveFrame(fr)}
                  >
                    <img src={frameUrl(fr - 1)} alt={`${villa.name} view ${i + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="detail-specs-bar">
            <div><span>Bedrooms</span><strong>{villa.beds}</strong></div>
            <div><span>Bathrooms</span><strong>{villa.baths}</strong></div>
            <div><span>Interior</span><strong>{villa.sqft.toLocaleString()} sq. ft.</strong></div>
            <div><span>Estate Lot</span><strong>{villa.lotAcres}</strong></div>
            <div><span>Completed</span><strong>{villa.yearBuilt}</strong></div>
          </div>

          <div className="detail-columns">
            <div className="detail-narrative">
              <Reveal y={24} className="glass-panel">
                <span className="eyebrow gold">The Residence</span>
                <h2>Architecture in dialogue with the coastline.</h2>
                <p>{villa.description}</p>
                <p className="detail-arch-note">{villa.architecturalNote}</p>

                <div className="highlights-grid">
                  {villa.highlights.map((h) => (
                    <div key={h.label} className="highlight-cell">
                      <span>{h.label}</span>
                      <strong>{h.value}</strong>
                    </div>
                  ))}
                </div>
              </Reveal>

              <Reveal y={24} delay={0.08} className="glass-panel">
                <span className="eyebrow gold">Signature Amenities</span>
                <ul className="amenities-list">
                  {villa.amenities.map((a) => (
                    <li key={a}>
                      <i className="fa-solid fa-check" aria-hidden="true" /> {a}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <Reveal y={28} delay={0.12} className="detail-enquiry-col">
              <div className="detail-enquiry-head">
                <span className="eyebrow gold">Private Viewing</span>
                <h3>Arrange a discreet tour of {villa.name}</h3>
              </div>
              <EnquiryForm
                defaultInterest={villa.name}
                defaultService="Private viewing"
                sourcePage={`residence:${villa.slug}`}
              />
            </Reveal>
          </div>
        </section>

        <section className="sec related-sec">
          <div className="sec-head">
            <div>
              <span className="eyebrow gold">Continue Exploring</span>
              <h2>Other residences in the <em>collection.</em></h2>
            </div>
            <Link className="pill-link" to="/residences">View all residences <i className="fa-solid fa-arrow-right" /></Link>
          </div>
          <div className="related-grid">
            {others.map((o) => (
              <Link key={o.slug} className="prop-card" to={`/residences/${o.slug}`}>
                <div className="prop-img">
                  {hasFrames ? (
                    <img src={frameUrl(o.frame - 1)} alt={o.name} loading="lazy" />
                  ) : (
                    <VillaArt variant={o.art} />
                  )}
                  <span className="property-tag">{o.tag}</span>
                </div>
                <div className="prop-body">
                  <div className="property-meta">
                    <span>{o.collectionLabel}</span>
                    <span>{o.price}</span>
                  </div>
                  <h3>{o.name}</h3>
                  <p>{o.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
