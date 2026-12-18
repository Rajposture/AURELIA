import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FALLBACK_RESIDENCES } from "../data/residences.js";

const VAULT_KEY = "aurelia_vault_v1";
const REFS_KEY = "aurelia_refs_v1";
const MAX_VAULT = 6;

const VaultContext = createContext(null);

function readJsonList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function VaultProvider({ children }) {
  const [savedSlugs, setSavedSlugs] = useState(() => readJsonList(VAULT_KEY));
  const [recentRefs, setRecentRefs] = useState(() => readJsonList(REFS_KEY));
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("shortlist"); // shortlist | compare | track
  const [trackPrefill, setTrackPrefill] = useState(() => readJsonList(REFS_KEY)[0] || "");

  useEffect(() => {
    try {
      window.localStorage.setItem(VAULT_KEY, JSON.stringify(savedSlugs));
    } catch {
      /* ignore quota errors */
    }
  }, [savedSlugs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFS_KEY, JSON.stringify(recentRefs));
    } catch {
      /* ignore quota errors */
    }
  }, [recentRefs]);

  const isSaved = useCallback((slug) => savedSlugs.includes(slug), [savedSlugs]);

  const toggleSave = useCallback((slug) => {
    if (!slug) return;
    setSavedSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      const next = [...prev, slug];
      return next.length > MAX_VAULT ? next.slice(next.length - MAX_VAULT) : next;
    });
  }, []);

  const clearVault = useCallback(() => setSavedSlugs([]), []);

  const recordReference = useCallback((code) => {
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) return;
    setRecentRefs((prev) => [clean, ...prev.filter((r) => r !== clean)].slice(0, 5));
    setTrackPrefill(clean);
  }, []);

  const openVault = useCallback((tab = "shortlist", prefillCode = "") => {
    setActiveTab(tab);
    if (prefillCode) setTrackPrefill(String(prefillCode).trim().toUpperCase());
    setIsOpen(true);
  }, []);

  const closeVault = useCallback(() => setIsOpen(false), []);

  const savedResidences = useMemo(
    () =>
      savedSlugs
        .map((slug) => FALLBACK_RESIDENCES.find((r) => r.slug === slug))
        .filter(Boolean),
    [savedSlugs]
  );

  const value = useMemo(
    () => ({
      savedSlugs,
      savedResidences,
      isSaved,
      toggleSave,
      clearVault,
      isOpen,
      activeTab,
      setActiveTab,
      openVault,
      closeVault,
      recentRefs,
      recordReference,
      trackPrefill
    }),
    [
      savedSlugs,
      savedResidences,
      isSaved,
      toggleSave,
      clearVault,
      isOpen,
      activeTab,
      openVault,
      closeVault,
      recentRefs,
      recordReference,
      trackPrefill
    ]
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) {
    throw new Error("useVault must be used within a VaultProvider");
  }
  return ctx;
}
