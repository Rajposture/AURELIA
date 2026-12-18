import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { FALLBACK_RESIDENCES } from "../data/residences.js";
import { submitEnquiry, validateEnquiryForm } from "../lib/api.js";
import { EASE } from "../motion.jsx";
import { useVault } from "../context/VaultContext.jsx";

const SERVICE_OPTIONS = [
  "Private viewing",
  "Property advisory",
  "Owner services",
  "Architectural curation",
  "General enquiry"
];

export default function EnquiryForm({
  defaultInterest = "",
  defaultService = "Private viewing",
  sourcePage = "contact",
  extended = false,
  requireMessage = false
}) {
  const { recordReference, openVault } = useVault();
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    interest: defaultInterest,
    serviceType: SERVICE_OPTIONS.includes(defaultService) ? defaultService : "Private viewing",
    preferredDate: "",
    message: ""
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    setResult(null);
    setErrors({});
    setServerError("");
    setValues((v) => ({
      ...v,
      interest: defaultInterest || "",
      serviceType: SERVICE_OPTIONS.includes(defaultService) ? defaultService : "Private viewing"
    }));
  }, [defaultInterest, defaultService, sourcePage]);

  const onChange = (field) => (e) => {
    const val = e.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    if (serverError) setServerError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const fieldErrors = validateEnquiryForm({
      name: values.name,
      email: values.email,
      message: values.message,
      requireMessage
    });

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEnquiry({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        interest: values.interest || "General enquiry",
        serviceType: values.serviceType,
        preferredDate: values.preferredDate,
        message: values.message.trim(),
        sourcePage
      });
      setResult(res);
      if (res?.referenceCode) recordReference(res.referenceCode);
      setErrors({});
      setValues({
        name: "",
        email: "",
        phone: "",
        interest: defaultInterest,
        serviceType: SERVICE_OPTIONS.includes(defaultService) ? defaultService : "Private viewing",
        preferredDate: "",
        message: ""
      });
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      }
      setServerError(err.message || "Unable to send your enquiry right now.");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="contact-form enquiry-success" role="status" aria-live="polite">
        <span className="success-icon" aria-hidden="true">
          <i className="fa-solid fa-check" />
        </span>
        <span className="eyebrow gold">Enquiry confirmed</span>
        <h3>Thank you for reaching out.</h3>
        <p>{result.message}</p>
        {result.referenceCode && (
          <div className="success-ref">
            <span>Reference</span>
            <strong>{result.referenceCode}</strong>
          </div>
        )}
        <div className="enquiry-success-actions">
          {result.referenceCode && (
            <button
              type="button"
              className="btn-gold"
              onClick={() => openVault("track", result.referenceCode)}
            >
              Track live status <i className="fa-solid fa-compass" />
            </button>
          )}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setResult(null)}
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="contact-form" name="contactForm" noValidate onSubmit={onSubmit}>
      <div className="form-row">
        <label>
          Your name *
          <input
            name="name"
            value={values.name}
            onChange={onChange("name")}
            placeholder="Full name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <span className="field-error" role="alert">{errors.name}</span>}
        </label>

        <label>
          Email address *
          <input
            type="email"
            name="email"
            value={values.email}
            onChange={onChange("email")}
            placeholder="name@example.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
        </label>
      </div>

      {extended && (
        <div className="form-row">
          <label>
            Phone (optional)
            <input
              type="tel"
              name="phone"
              value={values.phone}
              onChange={onChange("phone")}
              placeholder="+1 (310) 555-0194"
              autoComplete="tel"
            />
          </label>
          <label>
            Preferred date
            <input
              type="date"
              name="preferredDate"
              value={values.preferredDate}
              onChange={onChange("preferredDate")}
            />
          </label>
        </div>
      )}

      <div className={extended ? "form-row" : undefined}>
        <label>
          Interested in
          <select name="interest" value={values.interest} onChange={onChange("interest")}>
            <option value="">Select a residence</option>
            {FALLBACK_RESIDENCES.map((x) => (
              <option key={x.slug} value={x.name}>
                {x.name} — {x.location.split(",")[0]}
              </option>
            ))}
            <option value="General enquiry">General enquiry</option>
          </select>
        </label>

        {extended && (
          <label>
            Service required
            <select name="serviceType" value={values.serviceType} onChange={onChange("serviceType")}>
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <label>
        Your message {requireMessage ? "*" : ""}
        <textarea
          name="message"
          rows={extended ? "4" : "3"}
          value={values.message}
          onChange={onChange("message")}
          placeholder="Tell us a little about your ideal residence, timeline or viewing preferences..."
          aria-invalid={Boolean(errors.message)}
        />
        {errors.message && <span className="field-error" role="alert">{errors.message}</span>}
      </label>

      {serverError && (
        <p className="form-error-banner" role="alert">
          <i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> {serverError}
        </p>
      )}

      <motion.button
        className="btn-gold"
        type="submit"
        disabled={submitting}
        whileHover={submitting ? undefined : { y: -2, scale: 1.01 }}
        whileTap={submitting ? undefined : { scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }}
      >
        {submitting ? (
          <>Sending enquiry <i className="fa-solid fa-spinner fa-spin" /></>
        ) : (
          <>Send enquiry <i className="fa-solid fa-arrow-right" /></>
        )}
      </motion.button>
    </form>
  );
}
