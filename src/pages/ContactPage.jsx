import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PageBackdrop from "../PageBackdrop.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import ShinyText from "../components/reactbits/ShinyText.jsx";
import EnquiryForm from "../components/EnquiryForm.jsx";
import { Reveal } from "../motion.jsx";
import { OFFICES } from "../data/residences.js";

export default function ContactPage() {
  const [params] = useSearchParams();
  const defaultInterest = params.get("residence") || "";
  const defaultService = params.get("service") || "Private viewing";

  useEffect(() => {
    document.title = "Contact & Private Viewings — Aurelia Estates";
  }, []);

  return (
    <>
      <PageBackdrop frame={274} scrim={0.56} />
      <main className="page-content subpage">
        <section className="page-hero">
          <Reveal as="span" className="eyebrow gold" y={14}>
            <ShinyText text="Private Client Desk" color="#d4af6a" shineColor="#fff4d6" speed={3.2} />
          </Reveal>
          <BlurText
            as="h1"
            className="page-title"
            text="Arrange your"
            accent="private viewing."
            trigger="load"
            delay={55}
            direction="bottom"
            blur={10}
            distance={26}
          />
          <Reveal as="p" className="page-lede" delay={0.12} y={18}>
            Speak directly with an Aurelia Estates advisor. Every enquiry is confidential and receives a personal response within 24 hours.
          </Reveal>
        </section>

        <section className="sec contact-page-grid">
          <Reveal y={28} className="contact-main-form">
            <EnquiryForm
              defaultInterest={defaultInterest}
              defaultService={defaultService}
              sourcePage="contact-page"
              extended
              requireMessage
            />
          </Reveal>

          <div className="contact-sidebar">
            <Reveal y={24} className="glass-panel direct-lines">
              <span className="eyebrow gold">Direct Channels</span>
              <h3>Private Concierge Line</h3>
              <p>For immediate off-market inquiries or yacht-transfer viewings, contact our senior desk directly.</p>
              <div className="direct-list">
                <a href="mailto:enquiries@aurelia-estates.example">
                  <i className="fa-regular fa-envelope" /> enquiries@aurelia-estates.example
                </a>
                <span>
                  <i className="fa-solid fa-phone" /> +1 (310) 555-0194 · By appointment
                </span>
                <span>
                  <i className="fa-solid fa-shield-halved" /> NDA &amp; private representation available
                </span>
              </div>
            </Reveal>

            <Reveal y={24} delay={0.1} className="glass-panel offices-panel">
              <span className="eyebrow gold">Global Salons</span>
              <div className="office-list">
                {OFFICES.map((o) => (
                  <div key={o.city} className="office-item">
                    <strong>{o.city} <em>· {o.country}</em></strong>
                    <span>{o.address}</span>
                    <small>{o.phone} · {o.hours}</small>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      </main>
    </>
  );
}
