import React, { useEffect, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { frameUrl, probeFrames } from "./stage.js";

/*
  Ambient cinematic backdrop for interior pages (/residences, /about, /services, /contact).
  Reuses curated frames from the Aurelia 300-frame sequence with gentle scroll parallax
  and a balanced dark veil so every sub-page feels seamlessly tied to the Home landing page.
*/
export default function PageBackdrop({ frame = 150, scrim = 0.56 }) {
  const reduce = useReducedMotion();
  const [hasFrames, setHasFrames] = useState(true);
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "-6%"]);
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1.06, 1.14]);

  useEffect(() => {
    let alive = true;
    probeFrames().then((ok) => { if (alive) setHasFrames(ok); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="page-backdrop" aria-hidden="true">
      {hasFrames && (
        <motion.div
          className="page-backdrop-media"
          style={{
            backgroundImage: `url(${frameUrl(Math.max(0, Math.min(299, frame - 1)))})`,
            y,
            scale
          }}
        />
      )}
      <div className="page-backdrop-scrim" style={{ opacity: scrim }} />
      <div className="page-backdrop-vignette" />
    </div>
  );
}
