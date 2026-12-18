import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useVault } from "../context/VaultContext.jsx";
import { FALLBACK_RESIDENCES } from "../data/residences.js";
import { trackEnquiry } from "../lib/api.js";
import { frameUrl } from "../stage.js";
import { useFrames, VillaArt } from "../art.jsx";
import { EASE } from "../motion.jsx";

const STATUS_STEPS = [
  { key: "new", label: "Enquiry Received", desc: "Logged in the Aurelia private registry." },
  { key: "contacted", label: "Advisor Assigned", desc: "Senior coastal advisor reviewing & reaching out." },
  { key: "scheduled", label: "Viewing Confirmed", desc: "Discreet private tour itinerary arranged." }
];

function statusRank(status) {
  if (status === "scheduled") return 2;
  if (status === "contacted") return 1;
  return 0;
}

export default function VaultDrawer() {
  const reduce = useReducedMotion();
  const hasFrames = useFrames();
  const {
    savedResidences,
    toggleSave,
    clearVault,
    isOpen,
    activeTab,
    setActiveTab,
    closeVault,
    recentRefs,
    trackPrefill
  } = useVault();

  const [refInput, setRefInput] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackData, setTrackData] = useState(null);

  const runLookup = async (codeToLookup) => {
    const clean = String(codeToLookup || "").trim().toUpperCase();
    if (!clean) {
      setTrackError("Please enter your booking reference (e.g. AUR-2026-8F3A1C).");
      return;
    }
    setTracking(true);
    setTrackError("");
    try {
      const res = await trackEnquiry(clean);
      setTrackData(res.data || null);
    } catch (err) {
      setTrackData(null);
      setTrackError(err.message || "Could not locate that booking reference.");
    } finally {
      setTracking(false);
    }
  };

  useEffect(() => {
    const candidate = trackPrefill || recentRefs[0] || "";
    if (candidate && !refInput) {
      setRefInput(candidate);
    }
    if (isOpen && activeTab === "track") {
      const codeToFetch = trackPrefill || refInput || recentRefs[0] || "";
      if (codeToFetch) {
        setRefInput(codeToFetch);
        runLookup(codeToFetch);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackPrefill, isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeVault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, closeVault]);

  const compareItems = savedResidences.slice(0, 3);
  const availableToAdd = FALLBACK_RESIDENCES.filter(
    (r) => !savedResidences.some((s) => s.slug === r.slug)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="vault-overlay" role="dialog" aria-modal="true" aria-label="Aurelia Client Vault">
          <motion.div
            className="vault-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeVault}
          />
          <motion.aside
            className={`vault-panel ${activeTab === "compare" ? "is-wide" : ""}`}
            initial={reduce ? { opacity: 0 } : { x: "100%", opacity: 0.6 }}
            animate={reduce ? { opacity: 1 } : { x: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: "100%", opacity: 0.6 }}
            transition={{ duration: 0.38, ease: EASE }}
          >
            <div className="vault-head">
              <div>
                <span className="eyebrow gold">VIP Client Vault</span>
                <h2>Private Dossier &amp; Tracker</h2>
              </div>
              <button type="button" className="vault-close" aria-label="Close Vault" onClick={closeVault}>
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>

            <div className="vault-tabs" role="tablist" aria-label="Client vault sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "shortlist"}
                className={activeTab === "shortlist" ? "is-active" : ""}
                onClick={() => setActiveTab("shortlist")}
              >
                <i className="fa-regular fa-bookmark" aria-hidden="true" /> Shortlist ({savedResidences.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "compare"}
                className={activeTab === "compare" ? "is-active" : ""}
                onClick={() => setActiveTab("compare")}
              >
                <i className="fa-solid fa-table-columns" aria-hidden="true" /> Compare
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "track"}
                className={activeTab === "track" ? "is-active" : ""}
                onClick={() => setActiveTab("track")}
              >
                <i className="fa-solid fa-compass" aria-hidden="true" /> Track Viewing
              </button>
            </div>

            <div className="vault-body">
              {activeTab === "shortlist" && (
                <div className="vault-shortlist">
                  {savedResidences.length === 0 ? (
                    <div className="vault-empty">
                      <span className="vault-empty-icon" aria-hidden="true">
                        <i className="fa-regular fa-bookmark" />
                      </span>
                      <h3>Your private shortlist is empty.</h3>
                      <p>
                        Save residences using the bookmark icon on any villa card to curate your personal coastal portfolio and compare specifications side by side.
                      </p>
                      <div className="vault-empty-picks">
                        <span>Quick add flagship estates:</span>
                        <div className="vault-chip-row">
                          {FALLBACK_RESIDENCES.slice(0, 3).map((r) => (
                            <button
                              key={r.slug}
                              type="button"
                              className="vault-chip"
                              onClick={() => toggleSave(r.slug)}
                            >
                              + {r.name}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Link className="btn-gold" to="/residences" onClick={closeVault}>
                        Browse all residences <i className="fa-solid fa-arrow-right" />
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="vault-bar">
                        <span>{savedResidences.length} saved residence{savedResidences.length === 1 ? "" : "s"}</span>
                        <div className="vault-bar-actions">
                          {savedResidences.length >= 2 && (
                            <button
                              type="button"
                              className="vault-link-btn gold"
                              onClick={() => setActiveTab("compare")}
                            >
                              Compare side-by-side <i className="fa-solid fa-arrow-right" />
                            </button>
                          )}
                          <button type="button" className="vault-link-btn" onClick={clearVault}>
                            Clear all
                          </button>
                        </div>
                      </div>

                      <div className="vault-list">
                        {savedResidences.map((villa) => (
                          <div key={villa.slug} className="vault-item">
                            <Link
                              to={`/residences/${villa.slug}`}
                              className="vault-item-media"
                              onClick={closeVault}
                            >
                              {hasFrames ? (
                                <img src={frameUrl(villa.frame - 1)} alt={villa.name} loading="lazy" />
                              ) : (
                                <VillaArt variant={villa.art} />
                              )}
                            </Link>
                            <div className="vault-item-info">
                              <div className="vault-item-top">
                                <span className="vault-item-col">{villa.collectionLabel}</span>
                                <button
                                  type="button"
                                  className="vault-remove"
                                  aria-label={`Remove ${villa.name} from shortlist`}
                                  onClick={() => toggleSave(villa.slug)}
                                >
                                  <i className="fa-solid fa-trash-can" aria-hidden="true" />
                                </button>
                              </div>
                              <h3>
                                <Link to={`/residences/${villa.slug}`} onClick={closeVault}>
                                  {villa.name}
                                </Link>
                              </h3>
                              <p className="vault-item-loc">{villa.location} · <strong>{villa.price}</strong></p>
                              <p className="vault-item-specs">
                                {villa.beds} beds · {villa.baths} baths · {villa.sqft.toLocaleString()} sq. ft.
                              </p>
                              <div className="vault-item-cta">
                                <Link
                                  className="pill-link"
                                  to={`/residences/${villa.slug}`}
                                  onClick={closeVault}
                                >
                                  Dossier
                                </Link>
                                <Link
                                  className="pill-link gold"
                                  to={`/contact?residence=${encodeURIComponent(villa.name)}&service=Private%20viewing`}
                                  onClick={closeVault}
                                >
                                  Book viewing <i className="fa-solid fa-arrow-right" />
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === "compare" && (
                <div className="vault-compare">
                  {availableToAdd.length > 0 && compareItems.length < 3 && (
                    <div className="compare-adder">
                      <label>
                        <span>Add residence to comparison ({compareItems.length}/3):</span>
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) toggleSave(e.target.value);
                          }}
                        >
                          <option value="">Select a residence to add...</option>
                          {availableToAdd.map((r) => (
                            <option key={r.slug} value={r.slug}>
                              {r.name} — {r.price} ({r.location.split(",")[0]})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {compareItems.length === 0 ? (
                    <div className="vault-empty">
                      <h3>Select at least two residences to compare.</h3>
                      <p>Use the selector above or save residences across the catalog to evaluate specifications side by side.</p>
                    </div>
                  ) : (
                    <div className="compare-table-wrap">
                      <table className="compare-table">
                        <thead>
                          <tr>
                            <th>Specification</th>
                            {compareItems.map((v) => (
                              <th key={v.slug}>
                                <div className="compare-col-head">
                                  <Link to={`/residences/${v.slug}`} onClick={closeVault}>
                                    {v.name}
                                  </Link>
                                  <button
                                    type="button"
                                    aria-label={`Remove ${v.name}`}
                                    onClick={() => toggleSave(v.slug)}
                                  >
                                    <i className="fa-solid fa-xmark" />
                                  </button>
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Guide Price</td>
                            {compareItems.map((v) => <td key={v.slug} className="is-gold">{v.price}</td>)}
                          </tr>
                          <tr>
                            <td>Collection</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.collectionLabel}</td>)}
                          </tr>
                          <tr>
                            <td>Location</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.location}</td>)}
                          </tr>
                          <tr>
                            <td>Availability</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.status}</td>)}
                          </tr>
                          <tr>
                            <td>Bedrooms / Baths</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.beds} beds · {v.baths} baths</td>)}
                          </tr>
                          <tr>
                            <td>Interior Area</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.sqft.toLocaleString()} sq. ft.</td>)}
                          </tr>
                          <tr>
                            <td>Estate Lot</td>
                            {compareItems.map((v) => <td key={v.slug}>{v.lotAcres}</td>)}
                          </tr>
                          <tr>
                            <td>Orientation</td>
                            {compareItems.map((v) => (
                              <td key={v.slug}>{v.highlights?.[0]?.value || v.region}</td>
                            ))}
                          </tr>
                          <tr>
                            <td>Primary Materials</td>
                            {compareItems.map((v) => (
                              <td key={v.slug}>{v.highlights?.[2]?.value || "Natural Stone & Timber"}</td>
                            ))}
                          </tr>
                          <tr>
                            <td>Signature Feature</td>
                            {compareItems.map((v) => (
                              <td key={v.slug}>{v.amenities?.[0] || v.tag}</td>
                            ))}
                          </tr>
                          <tr>
                            <td>Private Viewing</td>
                            {compareItems.map((v) => (
                              <td key={v.slug}>
                                <Link
                                  className="pill-link gold"
                                  to={`/contact?residence=${encodeURIComponent(v.name)}&service=Private%20viewing`}
                                  onClick={closeVault}
                                >
                                  Enquire <i className="fa-solid fa-arrow-right" />
                                </Link>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "track" && (
                <div className="vault-tracker">
                  <p className="tracker-intro">
                    Enter your private booking reference code (received upon enquiry submission) to check real-time advisory status.
                  </p>

                  <form
                    className="tracker-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      runLookup(refInput);
                    }}
                  >
                    <label className="sr-only" htmlFor="vault-ref-input">
                      Booking reference code
                    </label>
                    <input
                      id="vault-ref-input"
                      type="text"
                      value={refInput}
                      onChange={(e) => {
                        setRefInput(e.target.value.toUpperCase());
                        if (trackError) setTrackError("");
                      }}
                      placeholder="e.g. AUR-2026-8F3A1C"
                      autoComplete="off"
                    />
                    <button type="submit" className="btn-gold" disabled={tracking}>
                      {tracking ? "Checking..." : "Track Status"}
                    </button>
                  </form>

                  {recentRefs.length > 0 && (
                    <div className="tracker-recent">
                      <span>Your recent references:</span>
                      <div className="vault-chip-row">
                        {recentRefs.map((code) => (
                          <button
                            key={code}
                            type="button"
                            className="vault-chip"
                            onClick={() => {
                              setRefInput(code);
                              runLookup(code);
                            }}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {trackError && (
                    <p className="form-error-banner" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> {trackError}
                    </p>
                  )}

                  {trackData && (
                    <div className="tracker-card" role="status" aria-live="polite">
                      <div className="tracker-card-head">
                        <div>
                          <span className="eyebrow gold">{trackData.referenceCode}</span>
                          <h3>{trackData.interest}</h3>
                        </div>
                        <span className={`status-pill is-${trackData.status}`}>
                          {trackData.status}
                        </span>
                      </div>

                      <div className="tracker-meta-grid">
                        <div>
                          <span>Client</span>
                          <strong>{trackData.clientFirstName}</strong>
                        </div>
                        <div>
                          <span>Service</span>
                          <strong>{trackData.serviceType}</strong>
                        </div>
                        <div>
                          <span>Submitted</span>
                          <strong>{new Date(trackData.createdAt).toLocaleDateString()}</strong>
                        </div>
                        {trackData.preferredDate && (
                          <div>
                            <span>Preferred Date</span>
                            <strong>{trackData.preferredDate}</strong>
                          </div>
                        )}
                      </div>

                      {trackData.status === "archived" ? (
                        <p className="tracker-archived-note">
                          This enquiry dossier has been completed and archived. Please submit a new request if you wish to reopen discussions.
                        </p>
                      ) : (
                        <ol className="tracker-steps" aria-label="Booking progress">
                          {STATUS_STEPS.map((st, idx) => {
                            const rank = statusRank(trackData.status);
                            const done = idx <= rank;
                            const current = idx === rank;
                            return (
                              <li
                                key={st.key}
                                className={`${done ? "is-done" : ""} ${current ? "is-current" : ""}`}
                              >
                                <span className="tracker-step-dot" aria-hidden="true">
                                  {done ? <i className="fa-solid fa-check" /> : idx + 1}
                                </span>
                                <div>
                                  <strong>{st.label}</strong>
                                  <p>{st.desc}</p>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
