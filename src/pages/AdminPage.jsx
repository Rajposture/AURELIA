import React, { useCallback, useEffect, useMemo, useState } from "react";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import { Reveal } from "../motion.jsx";
import {
  deleteAdminEnquiry,
  fetchAdminEnquiries,
  fetchAdminHealth,
  fetchAdminSubscribers,
  updateEnquiryStatus
} from "../lib/api.js";

const SESSION_KEY = "aurelia_admin_key";
const STATUS_FILTERS = ["all", "new", "contacted", "scheduled", "archived"];
const STATUS_OPTIONS = ["new", "contacted", "scheduled", "archived"];

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

export default function AdminPage() {
  const [apiKey, setApiKey] = useState(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) || "";
    } catch {
      return "";
    }
  });
  const [keyInput, setKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);

  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [actionBanner, setActionBanner] = useState("");

  const [enquiries, setEnquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [health, setHealth] = useState(null);
  const [storageMode, setStorageMode] = useState("mongodb");

  const [tab, setTab] = useState("enquiries"); // enquiries | subscribers
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyRef, setBusyRef] = useState("");
  const [confirmDeleteRef, setConfirmDeleteRef] = useState("");

  useEffect(() => {
    document.title = "Advisor Command Center — Aurelia Estates";
  }, []);

  const loadDashboard = useCallback(async (keyToUse) => {
    const cleanKey = String(keyToUse || "").trim();
    if (!cleanKey) return;
    setLoading(true);
    setAuthError("");
    try {
      const [enqRes, subRes, healthRes] = await Promise.all([
        fetchAdminEnquiries(cleanKey),
        fetchAdminSubscribers(cleanKey),
        fetchAdminHealth().catch(() => null)
      ]);
      setEnquiries(enqRes.data || []);
      setSubscribers(subRes.data || []);
      setStorageMode(enqRes.storage || "mongodb");
      setHealth(healthRes);
      setApiKey(cleanKey);
      setAuthed(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, cleanKey);
      } catch {
        /* ignore */
      }
    } catch (err) {
      setAuthed(false);
      setAuthError(
        err.status === 401
          ? "Invalid ADMIN_API_KEY. Please enter the production key configured on your server."
          : err.message || "Unable to connect to the Aurelia API server."
      );
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        /* ignore */
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (apiKey && !authed) {
      loadDashboard(apiKey);
    }
  }, [apiKey, authed, loadDashboard]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setAuthError("Please enter your Advisor API Key.");
      return;
    }
    loadDashboard(keyInput.trim());
  };

  const handleLogout = () => {
    setAuthed(false);
    setApiKey("");
    setKeyInput("");
    setEnquiries([]);
    setSubscribers([]);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  };

  const handleStatusChange = async (referenceCode, nextStatus) => {
    setBusyRef(referenceCode);
    setActionBanner("");
    try {
      const res = await updateEnquiryStatus(referenceCode, nextStatus, apiKey);
      setEnquiries((prev) =>
        prev.map((item) =>
          item.referenceCode === referenceCode ? { ...item, ...(res.data || {}), status: nextStatus } : item
        )
      );
      setActionBanner(`Updated ${referenceCode} to "${nextStatus}". Clients tracking this reference see the update immediately.`);
    } catch (err) {
      setActionBanner(err.message || "Failed to update status.");
    } finally {
      setBusyRef("");
    }
  };

  const handleDelete = async (referenceCode) => {
    setBusyRef(referenceCode);
    setActionBanner("");
    try {
      await deleteAdminEnquiry(referenceCode, apiKey);
      setEnquiries((prev) => prev.filter((item) => item.referenceCode !== referenceCode));
      setConfirmDeleteRef("");
      setActionBanner(`Removed enquiry ${referenceCode}.`);
    } catch (err) {
      setActionBanner(err.message || "Failed to delete enquiry.");
    } finally {
      setBusyRef("");
    }
  };

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      const st = e.status || "new";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return [e.referenceCode, e.name, e.email, e.phone, e.interest, e.serviceType, e.message]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [enquiries, statusFilter, search]);

  const filteredSubscribers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (s) =>
        String(s.email || "").toLowerCase().includes(q) ||
        String(s.source || "").toLowerCase().includes(q)
    );
  }, [subscribers, search]);

  const counts = useMemo(() => {
    const c = { total: enquiries.length, new: 0, contacted: 0, scheduled: 0, archived: 0 };
    enquiries.forEach((e) => {
      const st = e.status || "new";
      if (c[st] !== undefined) c[st] += 1;
    });
    return c;
  }, [enquiries]);

  return (
    <>
      <PageBackdrop frame={209} scrim={0.62} />
      <main className="page-content subpage">
        <section className="page-hero admin-hero">
          <Reveal as="span" className="eyebrow gold" y={14}>
            <ShinyText text="Aurelia Advisory Operations" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
          </Reveal>
          <BlurText
            as="h1"
            className="page-title"
            text="Advisor"
            accent="Command Center."
            trigger="load"
            delay={55}
            direction="bottom"
            blur={10}
            distance={24}
          />
          <Reveal as="p" className="page-lede" delay={0.1} y={16}>
            Manage private viewing enquiries, update real-time client tracking statuses, and oversee private-release subscribers.
          </Reveal>
        </section>

        {!authed ? (
          <section className="sec admin-auth-sec">
            <form className="glass-panel admin-login-card" onSubmit={handleLogin} noValidate>
              <span className="eyebrow gold">Protected Access</span>
              <h2>Authenticate with Advisor Key</h2>
              <p>
                Enter the <code>ADMIN_API_KEY</code> configured in your backend environment to unlock live MongoDB enquiries and subscriber records.
              </p>

              <label className="admin-key-field">
                <span>Admin API Key</span>
                <div className="admin-key-input-wrap">
                  <input
                    type={showKey ? "text" : "password"}
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      if (authError) setAuthError("");
                    }}
                    placeholder="Paste your ADMIN_API_KEY..."
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="admin-eye-btn"
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    onClick={() => setShowKey((s) => !s)}
                  >
                    <i className={`fa-regular ${showKey ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true" />
                  </button>
                </div>
              </label>

              {authError && (
                <p className="form-error-banner" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> {authError}
                </p>
              )}

              <button type="submit" className="btn-gold" disabled={loading}>
                {loading ? (
                  <>Verifying credentials <i className="fa-solid fa-spinner fa-spin" /></>
                ) : (
                  <>Unlock Command Center <i className="fa-solid fa-lock-open" /></>
                )}
              </button>
            </form>
          </section>
        ) : (
          <section className="sec admin-sec">
            <div className="admin-kpi-grid">
              <div className="admin-kpi">
                <span>Total Enquiries</span>
                <strong>{counts.total}</strong>
              </div>
              <div className="admin-kpi">
                <span>New / Unassigned</span>
                <strong className="is-gold">{counts.new}</strong>
              </div>
              <div className="admin-kpi">
                <span>Viewings Scheduled</span>
                <strong>{counts.scheduled}</strong>
              </div>
              <div className="admin-kpi">
                <span>Release Subscribers</span>
                <strong>{subscribers.length}</strong>
              </div>
              <div className="admin-kpi">
                <span>Database Engine</span>
                <strong className="admin-db-pill">
                  <i className="fa-solid fa-circle" aria-hidden="true" />{" "}
                  {health?.database?.connected || storageMode === "mongodb" ? "MongoDB Live" : "Memory Dev"}
                </strong>
              </div>
            </div>

            <div className="admin-bar">
              <div className="filter-pills" role="tablist" aria-label="Admin views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "enquiries"}
                  className={tab === "enquiries" ? "is-active" : ""}
                  onClick={() => setTab("enquiries")}
                >
                  Private Enquiries ({enquiries.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "subscribers"}
                  className={tab === "subscribers" ? "is-active" : ""}
                  onClick={() => setTab("subscribers")}
                >
                  Subscribers ({subscribers.length})
                </button>
              </div>

              <div className="admin-bar-actions">
                <button
                  type="button"
                  className="btn-ghost admin-sm-btn"
                  disabled={loading}
                  onClick={() => loadDashboard(apiKey)}
                >
                  <i className={`fa-solid fa-rotate ${loading ? "fa-spin" : ""}`} aria-hidden="true" /> Refresh
                </button>
                {tab === "enquiries" ? (
                  <button
                    type="button"
                    className="btn-ghost admin-sm-btn"
                    disabled={enquiries.length === 0}
                    onClick={() =>
                      downloadCsv(
                        `aurelia-enquiries-${new Date().toISOString().slice(0, 10)}.csv`,
                        ["Reference", "Status", "Name", "Email", "Phone", "Residence", "Service", "PreferredDate", "CreatedAt", "Message"],
                        enquiries.map((e) => [
                          e.referenceCode,
                          e.status || "new",
                          e.name,
                          e.email,
                          e.phone,
                          e.interest,
                          e.serviceType,
                          e.preferredDate,
                          e.createdAt,
                          e.message
                        ])
                      )
                    }
                  >
                    <i className="fa-solid fa-download" aria-hidden="true" /> Export CSV
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-ghost admin-sm-btn"
                    disabled={subscribers.length === 0}
                    onClick={() =>
                      downloadCsv(
                        `aurelia-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
                        ["Email", "Source", "SubscribedAt"],
                        subscribers.map((s) => [s.email, s.source, s.createdAt])
                      )
                    }
                  >
                    <i className="fa-solid fa-download" aria-hidden="true" /> Export CSV
                  </button>
                )}
                <button type="button" className="btn-ghost admin-sm-btn" onClick={handleLogout}>
                  <i className="fa-solid fa-lock" aria-hidden="true" /> Lock
                </button>
              </div>
            </div>

            {actionBanner && (
              <p className="admin-notice" role="status">
                <i className="fa-solid fa-circle-check" aria-hidden="true" /> {actionBanner}
              </p>
            )}

            <div className="admin-filters-row">
              {tab === "enquiries" && (
                <div className="filter-pills" role="tablist" aria-label="Filter by enquiry status">
                  {STATUS_FILTERS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === st}
                      className={statusFilter === st ? "is-active" : ""}
                      onClick={() => setStatusFilter(st)}
                    >
                      {st === "all" ? `All (${counts.total})` : `${st} (${counts[st] ?? 0})`}
                    </button>
                  ))}
                </div>
              )}

              <label className="search-field admin-search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <span className="sr-only">Search records</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    tab === "enquiries"
                      ? "Search reference, client, email, or residence..."
                      : "Search subscriber email..."
                  }
                />
              </label>
            </div>

            {tab === "enquiries" ? (
              filteredEnquiries.length === 0 ? (
                <div className="empty-state">
                  <h3>No enquiries match this view.</h3>
                  <p>New private viewing requests submitted anywhere on Aurelia appear here automatically.</p>
                </div>
              ) : (
                <div className="admin-enquiries-list">
                  {filteredEnquiries.map((item) => {
                    const currentStatus = item.status || "new";
                    const isBusy = busyRef === item.referenceCode;
                    return (
                      <article key={item.referenceCode} className="glass-panel admin-enquiry-card">
                        <div className="admin-enq-top">
                          <div className="admin-enq-id">
                            <span className="admin-ref-code">{item.referenceCode}</span>
                            <span className={`status-pill is-${currentStatus}`}>{currentStatus}</span>
                            <span className="admin-date">
                              {item.createdAt ? new Date(item.createdAt).toLocaleString() : "Just now"}
                            </span>
                          </div>

                          <div className="admin-enq-controls">
                            <label className="admin-status-select">
                              <span className="sr-only">Update status for {item.referenceCode}</span>
                              <select
                                value={currentStatus}
                                disabled={isBusy}
                                onChange={(e) => handleStatusChange(item.referenceCode, e.target.value)}
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    Status: {opt.charAt(0).toUpperCase() + opt.slice(1)}
                                  </option>
                                ))}
                              </select>
                            </label>

                            {confirmDeleteRef === item.referenceCode ? (
                              <div className="admin-confirm-del">
                                <button
                                  type="button"
                                  className="admin-del-confirm"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(item.referenceCode)}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="admin-del-cancel"
                                  onClick={() => setConfirmDeleteRef("")}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="admin-del-btn"
                                aria-label={`Delete enquiry ${item.referenceCode}`}
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteRef(item.referenceCode)}
                              >
                                <i className="fa-solid fa-trash-can" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="admin-enq-grid">
                          <div>
                            <span>Client</span>
                            <strong>{item.name}</strong>
                          </div>
                          <div>
                            <span>Email</span>
                            <strong>
                              <a href={`mailto:${item.email}`}>{item.email}</a>
                            </strong>
                          </div>
                          <div>
                            <span>Residence / Interest</span>
                            <strong className="is-gold">{item.interest || "General enquiry"}</strong>
                          </div>
                          <div>
                            <span>Service</span>
                            <strong>{item.serviceType || "Private viewing"}</strong>
                          </div>
                          {item.phone && (
                            <div>
                              <span>Telephone</span>
                              <strong>
                                <a href={`tel:${item.phone}`}>{item.phone}</a>
                              </strong>
                            </div>
                          )}
                          {item.preferredDate && (
                            <div>
                              <span>Preferred Date</span>
                              <strong>{item.preferredDate}</strong>
                            </div>
                          )}
                        </div>

                        {item.message && (
                          <p className="admin-enq-msg">“{item.message}”</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )
            ) : filteredSubscribers.length === 0 ? (
              <div className="empty-state">
                <h3>No subscribers found.</h3>
                <p>Newsletter sign-ups from the footer appear here in real time.</p>
              </div>
            ) : (
              <div className="glass-panel admin-sub-panel">
                <div className="admin-sub-list">
                  {filteredSubscribers.map((sub) => (
                    <div key={sub.email} className="admin-sub-row">
                      <div className="admin-sub-email">
                        <i className="fa-regular fa-envelope" aria-hidden="true" />
                        <a href={`mailto:${sub.email}`}>{sub.email}</a>
                      </div>
                      <div className="admin-sub-meta">
                        <span className="admin-sub-source">{sub.source || "footer"}</span>
                        <span>
                          {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : "Subscribed"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}
