import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import BlurText from "./reactbits/BlurText.jsx";
import ShinyText from "./reactbits/ShinyText.jsx";
import { EASE, Reveal } from "../motion.jsx";
import { frameUrl } from "../stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/* Orbit uses frames 92–160 of the exterior flythrough */
const ORBIT_START = 92;
const ORBIT_END = 160;
const ORBIT_COUNT = ORBIT_END - ORBIT_START + 1;
const MODEL_LIMIT = 28; // degrees of yaw either side in model mode
const ZOOM_MIN = 1;
const ZOOM_MAX = 2.4;

const PINS = [
  {
    id: "sky-terrace",
    x: 47,
    y: 26,
    label: "01",
    title: "Rooftop Sky Terrace",
    detail: "Cantilevered sun deck with private plunge pool and 270° horizon sightlines."
  },
  {
    id: "living-pavilion",
    x: 54,
    y: 48,
    label: "02",
    title: "Glass Living Pavilion",
    detail: "Floor-to-ceiling retractable glazing linking teak decks to the double-height salon."
  },
  {
    id: "infinity-pool",
    x: 37,
    y: 66,
    label: "03",
    title: "Cliffside Infinity Pool",
    detail: "22-meter cantilevered lap pool suspended above coastal boulders and private stairs."
  },
  {
    id: "arrival-deck",
    x: 68,
    y: 72,
    label: "04",
    title: "Timber Arrival Pier",
    detail: "Sheltered lower-level entrance framed by coastal palms and natural stone."
  }
];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const wrap360 = (v) => ((v % 360) + 360) % 360;

/* ───────── inline icons ───────── */
const Svg = ({ children, size = 16, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);
const IconCube = (p) => (
  <Svg {...p}>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
    <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
  </Svg>
);
const IconOrbit = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="12" rx="9" ry="4" />
    <path d="M21 12a9 9 0 0 1-9 9M3 12a9 9 0 0 1 9-9" opacity=".55" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </Svg>
);
const IconDrag = (p) => (
  <Svg {...p}>
    <path d="M4 12h16M7 8l-3 4 3 4M17 8l3 4-3 4" />
  </Svg>
);
const IconPlus = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
const IconMinus = (p) => (
  <Svg {...p}>
    <path d="M5 12h14" />
  </Svg>
);
const IconReset = (p) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </Svg>
);
const IconClose = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

