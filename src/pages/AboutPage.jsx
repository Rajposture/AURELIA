import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";
import { Reveal, rise, stagger } from "../motion.jsx";
import { frameUrl } from "../stage.js";

const PILLARS = [
  {
    n: "01",
    icon: "fa-compass",
    title: "Site-First Curation",
    text: "We begin with geography: light angles, sea wind patterns, cliff elevation, and natural seclusion dictate every estate we represent."
  },
  {
    n: "02",
    icon: "fa-gem",
    title: "Material Honesty",
    text: "Honed travertine, hand-finished teak, brushed brass, and low-iron glass chosen to patina gracefully against coastal air."
  },
  {
    n: "03",
    icon: "fa-user-shield",
    title: "Absolute Discretion",
    text: "Over half of our transactions occur privately between vetted principals without ever entering public listing databases."
  },
  {
    n: "04",
    icon: "fa-earth-europe",
    title: "Global Stewardship",
    text: "Dedicated local estate directors across the Mediterranean, Pacific Coast, and Aegean oversee every property before and after arrival."
  }
];

const MILESTONES = [
  { year: "2016", title: "Founded in Cap-Ferrat", text: "Established as a boutique coastal architectural brokerage representing six private Mediterranean villas." },
  { year: "2019", title: "Pacific & Aegean Expansion", text: "Opened private advisory salons in Malibu and Paros to serve cross-continental collectors." },
  { year: "2023", title: "Architectural Curation Desk", text: "Partnered with leading coastal studios to guide bespoke renovations and pre-completion acquisitions." },
  { year: "2026", title: "Signature Collection", text: "Unveiled twelve oceanfront residences combining zero-edge architecture with private reef and cove access." }
];

const TEAM = [
  { name: "Elena Laurent", role: "Founder & Managing Partner", city: "Cap-Ferrat", bio: "18 years advising private family offices on trophy European waterfront acquisitions." },
  { name: "Marcus Vance", role: "Head of Architectural Advisory", city: "Malibu", bio: "Former coastal principal architect overseeing design diligence, coastal permitting, and restoration." },
  { name: "Sofia Conti", role: "Director of Private Client Services", city: "Amalfi", bio: "Leads discreet private viewings, yacht transfers, and full-year estate hospitality." }
];

export default function AboutPage() {
  const reduce = useReducedMotion();

  useEffect(() => {
    document.title = "About Us — Aurelia Estates";
  }, []);

  return (
    <>
      <PageBackdrop frame={150} scrim={0.58} />
      <main className="page-content subpage">
        <section className="page-hero">
          <Reveal as="span" className="eyebrow gold" y={14}>
            <ShinyText text="Our Story & Heritage" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
          </Reveal>
          <BlurText
            as="h1"
            className="page-title"
            text="Crafted around stillness,"
            accent="architecture and the sea."
            trigger="load"
            delay={55}
            direction="bottom"
            blur={10}
            distance={26}
          />
          <Reveal as="p" className="page-lede" delay={0.12} y={18}>
            Aurelia Estates is a private coastal real estate house curating extraordinary cliffside and oceanfront residences across the world’s most coveted shorelines.
          </Reveal>
        </section>

        <section className="sec about-split">
          <Reveal y={26} className="glass-panel about-story-card">
            <span className="eyebrow gold">Our Philosophy</span>
            <h2>Beyond luxury. <em>A place to belong.</em></h2>
            <p>
              We founded Aurelia Estates on a simple conviction: the rarest homes in the world cannot be measured purely in square footage. They are defined by the way morning light crosses a limestone floor, the quiet of a private cove at dusk, and the craftsmanship that anchors a house into its coastline.
            </p>
            <p>
              Rather than listing hundreds of properties, we represent a disciplined portfolio of residences that meet our architectural, environmental, and privacy standards—supporting clients from initial discovery to long-term estate stewardship.
            </p>
            <div className="about-metrics">
              <div><strong>12+</strong><span>Signature Estates</span></div>
              <div><strong>$480M+</strong><span>Private Volume</span></div>
              <div><strong>4</strong><span>Coastal Regions</span></div>
              <div><strong>24/7</strong><span>Estate Concierge</span></div>
            </div>
          </Reveal>

          <Reveal y={26} delay={0.12} className="about-visual-card">
            <img src={frameUrl(149)} alt="Aurelia Residence pool terrace at twilight" loading="lazy" />
            <div className="about-visual-caption">
              <span>Cap-Ferrat · Signature Flagship</span>
              <Link to="/residences/the-aurelia-residence">Explore residence <i className="fa-solid fa-arrow-right" /></Link>
            </div>
          </Reveal>
        </section>

        <section className="sec">
          <div className="sec-head">
            <div>
              <span className="eyebrow gold">Our Pillars</span>
              <h2>What defines an <em>Aurelia estate.</em></h2>
            </div>
          </div>
          <motion.div
            className="feature-grid"
            variants={stagger(0.08)}
            initial={reduce ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
          >
            {PILLARS.map((p) => (
              <motion.div key={p.n} variants={rise} className="feature-wrap">
                <SpotlightCard
                  className="feature"
                  spotlightColor="#d4af6a"
                  intensity={0.22}
                  borderGlow={0.7}
                  spotlightSize={260}
                  style={{
                    "--spotlight-card-surface": "rgba(255, 255, 255, 0.055)",
                    "--spotlight-card-border": "rgba(255, 255, 255, 0.22)"
                  }}
                >
                  <div className="feature-top">
                    <span className="feature-icon"><i className={`fa-solid ${p.icon}`} aria-hidden="true" /></span>
                    <span className="feature-num">{p.n}</span>
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <span className="feature-rule" aria-hidden="true" />
                </SpotlightCard>
              </motion.div>
            ))}
          </motion.div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <div>
              <span className="eyebrow gold">Leadership</span>
              <h2>Private advisors with <em>deep coastal roots.</em></h2>
            </div>
          </div>
          <div className="team-grid">
            {TEAM.map((m) => (
              <Reveal key={m.name} y={24} className="glass-panel team-card">
                <div className="team-meta">
                  <span>{m.city}</span>
                  <i className="fa-solid fa-compass" aria-hidden="true" />
                </div>
                <h3>{m.name}</h3>
                <p className="team-role">{m.role}</p>
                <p>{m.bio}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <div>
              <span className="eyebrow gold">Milestones</span>
              <h2>A decade of <em>quiet excellence.</em></h2>
            </div>
          </div>
          <div className="timeline-grid">
            {MILESTONES.map((item) => (
              <Reveal key={item.year} y={22} className="glass-panel timeline-card">
                <span className="timeline-year">{item.year}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="sec banner-cta">
          <div className="banner-cta-card">
            <div>
              <span className="eyebrow gold">Begin Your Journey</span>
              <h2>Explore our coastal residences or arrange a private consultation.</h2>
            </div>
            <div className="banner-cta-actions">
              <Link className="btn-ghost" to="/residences">View Residences</Link>
              <Link className="btn-gold" to="/contact">Contact Advisory <i className="fa-solid fa-arrow-right" /></Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
