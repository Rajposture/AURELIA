import { FALLBACK_RESIDENCES } from "../data/residences.js";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const url = (path) => `${API_BASE}${path}`;

async function request(path, options = {}) {
  const { headers: optHeaders, ...restOptions } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url(path), {
      ...restOptions,
      headers: { "Content-Type": "application/json", ...(optHeaders || {}) },
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.fieldErrors = data.fieldErrors || {};
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/* Client-side JavaScript form validation (Task 2 + production UX) */
export function validateEnquiryForm({ name = "", email = "", message = "", requireMessage = false }) {
  const errors = {};
  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanMessage = message.trim();

  if (!cleanName) {
    errors.name = "Please enter your full name.";
  } else if (cleanName.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }

  if (!cleanEmail) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_RE.test(cleanEmail)) {
    errors.email = "Please enter a valid email address (e.g. name@example.com).";
  }

  if (requireMessage && cleanMessage.length < 10) {
    errors.message = "Please share a short note about your enquiry (at least 10 characters).";
  } else if (cleanMessage.length > 2000) {
    errors.message = "Message cannot exceed 2,000 characters.";
  }

  return errors;
}

export function validateEmail(email = "") {
  const clean = email.trim();
  if (!clean) return "Please enter your email address.";
  if (!EMAIL_RE.test(clean)) return "Please enter a valid email address.";
  return "";
}

function filterLocal({ collection = "All", search = "", featured = false, sort = "featured" } = {}) {
  let list = [...FALLBACK_RESIDENCES];
  if (collection && collection !== "All") {
    list = list.filter((r) => r.collectionName.toLowerCase() === collection.toLowerCase());
  }
  if (featured) list = list.filter((r) => r.featured);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.tagline.toLowerCase().includes(q)
    );
  }
  if (sort === "price-asc") list.sort((a, b) => a.priceNumeric - b.priceNumeric);
  else if (sort === "price-desc") list.sort((a, b) => b.priceNumeric - a.priceNumeric);
  else if (sort === "sqft-desc") list.sort((a, b) => b.sqft - a.sqft);
  else if (sort === "newest") list.sort((a, b) => b.yearBuilt - a.yearBuilt);
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || a.number.localeCompare(b.number));
  return list;
}

export async function fetchResidences(params = {}) {
  const qs = new URLSearchParams();
  if (params.collection && params.collection !== "All") qs.set("collection", params.collection);
  if (params.search) qs.set("search", params.search);
  if (params.featured) qs.set("featured", "true");
  if (params.sort) qs.set("sort", params.sort);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  try {
    const res = await request(`/api/residences${suffix}`);
    return { items: res.data || [], source: res.source || "api" };
  } catch {
    return { items: filterLocal(params), source: "local-catalog" };
  }
}

export async function fetchResidenceBySlug(slug) {
  try {
    const res = await request(`/api/residences/${encodeURIComponent(slug)}`);
    return { item: res.data || null, source: res.source || "api" };
  } catch (err) {
    if (err.status === 404) return { item: null, source: "api" };
    const local = FALLBACK_RESIDENCES.find((r) => r.slug === slug) || null;
    return { item: local, source: "local-catalog" };
  }
}

export async function submitEnquiry(payload) {
  try {
    return await request("/api/enquiries", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  } catch (err) {
    if (err.status && err.status < 500) throw err;
    throw new Error(
      "Could not reach the Aurelia API server. Make sure the backend is running or VITE_API_URL is configured."
    );
  }
}

export async function subscribeNewsletter(email, source = "footer") {
  try {
    return await request("/api/subscribers", {
      method: "POST",
      body: JSON.stringify({ email, source })
    });
  } catch (err) {
    if (err.status && err.status < 500) throw err;
    throw new Error("Could not reach the subscription server right now. Please try again shortly.");
  }
}

export async function trackEnquiry(referenceCode) {
  const clean = String(referenceCode || "").trim().toUpperCase();
  if (!clean) throw new Error("Please enter your booking reference code.");
  return request(`/api/enquiries/track/${encodeURIComponent(clean)}`);
}

export async function fetchAdminHealth() {
  return request("/api/health");
}

export async function fetchAdminEnquiries(apiKey) {
  return request("/api/enquiries", {
    headers: { "x-api-key": apiKey }
  });
}

export async function updateEnquiryStatus(referenceCode, status, apiKey) {
  return request(`/api/enquiries/${encodeURIComponent(referenceCode)}/status`, {
    method: "PATCH",
    headers: { "x-api-key": apiKey },
    body: JSON.stringify({ status })
  });
}

export async function deleteAdminEnquiry(referenceCode, apiKey) {
  return request(`/api/enquiries/${encodeURIComponent(referenceCode)}`, {
    method: "DELETE",
    headers: { "x-api-key": apiKey }
  });
}

export async function fetchAdminSubscribers(apiKey) {
  return request("/api/subscribers", {
    headers: { "x-api-key": apiKey }
  });
}
