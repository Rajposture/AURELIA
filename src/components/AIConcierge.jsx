import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FALLBACK_RESIDENCES, OFFICES } from "../data/residences.js";
import { useVault } from "../context/VaultContext.jsx";
import { frameUrl } from "../stage.js";
import { useFrames, VillaArt } from "../art.jsx";
import { EASE } from "../motion.jsx";

const QUICK_PROMPTS = [
  "Villas under $15M",
  "5-bedroom Signature estates",
  "Private diving & boat access",
  "Off-market releases",
  "Track my viewing"
];

function parseConciergeQuery(rawText, catalog) {
  const q = String(rawText || "").trim();
  const low = q.toLowerCase();

  // Check for booking reference code
  const refMatch = q.toUpperCase().match(/AUR-\d{4}-[A-Z0-9]{4,12}/);
  if (refMatch || /\b(track|reference|booking status|my enquiry|my viewing)\b/i.test(low)) {
    return {
      text: refMatch
        ? `I detected booking reference ${refMatch[0]}. Open the Live Viewing Tracker below to inspect its real-time advisory status.`
        : "You can check the live status of any private viewing request using your AUR-YYYY-XXXXXX reference code in the Client Vault.",
      matches: [],
      action: { type: "track", code: refMatch ? refMatch[0] : "", label: "Open Live Viewing Tracker" }
    };
  }

  // Check for offices / contact info
  if (/\b(office|offices|phone|address|where are you|call)\b/i.test(low) && !/\b(villa|house|bed|under|million)\b/i.test(low)) {
    const summary = OFFICES.map((o) => `${o.city} (${o.phone})`).join(" · ");
    return {
      text: `Aurelia maintains private advisory desks in ${summary}. Would you like to arrange an appointment or private viewing?`,
      matches: [],
      action: { type: "route", to: "/contact", label: "Visit Contact & Offices" }
    };
  }

  // Check for 3D tour intent
  if (/\b(3d|spin|orbit|virtual tour|lighting|sunset mode|night mode)\b/i.test(low)) {
    return {
      text: "Our interactive 3D WebGL Villa Inspection stage includes 360° orbit and real-time Day, Sunset, and Night architectural lighting.",
      matches: catalog.slice(0, 2),
      action: { type: "route", to: "/#villa-3d", label: "Launch 3D Villa Tour" }
    };
  }

  // Parse budget ceilings/floors (e.g. "under $15M", "below 13 million", "over 18m")
  let maxPrice = Infinity;
  let minPrice = 0;

  const underMatch = low.match(/(?:under|below|less than|max|up to|budget)\s*\$?\s*(\d+(?:\.\d+)?)\s*(m|million)?/);
  if (underMatch) {
    const num = parseFloat(underMatch[1]);
    maxPrice = num < 1000 ? num * 1_000_000 : num;
  }

  const overMatch = low.match(/(?:over|above|more than|min|from)\s*\$?\s*(\d+(?:\.\d+)?)\s*(m|million)?/);
  if (overMatch) {
    const num = parseFloat(overMatch[1]);
    minPrice = num < 1000 ? num * 1_000_000 : num;
  }

  // Parse bedroom requirement (e.g. "5 bedroom", "4+ beds")
  let minBeds = 0;
  let exactBeds = 0;
  const bedMatch = low.match(/(\d)\s*(\+)?\s*(?:bed|beds|bedroom|bedrooms|br\b)/);
  if (bedMatch) {
    const b = parseInt(bedMatch[1], 10);
    if (bedMatch[2] || low.includes("at least")) minBeds = b;
    else exactBeds = b;
  }

  const offMarketWanted = /\b(off-market|off market|private release|unlisted|discreet|limited)\b/.test(low);

  const keywords = low
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !["the", "and", "for", "with", "under", "below", "over", "beds", "bedroom", "bedrooms", "villa", "villas", "estate", "estates", "show", "find", "million"].includes(w));

  const scored = catalog.map((r) => {
    let score = 0;
    const hay = [
      r.name,
      r.collectionName,
      r.collectionLabel,
      r.location,
      r.region,
      r.tagline,
      r.description,
      r.tag,
      r.status,
      ...(r.amenities || [])
    ]
      .join(" ")
      .toLowerCase();

    if (r.priceNumeric <= maxPrice && r.priceNumeric >= minPrice) {
      if (maxPrice < Infinity || minPrice > 0) score += 5;
    } else {
      score -= 10;
    }

    if (exactBeds > 0) {
      if (r.beds === exactBeds) score += 5;
      else if (r.beds >= exactBeds) score += 2;
      else score -= 6;
    } else if (minBeds > 0) {
      if (r.beds >= minBeds) score += 4;
      else score -= 6;
    }

    if (offMarketWanted) {
      if (r.status.toLowerCase().includes("private") || r.tag.toLowerCase().includes("off-market") || r.tag.toLowerCase().includes("limited")) {
        score += 6;
      }
    }

    // Synonym boosts
    if (/\b(dive|diving|reef|boat|yacht|dock|jetty|mooring|tender)\b/.test(low)) {
      if (/\b(reef|boat|jetty|dive|tender|mooring|beach stair)\b/.test(hay)) score += 5;
    }
    if (/\b(wellness|spa|hammam|plunge|fitness)\b/.test(low)) {
      if (/\b(spa|hammam|plunge|fitness)\b/.test(hay)) score += 5;
    }
    if (/\b(wine|cinema|cellar)\b/.test(low)) {
      if (/\b(wine|cinema|cellar)\b/.test(hay)) score += 5;
    }

    keywords.forEach((kw) => {
      if (hay.includes(kw)) score += 3;
    });

    if (/\b(affordable|entry|lowest|cheapest)\b/.test(low)) {
      score += Math.max(0, (25_000_000 - r.priceNumeric) / 3_000_000);
    }
    if (/\b(flagship|largest|biggest|most expensive|trophy)\b/.test(low)) {
      score += r.priceNumeric / 4_000_000;
    }

    return { villa: r, score };
  });

  const filtered = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.villa.priceNumeric - b.villa.priceNumeric)
    .map((x) => x.villa);

  if (filtered.length > 0) {
    const top = filtered.slice(0, 3);
    const names = top.map((v) => v.name).join(", ");
    return {
      text: `I curated ${top.length} residence${top.length === 1 ? "" : "s"} tailored to your criteria (${names}). You can inspect each dossier, save to your Client Vault, or book a discreet viewing:`,
      matches: top,
      action: null
    };
  }

  // Graceful fallback recommending closest matches
  const fallback = [...catalog]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 2);
  return {
    text: "No single public listing matched every constraint strictly, so I selected two flagship coastal residences below. Our Private Advisory desk also represents unlisted off-market estates tailored to bespoke briefs.",
    matches: fallback,
    action: { type: "route", to: "/contact?service=Property%20advisory", label: "Request Off-Market Brief" }
  };
}