/* ───────── interactive stage (kept separate so angle updates never re-render the heading) ───────── */
const SpinStage = memo(function SpinStage({ mode }) {
  const reduce = useReducedMotion();
  const isModel = mode === "model";

  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [activePin, setActivePin] = useState("infinity-pool");
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);
  const inView = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const st = useRef({
    down: false,
    lastX: 0,
    lastT: 0,
    vel: 0, // degrees per millisecond
    angle: 0,
    raf: 0,
    hint: true
  });

  const currentPin = PINS.find((p) => p.id === activePin) ?? null;
  const startAngle = isModel ? 0 : 180;

  const stopMotion = useCallback(() => {
    cancelAnimationFrame(st.current.raf);
    st.current.raf = 0;
    st.current.vel = 0;
  }, []);

  const commit = useCallback((next) => {
    st.current.angle = next;
    setAngle(next);
  }, []);

  /* reset whenever the mode changes */
  useEffect(() => {
    stopMotion();
    st.current.hint = true;
    commit(startAngle);
    setZoom(1);
  }, [mode, startAngle, stopMotion, commit]);

  /* only animate while the viewer is on screen */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      inView.current = true;
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* warm the orbit frames the first time orbit mode is opened */
  useEffect(() => {
    if (isModel) return;
    for (let i = ORBIT_START; i <= ORBIT_END; i += 1) {
      const img = new Image();
      img.decoding = "async";
      img.src = frameUrl(i);
    }
  }, [isModel]);

  /* gentle sway that invites the first drag, stops on any interaction */
  useEffect(() => {
    if (!isModel || reduce) return undefined;
    let raf = 0;
    const tick = (t) => {
      if (!st.current.hint) return;
      if (inView.current) commit(7 * Math.sin(t / 1250));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isModel, reduce, commit]);

  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  /* inertia, frame-rate independent */
  const startMomentum = useCallback(() => {
    const s = st.current;
    if (s.raf || reduce) return;
    let prev = performance.now();
    const step = (now) => {
      s.raf = 0;
      if (s.down) return;
      const dt = Math.min(32, now - prev);
      prev = now;
      if (Math.abs(s.vel) < 0.004) {
        s.vel = 0;
        return;
      }
      let next = s.angle + s.vel * dt;
      s.vel *= Math.exp(-dt / 320);
      if (modeRef.current === "model") {
        if (next > MODEL_LIMIT) { next = MODEL_LIMIT; s.vel *= -0.3; }
        if (next < -MODEL_LIMIT) { next = -MODEL_LIMIT; s.vel *= -0.3; }
      } else {
        next = wrap360(next);
      }
      commit(next);
      s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  }, [reduce, commit]);

  const onPointerDown = (e) => {
    if (e.target.closest("button")) return;
    const s = st.current;
    stopMotion();
    s.hint = false;
    s.down = true;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const s = st.current;
    if (!s.down) return;
    const now = performance.now();
    const dx = e.clientX - s.lastX;
    const dt = Math.max(1, now - s.lastT);
    const gain = modeRef.current === "model" ? 0.2 : 0.42; // degrees per px
    const delta = dx * gain;
    s.vel = s.vel * 0.55 + (delta / dt) * 0.45;
    s.lastX = e.clientX;
    s.lastT = now;
    commit(
      modeRef.current === "model"
        ? clamp(s.angle + delta, -MODEL_LIMIT, MODEL_LIMIT)
        : wrap360(s.angle + delta)
    );
  };

  const onPointerUp = () => {
    const s = st.current;
    if (!s.down) return;
    s.down = false;
    setDragging(false);
    if (performance.now() - s.lastT > 90) s.vel = 0; // held still before release
    startMomentum();
  };

  const adjustZoom = (delta) =>
    setZoom((z) => clamp(Number((z + delta).toFixed(2)), ZOOM_MIN, ZOOM_MAX));

  const resetView = () => {
    stopMotion();
    st.current.hint = false;
    commit(startAngle);
    setZoom(1);
  };

  const nudge = (deg) => {
    stopMotion();
    st.current.hint = false;
    commit(
      isModel
        ? clamp(st.current.angle + deg, -MODEL_LIMIT, MODEL_LIMIT)
        : wrap360(st.current.angle + deg * 2)
    );
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-5); }
    else if (e.key === "ArrowRight") { e.preventDefault(); nudge(5); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); adjustZoom(0.25); }
    else if (e.key === "-") { e.preventDefault(); adjustZoom(-0.25); }
    else if (e.key === "0") { e.preventDefault(); resetView(); }
    else if (e.key === "Escape") setActivePin(null);
  };

  const onScrub = (e) => {
    stopMotion();
    st.current.hint = false;
    commit(Number(e.target.value));
  };

  /* derived view values */
  const orbitFrame = clamp(
    ORBIT_START + Math.round((angle / 360) * (ORBIT_COUNT - 1)),
    ORBIT_START,
    ORBIT_END
  );
  const yaw = isModel ? angle * 0.92 : 0;
  const pitch = isModel ? -Math.abs(angle) * 0.06 : 0;
  const scrubMin = isModel ? -MODEL_LIMIT : 0;
  const scrubMax = isModel ? MODEL_LIMIT : 359;
  const scrubPct = ((angle - scrubMin) / (scrubMax - scrubMin)) * 100;
  const readout = isModel
    ? `${angle > 0 ? "+" : ""}${angle.toFixed(0)}°`
    : `${Math.round(angle)}° / 360°`;

  return (
    <>
      <div
        ref={stageRef}
        className={`spin-stage ${isModel ? "is-model" : "is-orbit"} ${dragging ? "is-dragging" : ""}`}
        tabIndex={0}
        role="application"
        aria-label="Interactive villa viewer. Drag horizontally or use the arrow keys to rotate, plus and minus to zoom, zero to reset."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => setZoom((z) => (z > 1.1 ? 1 : 1.75))}
        onKeyDown={onKeyDown}
      >
        <div className="spin-hud-top">
          <span className="spin-badge">
            <IconDrag size={14} /> Drag to rotate
            <span className="spin-badge-sep" aria-hidden="true" />
            Double-click to zoom
          </span>
          <span className="spin-angle" aria-live="off">
            {readout}
            <span className="spin-badge-sep" aria-hidden="true" />
            {zoom.toFixed(2)}×
          </span>
        </div>

        <div
          className="spin-viewport"
          style={{
            transform: `perspective(1400px) scale(${zoom}) rotateX(${pitch}deg) rotateY(${yaw}deg)`
          }}
        >
          {isModel ? (
            <div className="spin-model-wrap">
              <img
                src={asset("villa-3d-model.jpg")}
                alt="Aurelia Estates isometric villa model"
                draggable={false}
              />
              {PINS.map((pin) => {
                const selected = activePin === pin.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    className={`spin-pin ${selected ? "is-active" : ""}`}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    aria-label={`${pin.title}. ${pin.detail}`}
                    aria-pressed={selected}
                    onClick={(e) => {
                      e.stopPropagation();
                      st.current.hint = false;
                      setActivePin(selected ? null : pin.id);
                    }}
                  >
                    <span className="spin-pin-pulse" aria-hidden="true" />
                    <span className="spin-pin-dot">{pin.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <img
              className="spin-orbit-img"
              src={frameUrl(orbitFrame)}
              alt="Aurelia Estates 360 degree exterior orbit"
              draggable={false}
            />
          )}
        </div>

        <AnimatePresence mode="wait">
          {isModel && currentPin && (
            <motion.div
              key={currentPin.id}
              className="spin-note desktop-only"
              initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.99 }}
              transition={{ duration: 0.26, ease: EASE }}
            >
              <div className="spin-note-head">
                <span>{currentPin.label} · Architectural note</span>
                <button type="button" aria-label="Close note" onClick={() => setActivePin(null)}>
                  <IconClose size={12} />
                </button>
              </div>
              <h3>{currentPin.title}</h3>
              <p>{currentPin.detail}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="spin-controls" role="group" aria-label="View controls">
          <button type="button" aria-label="Zoom out" onClick={() => adjustZoom(-0.25)} disabled={zoom <= ZOOM_MIN}>
            <IconMinus size={15} />
          </button>
          <button type="button" aria-label="Reset view" onClick={resetView}>
            <IconReset size={15} />
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => adjustZoom(0.25)} disabled={zoom >= ZOOM_MAX}>
            <IconPlus size={15} />
          </button>
        </div>
      </div>

      {/* rotation scrubber */}
      <div className="spin-scrubber">
        <span className="spin-scrubber-label">Rotate</span>
        <input
          type="range"
          min={scrubMin}
          max={scrubMax}
          step={0.5}
          value={angle}
          onChange={onScrub}
          aria-label="Rotation"
          style={{ "--p": `${scrubPct}%` }}
        />
        <span className="spin-scrubber-value">{readout}</span>
      </div>

      {/* phones & tablets: highlights sit below the canvas so nothing overlaps the model */}
      {isModel && (
        <div className="spin-mobile-notes">
          <div className="spin-pin-pills" role="tablist" aria-label="Villa highlights">
            {PINS.map((pin) => (
              <button
                key={pin.id}
                type="button"
                role="tab"
                aria-selected={activePin === pin.id}
                className={activePin === pin.id ? "is-active" : ""}
                onClick={() => setActivePin(pin.id)}
              >
                <span>{pin.label}</span> {pin.title}
              </button>
            ))}
          </div>
          {currentPin && (
            <div className="spin-note mobile-note">
              <h3>{currentPin.title}</h3>
              <p>{currentPin.detail}</p>
            </div>
          )}
        </div>
      )}
    </>
  );
});

