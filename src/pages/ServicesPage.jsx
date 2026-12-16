import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";
import { Reveal, rise, stagger } from "../motion.jsx";

const SERVICES_LIST = [
  {
    n: "01",
    icon: "fa-key",
    serviceParam: "Private viewing",
    title: "Private Viewings",
    subtitle: "Tailored on-site & yacht-arrival inspections",
    description:
      "Every tour is arranged around your schedule and privacy—from helicopter or tender transfers to golden-hour architectural walkthroughs with our senior partners.",
    deliverables: [
      "Private chauffeur, tender, or heli-pad coordination",
      "Confidential NDA-protected off-market tours",
      "Sunset & evening lighting demonstrations"
    ]
  },
  {
    n: "02",
    icon: "fa-compass-drafting",
    serviceParam: "Property advisory",
    title: "Property Advisory",
    subtitle: "End-to-end acquisition & valuation diligence",
    description:
      "Cross-border coastal acquisitions require local mastery. Our advisory desk manages valuation analysis, coastal zoning checks, marine rights, and discreet negotiation.",
    deliverables: [
      "Comparative oceanfront valuation & yield dossiers",
      "Coastal geological & environmental due diligence",
      "Coordination with private counsel & family offices"
    ]
  },
  {
    n: "03",
    icon: "fa-layer-group",
    serviceParam: "Architectural curation",
    title: "Architectural Curation",
    subtitle: "Bespoke interior & landscape commissioning",
    description:
      "Transform an exceptional site into an unmistakable home. We connect principals with vetted architectural studios, lighting designers, and coastal landscape masters.",
    deliverables: [
      "Architect & interior atelier matching",
      "3D visualization & material palette curation",
      "Acoustic, marine-grade glazing & smart-home specs"
    ]
  },
  {
    n: "04",
    icon: "fa-bell-concierge",
    serviceParam: "Owner services",
    title: "Owner & Concierge Services",
    subtitle: "Effortless year-round estate stewardship",
    description:
      "Ownership should feel serene from day one. Our dedicated estate directors handle staffing, seasonal readiness, pool and marine maintenance, and private arrival prep.",
    deliverables: [
      "24/7 dedicated estate manager & security oversight",
      "Pre-arrival provisioning, private chefs & yacht crew",
      "Preventative coastal maintenance & climate monitoring"
    ]
  }
];

const STEPS = [
  { step: "01", title: "Private Brief", text: "Share your preferred coastline, architectural sensibilities, and privacy requirements." },
  { step: "02", title: "Curated Shortlist", text: "Receive a confidential dossier of public and off-market residences matched to your brief." },
  { step: "03", title: "Discreet Viewing", text: "Experience each estate in person or via live architectural walkthrough with our partners." },
  { step: "04", title: "Seamless Arrival", text: "From negotiation and closing to staffing and provisioning, every detail is handled." }
];

export default function ServicesPage() {
  const reduce = useReducedMotion();

  useEffect(() => {
    document.title = "Bespoke Services — Aurelia Estates";
  }, []);

  return (
    <>
      <PageBackdrop frame={210} scrim={0.6} />
      <main className="page-content subpage">
        <section className="page-hero">
          <Reveal as="span" className="eyebrow gold" y={14}>
            <ShinyText text="Bespoke Representation" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
          </Reveal>
          <BlurText
            as="h1"
            className="page-title"
            text="Personal service from"
            accent="first viewing to arrival."
            trigger="load"
            delay={55}
            direction="bottom"
            blur={10}
            distance={26}
          />
          <Reveal as="p" className="page-lede" delay={0.12} y={18}>
            Acquiring and stewarding a coastal residence is deeply personal. Our advisory practice combines architectural fluency with quiet, responsive hospitality.
          </Reveal>
        </section>

        <section className="sec">
          <motion.div
            className="services-grid"
            variants={stagger(0.1)}
            initial={reduce ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: 0.12 }}
          >
            {SERVICES_LIST.map((srv) => (
              <motion.div key={srv.n} variants={rise} className="feature-wrap">
                <SpotlightCard
                  className="feature service-card"
                  spotlightColor="#d4af6a"
                  intensity={0.2}
                  borderGlow={0.68}
                  spotlightSize={320}
                  style={{
                    "--spotlight-card-surface": "rgba(255, 255, 255, 0.055)",
                    "--spotlight-card-border": "rgba(255, 255, 255, 0.22)"
                  }}
                >
                  <div className="feature-top">
                    <span className="feature-icon"><i className={`fa-solid ${srv.icon}`} aria-hidden="true" /></span>
                    <span className="feature-num">{srv.n}</span>
                  </div>
                  <h3>{srv.title}</h3>
                  <p className="service-sub">{srv.subtitle}</p>
                  <p>{srv.description}</p>
                  <ul className="service-list">
                    {srv.deliverables.map((d) => (
                      <li key={d}><i className="fa-solid fa-check" aria-hidden="true" /> {d}</li>
                    ))}
                  </ul>
                  <Link
                    className="pill-link service-cta"
                    to={`/contact?service=${encodeURIComponent(srv.serviceParam)}`}
                  >
                    Enquire about {srv.title.toLowerCase()} <i className="fa-solid fa-arrow-right" />
                  </Link>
                </SpotlightCard>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <div>
              <span className="eyebrow gold">How We Work</span>
              <h2>A considered <em>four-stage journey.</em></h2>
            </div>
          </div>
          <div className="timeline-grid">
            {STEPS.map((st) => (
              <Reveal key={st.step} y={22} className="glass-panel timeline-card">
                <span className="timeline-year">{st.step}</span>
                <h3>{st.title}</h3>
                <p>{st.text}</p>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
