import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import BlurText from "./reactbits/BlurText.jsx";
import ShinyText from "./reactbits/ShinyText.jsx";
import { EASE, Reveal } from "../motion.jsx";
import { frameUrl } from "../stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

const ORBIT_START = 92;
const ORBIT_END = 160;
const ORBIT_COUNT = ORBIT_END - ORBIT_START + 1;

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

export default function SpinViewer() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState("model"); // "model" | "orbit"
  const [angle, setAngle] = useState(0);     // degrees (-35..35 in model, 0..360 in orbit)
  const [zoom, setZoom] = useState(1);
  const [activePin, setActivePin] = useState("infinity-pool");
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);
  const stateRef = useRef({
    down: false,
    lastX: 0,
    vel: 0,
    angle: 0,
    raf: 0,
    moved: false
  });

  const currentPin = PINS.find((p) => p.id === activePin) ?? null;

  /* Momentum loop */
  const startMomentum = useCallback(() => {
    const st = stateRef.current;
    if (st.raf || reduce) return;
    const step = () => {
      st.raf = 0;
      if (st.down) return;
      if (Math.abs(st.vel) < 0.04) {
        st.vel = 0;
        return;
      }
      st.angle += st.vel;
      st.vel *= 0.92;
      if (mode === "model") {
        if (st.angle > 36) { st.angle = 36; st.vel *= -0.35; }
        if (st.angle < -36) { st.angle = -36; st.vel *= -0.35; }
      } else {
        st.angle = ((st.angle % 360) + 360) % 360;
      }
      setAngle(st.angle);
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }, [mode, reduce]);

  useEffect(() => () => cancelAnimationFrame(stateRef.current.raf), []);

  const switchMode = (next) => {
    cancelAnimationFrame(stateRef.current.raf);
    stateRef.current.raf = 0;
    stateRef.current.vel = 0;
    stateRef.current.angle = next === "model" ? 0 : 180;
    setAngle(stateRef.current.angle);
    setZoom(1);
    setMode(next);
  };

  const onPointerDown = (e) => {
    if (e.target.closest("button")) return;
    const st = stateRef.current;
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.down = true;
    st.moved = false;
    st.lastX = e.clientX;
    st.vel = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const st = stateRef.current;
    if (!st.down) return;
    const dx = e.clientX - st.lastX;
    if (Math.abs(dx) > 2) st.moved = true;
    st.lastX = e.clientX;
    const sensitivity = mode === "model" ? 0.24 : 0.48;
    const delta = dx * sensitivity;
    st.vel = delta;
    st.angle = mode === "model"
      ? clamp(st.angle + delta, -36, 36)
      : ((st.angle + delta) % 360 + 360) % 360;
    setAngle(st.angle);
  };

  const onPointerUp = () => {
    const st = stateRef.current;
    if (!st.down) return;
    st.down = false;
    setDragging(false);
    startMomentum();
  };

  const adjustZoom = (delta) => setZoom((z) => clamp(Number((z + delta).toFixed(2)), 1, 2.4));
  const resetView = () => {
    cancelAnimationFrame(stateRef.current.raf);
    stateRef.current.raf = 0;
    stateRef.current.vel = 0;
    stateRef.current.angle = mode === "model" ? 0 : 180;
    setAngle(stateRef.current.angle);
    setZoom(1);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = mode === "model" ? clamp(stateRef.current.angle - 6, -36, 36) : ((stateRef.current.angle - 12) + 360) % 360;
      stateRef.current.angle = next;
      setAngle(next);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = mode === "model" ? clamp(stateRef.current.angle + 6, -36, 36) : (stateRef.current.angle + 12) % 360;
      stateRef.current.angle = next;
      setAngle(next);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      adjustZoom(0.25);
    } else if (e.key === "-") {
      e.preventDefault();
      adjustZoom(-0.25);
    } else if (e.key === "Escape") {
      setActivePin(null);
    }
  };

  const orbitFrame = ORBIT_START + Math.round((angle / 360) * (ORBIT_COUNT - 1));
  const tiltY = mode === "model" ? angle : 0;
  const tiltX = mode === "model" ? -Math.abs(angle) * 0.08 : 0;

  return (
    <section
      className="sec spin-sec"
      id="villa-3d"
      data-frame="286"
      data-scrim="0.14"
      aria-label="Interactive 3D Villa Spin Viewer"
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
            onClick={() => switchMode("model")}
          >
            <i className="fa-solid fa-cube" aria-hidden="true" /> Isometric Model
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "orbit"}
            className={mode === "orbit" ? "is-active" : ""}
            onClick={() => switchMode("orbit")}
          >
            <i className="fa-solid fa-arrows-rotate" aria-hidden="true" /> 360° Estate Orbit
          </button>
        </div>
      </div>

      <Reveal y={28} className="spin-shell">
        <div
          ref={stageRef}
          className={`spin-stage ${dragging ? "is-dragging" : ""}`}
          tabIndex={0}
          role="region"
          aria-label="3D Villa interactive canvas. Drag to spin, use plus and minus to zoom."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => setZoom((z) => (z > 1.1 ? 1 : 1.75))}
          onKeyDown={onKeyDown}
        >
          <div className="spin-hud-top">
            <span className="spin-badge">
              <i className="fa-solid fa-hand-pointer" aria-hidden="true" /> Drag to spin · Double-tap to zoom
            </span>
            <span className="spin-angle">
              {mode === "model" ? `${Math.round(angle)}°` : `${Math.round(angle)}° / 360°`} · {zoom.toFixed(2)}×
            </span>
          </div>

          <div
            className="spin-viewport"
            style={{
              transform: `perspective(1200px) scale(${zoom}) rotateY(${tiltY}deg) rotateX(${tiltX}deg)`
            }}
          >
            {mode === "model" ? (
              <div className="spin-model-wrap">
                <img
                  src={asset("villa-3d-model.jpg")}
                  alt="Aurelia Estates 3D isometric villa model"
                  draggable={false}
                />
                {PINS.map((pin) => {
                  const isSelected = activePin === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      className={`spin-pin ${isSelected ? "is-active" : ""}`}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      aria-label={`${pin.title}: ${pin.detail}`}
                      aria-pressed={isSelected}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePin(isSelected ? null : pin.id);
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
                src={frameUrl(clamp(orbitFrame, 0, 299))}
                alt="Aurelia Estates 360 degree exterior orbit view"
                draggable={false}
              />
            )}
          </div>

          {/* Desktop floating note card */}
          <AnimatePresence mode="wait">
            {mode === "model" && currentPin && (
              <motion.div
                key={currentPin.id}
                className="spin-note desktop-only"
                initial={reduce ? false : { opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <div className="spin-note-head">
                  <span>{currentPin.label} · Architectural Note</span>
                  <button type="button" aria-label="Close note" onClick={() => setActivePin(null)}>
                    ×
                  </button>
                </div>
                <h3>{currentPin.title}</h3>
                <p>{currentPin.detail}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="spin-controls">
            <button type="button" aria-label="Zoom out" onClick={() => adjustZoom(-0.25)} disabled={zoom <= 1}>
              −
            </button>
            <button type="button" aria-label="Reset view" onClick={resetView}>
              Reset
            </button>
            <button type="button" aria-label="Zoom in" onClick={() => adjustZoom(0.25)} disabled={zoom >= 2.4}>
              +
            </button>
          </div>
        </div>

        {/* Mobile/tablet clean pin selector + note card below canvas so nothing overlaps */}
        {mode === "model" && (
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
      </Reveal>
    </section>
  );
}