export default function AIConcierge() {
  const reduce = useReducedMotion();
  const hasFrames = useFrames();
  const navigate = useNavigate();
  const { isSaved, toggleSave, openVault } = useVault();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "advisor",
      text: "Welcome to Aurelia Private Concierge. Tell me your preferred coastline, budget, bedroom count, or lifestyle amenities — or paste a booking reference to track your viewing.",
      matches: [],
      action: null
    }
  ]);

  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuery = (queryText) => {
    const clean = String(queryText || "").trim();
    if (!clean) return;
    const reply = parseConciergeQuery(clean, FALLBACK_RESIDENCES);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "client", text: clean },
      { id: `a-${Date.now() + 1}`, role: "advisor", ...reply }
    ]);
    setInput("");
  };

  return (
    <>
      <button
        type="button"
        className="concierge-orb"
        aria-label="Open AI Private Concierge (Ctrl+K)"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="concierge-orb-dot" aria-hidden="true">
          <i className="fa-solid fa-gem" />
        </span>
        <span className="concierge-orb-label">Concierge</span>
        <kbd className="concierge-orb-kbd">⌘K</kbd>
      </button>

      <AnimatePresence>
        {open && (
          <div className="concierge-overlay" role="dialog" aria-modal="true" aria-label="Aurelia AI Private Concierge">
            <motion.div
              className="concierge-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.22 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="concierge-modal"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.16 } }}
              transition={{ duration: 0.26, ease: EASE }}
            >
              <div className="concierge-head">
                <div className="concierge-title-wrap">
                  <span className="concierge-avatar" aria-hidden="true">
                    <i className="fa-solid fa-wand-magic-sparkles" />
                  </span>
                  <div>
                    <span className="eyebrow gold">Aurelia Intelligence</span>
                    <h2>AI Private Concierge</h2>
                  </div>
                </div>
                <button
                  type="button"
                  className="vault-close"
                  aria-label="Close AI Private Concierge"
                  onClick={() => setOpen(false)}
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                </button>
              </div>

              <div className="concierge-chips" aria-label="Suggested prompts">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="vault-chip"
                    onClick={() => sendQuery(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div ref={listRef} className="concierge-messages" aria-live="polite">
                {messages.map((m) => (
                  <div key={m.id} className={`concierge-msg is-${m.role}`}>
                    <div className="concierge-bubble">
                      <p>{m.text}</p>

                      {m.action && (
                        <div className="concierge-action-row">
                          <button
                            type="button"
                            className="btn-gold concierge-action-btn"
                            onClick={() => {
                              setOpen(false);
                              if (m.action.type === "track") {
                                openVault("track", m.action.code);
                              } else if (m.action.to) {
                                navigate(m.action.to);
                              }
                            }}
                          >
                            {m.action.label} <i className="fa-solid fa-arrow-right" />
                          </button>
                        </div>
                      )}

                      {m.matches && m.matches.length > 0 && (
                        <div className="concierge-cards">
                          {m.matches.map((v) => {
                            const saved = isSaved(v.slug);
                            return (
                              <div key={v.slug} className="concierge-villa-card">
                                <Link
                                  to={`/residences/${v.slug}`}
                                  className="concierge-villa-thumb"
                                  onClick={() => setOpen(false)}
                                >
                                  {hasFrames ? (
                                    <img src={frameUrl(v.frame - 1)} alt={v.name} loading="lazy" />
                                  ) : (
                                    <VillaArt variant={v.art} />
                                  )}
                                </Link>
                                <div className="concierge-villa-body">
                                  <div className="concierge-villa-top">
                                    <span>{v.collectionLabel}</span>
                                    <strong>{v.price}</strong>
                                  </div>
                                  <h3>
                                    <Link to={`/residences/${v.slug}`} onClick={() => setOpen(false)}>
                                      {v.name}
                                    </Link>
                                  </h3>
                                  <p>{v.location} · {v.beds} beds · {v.sqft.toLocaleString()} sq. ft.</p>
                                  <div className="concierge-villa-links">
                                    <Link
                                      className="pill-link"
                                      to={`/residences/${v.slug}`}
                                      onClick={() => setOpen(false)}
                                    >
                                      Dossier
                                    </Link>
                                    <button
                                      type="button"
                                      className={`pill-link ${saved ? "gold" : ""}`}
                                      onClick={() => toggleSave(v.slug)}
                                    >
                                      <i className={saved ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark"} />{" "}
                                      {saved ? "Saved" : "Vault"}
                                    </button>
                                    <Link
                                      className="pill-link gold"
                                      to={`/contact?residence=${encodeURIComponent(v.name)}&service=Private%20viewing`}
                                      onClick={() => setOpen(false)}
                                    >
                                      Book
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form
                className="concierge-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuery(input);
                }}
              >
                <label className="sr-only" htmlFor="concierge-query-input">
                  Ask Aurelia Private Concierge
                </label>
                <input
                  id="concierge-query-input"
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask e.g. '4 bedroom oceanfront under $15M' or paste AUR-2026-..."
                  autoComplete="off"
                />
                <button type="submit" className="btn-gold" aria-label="Send message">
                  Ask <i className="fa-solid fa-paper-plane" aria-hidden="true" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
