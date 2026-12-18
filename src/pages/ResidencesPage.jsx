import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import { Reveal, RevealImage, rise, stagger } from "../motion.jsx";
import { VillaArt, useFrames } from "../art.jsx";
import { frameUrl } from "../stage.js";
import { COLLECTIONS, FALLBACK_RESIDENCES } from "../data/residences.js";
import { fetchResidences } from "../lib/api.js";
import { useVault } from "../context/VaultContext.jsx";

export default function ResidencesPage() {
  const hasFrames = useFrames();
  const reduce = useReducedMotion();
  const { savedSlugs, isSaved, toggleSave, openVault } = useVault();
  const [collection, setCollection] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [items, setItems] = useState(FALLBACK_RESIDENCES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Residences Collection — Aurelia Estates";
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      fetchResidences({ collection, search, sort }).then(({ items: list }) => {
        if (!alive) return;
        setItems(list);
        setLoading(false);
      });
    }, 120);
    return () => { alive = false; clearTimeout(timer); };
  }, [collection, search, sort]);

  return (
    <>
      <PageBackdrop frame={105} scrim={0.56} />
      <main className="page-content subpage">
        <section className="page-hero">
          <Reveal as="span" className="eyebrow gold" y={14}>
            <ShinyText text="Private Portfolio · 2026" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
          </Reveal>
          <BlurText
            as="h1"
            className="page-title"
            text="Residences with"
            accent="an enduring signature."
            trigger="load"
            delay={55}
            direction="bottom"
            blur={10}
            distance={26}
          />
          <Reveal as="p" className="page-lede" delay={0.12} y={18}>
            Each estate in the Aurelia collection is chosen for its coastal horizon, architectural restraint, and absolute privacy.
          </Reveal>
        </section>

        <section className="sec catalog-sec">
          <div className="catalog-toolbar">
            <div className="filter-pills" role="tablist" aria-label="Filter by collection">
              {COLLECTIONS.map((col) => (
                <button
                  key={col}
                  type="button"
                  role="tab"
                  aria-selected={collection === col}
                  className={collection === col ? "is-active" : ""}
                  onClick={() => setCollection(col)}
                >
                  {col}
                </button>
              ))}
            </div>

            <div className="catalog-inputs">
              <label className="search-field">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <span className="sr-only">Search residences</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by villa or location..."
                />
              </label>

              <label className="sort-field">
                <span className="sr-only">Sort residences</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="featured">Sort: Featured</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="sqft-desc">Living Area: Largest</option>
                  <option value="newest">Newest Built</option>
                </select>
              </label>
            </div>
          </div>

          <div className="catalog-meta">
            <span>{loading ? "Updating portfolio..." : `Showing ${items.length} residence${items.length === 1 ? "" : "s"}`}</span>
            <div className="catalog-meta-actions">
              {savedSlugs.length > 0 && (
                <button
                  type="button"
                  className="clear-filters"
                  onClick={() => openVault(savedSlugs.length >= 2 ? "compare" : "shortlist")}
                >
                  <i className="fa-solid fa-bookmark" aria-hidden="true" />{" "}
                  {savedSlugs.length >= 2 ? `Compare saved (${savedSlugs.length})` : `Open Vault (${savedSlugs.length})`}
                </button>
              )}
              {(collection !== "All" || search) && (
                <button
                  type="button"
                  className="clear-filters"
                  onClick={() => { setCollection("All"); setSearch(""); setSort("featured"); }}
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="empty-state">
              <h3>No residences match your filter.</h3>
              <p>Try clearing your search or contact our advisory desk for off-market coastal opportunities.</p>
              <div className="empty-actions">
                <button type="button" className="btn-ghost" onClick={() => { setCollection("All"); setSearch(""); }}>
                  Show all residences
                </button>
                <Link className="btn-gold" to="/contact">
                  Request off-market portfolio <i className="fa-solid fa-arrow-right" />
                </Link>
              </div>
            </div>
          ) : (
            <motion.div
              className={`catalog-grid ${loading ? "is-loading" : ""}`}
              variants={stagger(0.08)}
              initial={reduce ? false : "hidden"}
              animate="show"
              key={`${collection}-${sort}-${items.length}`}
            >
              {items.map((pr, idx) => {
                const saved = isSaved(pr.slug);
                return (
                  <motion.div
                    key={pr.slug}
                    className="prop-card-shell"
                    variants={rise}
                    whileHover={reduce ? undefined : { y: -8 }}
                    transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  >
                    <Link className="prop-card catalog-card" to={`/residences/${pr.slug}`}>
                      <div className="prop-img">
                        {hasFrames ? (
                          <RevealImage
                            src={frameUrl(pr.frame - 1)}
                            alt={`${pr.name} in ${pr.location}`}
                            delay={idx * 0.05}
                            blur={6}
                            duration={0.8}
                          />
                        ) : (
                          <VillaArt variant={pr.art} />
                        )}
                        <span className="property-tag">{pr.tag}</span>
                        <span className="price-badge">{pr.price}</span>
                      </div>
                      <div className="prop-body">
                        <div className="property-meta">
                          <span>{pr.collectionLabel}</span>
                          <span>{pr.status}</span>
                        </div>
                        <h3>{pr.name}</h3>
                        <span className="prop-location">
                          <i className="fa-solid fa-location-dot" aria-hidden="true" /> {pr.location}
                        </span>
                        <p>{pr.tagline}</p>
                        <div className="property-specs">
                          <span>{pr.beds} beds</span>
                          <i aria-hidden="true" />
                          <span>{pr.baths} baths</span>
                          <i aria-hidden="true" />
                          <span>{pr.sqft.toLocaleString()} sq. ft.</span>
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      className={`vault-save-btn is-catalog ${saved ? "is-saved" : ""}`}
                      aria-label={saved ? `Remove ${pr.name} from Vault` : `Save ${pr.name} to Vault`}
                      aria-pressed={saved}
                      onClick={() => toggleSave(pr.slug)}
                    >
                      <i className={saved ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} aria-hidden="true" />
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </section>

        <section className="sec banner-cta">
          <div className="banner-cta-card">
            <div>
              <span className="eyebrow gold">Off-Market Access</span>
              <h2>Seeking a bespoke coastal acquisition?</h2>
              <p>A portion of our portfolio is represented privately and never listed publicly.</p>
            </div>
            <Link className="btn-gold" to="/contact?service=Property%20advisory">
              Speak with an advisor <i className="fa-solid fa-arrow-right" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
