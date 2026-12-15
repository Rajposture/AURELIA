import React, { useState } from "react";
import { motion, useMotionValueEvent } from "motion/react";

export const EASE = [0.22, 1, 0.36, 1];

/* Scroll reveal (Motion whileInView) — one shared pattern for every section */
export function Reveal({ as = "div", delay = 0, y = 28, amount = 0.25, className, children, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* Stagger container + item variants for grids */
export const stagger = (gap = 0.1, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } }
});
export const rise = {
  hidden: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: EASE } }
};

/*
  Subtle image reveal: the frame opens from the bottom with a soft blur while the photo settles
  from a slight zoom. API mirrors React Bits' FadeContent (blur / duration / threshold) but runs on
  Motion so the page uses a single animation engine.
*/
export function RevealImage({ src, alt = "", className = "", delay = 0, blur = 10, duration = 1.2, threshold = 0.3 }) {
  return (
    <motion.div
      className={`reveal-image ${className}`}
      initial={{ clipPath: "inset(18% 0% 0% 0% round 18px)", opacity: 0.001, filter: `blur(${blur}px)` }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0% round 18px)", opacity: 1, filter: "blur(0px)" }}
      viewport={{ once: true, amount: threshold }}
      transition={{ duration, ease: EASE, delay }}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        initial={{ scale: 1.18 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true, amount: threshold }}
        transition={{ duration: duration + 0.4, ease: EASE, delay }}
      />
    </motion.div>
  );
}

/* true once a motion value has crossed a threshold (used to start text animations on scroll beats) */
export function useShown(mv, threshold = 0.5) {
  const [shown, setShown] = useState(() => mv.get() > threshold);
  useMotionValueEvent(mv, "change", (v) => { if (!shown && v > threshold) setShown(true); });
  return shown;
}