export default function SpinViewer() {
  const [mode, setMode] = useState("model"); // "model" | "orbit"

  return (
    <section
      className="sec spin-sec"
      id="villa-3d"
      data-frame="286"
      data-scrim="0.14"
      aria-label="Interactive 3D villa viewer"
    >
      <div className="sec-head spin-head">
        <div>
          <Reveal as="span" className="eyebrow gold" y={16}>
            <ShinyText text="Architectural inspection" color="#d4af6a" shineColor="#fff4d6" speed={3.2} />
          </Reveal>
          <BlurText
            as="h2"
            text="Explore the villa"
            accent="from every angle."
            delay={70}
            direction="bottom"
            blur={10}
            distance={28}
          />
        </div>
        <div className="spin-mode-switch" role="tablist" aria-label="Viewer mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "model"}
            className={mode === "model" ? "is-active" : ""}
            onClick={() => setMode("model")}
          >
            <IconCube size={15} /> Isometric model
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "orbit"}
            className={mode === "orbit" ? "is-active" : ""}
            onClick={() => setMode("orbit")}
          >
            <IconOrbit size={15} /> 360° estate orbit
          </button>
        </div>
      </div>

      <Reveal y={28} className="spin-shell">
        <SpinStage mode={mode} />
      </Reveal>
    </section>
  );
}
