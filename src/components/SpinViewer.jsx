import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import BlurText from "./reactbits/BlurText.jsx";
import ShinyText from "./reactbits/ShinyText.jsx";
import { EASE, Reveal } from "../motion.jsx";
import { frameUrl } from "../stage.js";

const asset = (f) => `${import.meta.env.BASE_URL}${f}`;

/* Orbit mode uses frames 92–160 of the exterior flythrough */
const ORBIT_START = 92;
const ORBIT_END = 160;
const ORBIT_COUNT = ORBIT_END - ORBIT_START + 1;

/* Pin positions live in the 3D model (see villaModel.js → anchors) */
const PINS = [
  {
    id: "sky-terrace",
    label: "01",
    title: "Rooftop Sky Terrace",
    detail: "Cantilevered sun deck with private plunge pool and 270° horizon sightlines."
  },
  {
    id: "living-pavilion",
    label: "02",
    title: "Glass Living Pavilion",
    detail: "Floor-to-ceiling retractable glazing linking teak decks to the double-height salon."
  },
  {
    id: "infinity-pool",
    label: "03",
    title: "Cliffside Infinity Pool",
    detail: "22-meter cantilevered lap pool suspended above coastal boulders and private stairs."
  },
  {
    id: "arrival-deck",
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
    <path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />
  </Svg>
);
const IconPlus = (p) => (<Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>);
const IconMinus = (p) => (<Svg {...p}><path d="M5 12h14" /></Svg>);
const IconReset = (p) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </Svg>
);
const IconClose = (p) => (<Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>);
const IconSun = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2.4M12 19.6V22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2 12h2.4M19.6 12H22M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" />
  </Svg>
);
const IconSunset = (p) => (
  <Svg {...p}>
    <path d="M17 17a5 5 0 0 0-10 0" />
    <path d="M12 4v5M5.6 10.6l1.6 1.6M18.4 10.6l-1.6 1.6M3 17h18M6 20h12" />
  </Svg>
);
const IconMoon = (p) => (
  <Svg {...p}>
    <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
  </Svg>
);

const LIGHTING_PRESETS = {
  day: {
    sunColor: 0xfff1dc,
    sunIntensity: 2.6,
    sunPos: [22, 34, 18],
    hemiSky: 0xdde8ff,
    hemiGround: 0x3b342a,
    hemiIntensity: 0.58,
    rimColor: 0xd4af6a,
    rimIntensity: 1.05,
    envIntensity: 0.34,
    exposure: 1.05,
    interior: 0.55,
    led: 1.1,
    poolLight: 1.0,
    waterEmissive: 0.1,
    fireEmissive: 1.2,
    fireBase: 1.4,
    poolAura: 0,
    salonWarm: 0
  },
  sunset: {
    sunColor: 0xff944d,
    sunIntensity: 2.35,
    sunPos: [-26, 11.5, 22],
    hemiSky: 0xffbe98,
    hemiGround: 0x2d2028,
    hemiIntensity: 0.48,
    rimColor: 0x93adff,
    rimIntensity: 0.9,
    envIntensity: 0.25,
    exposure: 1.02,
    interior: 1.55,
    led: 3.2,
    poolLight: 2.8,
    waterEmissive: 0.24,
    fireEmissive: 3.4,
    fireBase: 5.2,
    poolAura: 3.6,
    salonWarm: 4.5
  },
  night: {
    sunColor: 0x7ba3eb,
    sunIntensity: 0.52,
    sunPos: [18, 28, -18],
    hemiSky: 0x2c4170,
    hemiGround: 0x0d1018,
    hemiIntensity: 0.36,
    rimColor: 0x5278c4,
    rimIntensity: 0.58,
    envIntensity: 0.14,
    exposure: 0.98,
    interior: 2.4,
    led: 4.8,
    poolLight: 4.6,
    waterEmissive: 0.42,
    fireEmissive: 4.5,
    fireBase: 7.4,
    poolAura: 8.5,
    salonWarm: 9.2
  }
};

/* ───────── shared UI pieces ───────── */
function NoteCard({ pin, onClose, reduce }) {
  return (
    <AnimatePresence mode="wait">
      {pin && (
        <motion.div
          key={pin.id}
          className="spin-note desktop-only"
          initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.99 }}
          transition={{ duration: 0.26, ease: EASE }}
        >
          <div className="spin-note-head">
            <span>{pin.label} · Architectural note</span>
            <button type="button" aria-label="Close note" onClick={onClose}>
              <IconClose size={12} />
            </button>
          </div>
          <h3>{pin.title}</h3>
          <p>{pin.detail}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PinPills({ activePin, onSelect, currentPin }) {
  return (
    <div className="spin-mobile-notes">
      <div className="spin-pin-pills" role="tablist" aria-label="Villa highlights">
        {PINS.map((pin) => (
          <button
            key={pin.id}
            type="button"
            role="tab"
            aria-selected={activePin === pin.id}
            className={activePin === pin.id ? "is-active" : ""}
            onClick={() => onSelect(pin.id)}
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
  );
}

/* ───────── true 3D model stage (WebGL) ───────── */
const ModelStage = memo(function ModelStage() {
  const reduce = useReducedMotion();
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const pinEls = useRef({});
  const angleEl = useRef(null);
  const zoomEl = useRef(null);
  const api = useRef(null);

  const [status, setStatus] = useState("loading"); // loading | ready | fallback
  const [activePin, setActivePin] = useState("infinity-pool");
  const [timeOfDay, setTimeOfDay] = useState("day"); // day | sunset | night
  const lightingTargetRef = useRef("day");
  const currentPin = PINS.find((p) => p.id === activePin) ?? null;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      try {
        const [THREE, { OrbitControls }, { RoomEnvironment }, { buildVillaModel }] = await Promise.all([
          import("three"),
          import("three/addons/controls/OrbitControls.js"),
          import("three/addons/environments/RoomEnvironment.js"),
          import("./villaModel.js")
        ]);
        if (disposed) return;

        const host = hostRef.current;
        const stage = stageRef.current;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        host.appendChild(renderer.domElement);
        renderer.domElement.className = "spin-canvas";

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;
        scene.environmentIntensity = 0.32;

        /* lighting */
        const hemi = new THREE.HemisphereLight(0xdde8ff, 0x3b342a, 0.58);
        scene.add(hemi);
        const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
        sun.position.set(22, 34, 18);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        const sc = sun.shadow.camera;
        sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 5; sc.far = 100;
        sun.shadow.bias = -0.0004;
        sun.shadow.normalBias = 0.05;
        scene.add(sun);
        const rim = new THREE.DirectionalLight(0xd4af6a, 1.05);
        rim.position.set(-24, 12, -22);
        scene.add(rim);

        /* model */
        const { root, anchors, occluders, materials, lights } = buildVillaModel();
        scene.add(root);

        const tmpColor = new THREE.Color();
        const tmpVec = new THREE.Vector3();
        let curFireBase = LIGHTING_PRESETS.day.fireBase;
        root.userData.setFireBase?.(curFireBase);

        /* shadow catcher + turntable rings */
        const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.ShadowMaterial({ opacity: 0.38 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.02;
        floor.receiveShadow = true;
        scene.add(floor);
        [[21, 0.05, 0.5], [27, 0.04, 0.22], [34, 0.03, 0.1]].forEach(([r, w, o]) => {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(r, r + w, 128),
            new THREE.MeshBasicMaterial({ color: 0xd4af6a, transparent: true, opacity: o, depthWrite: false })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.01;
          scene.add(ring);
        });

        /* camera + controls */
        const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
        const target = new THREE.Vector3(0, 4.2, 0.8);
        const home = { az: 0.62, pol: 1.08, dist: 46 };
        const sph = new THREE.Spherical();
        const place = () => {
          camera.position.setFromSpherical(sph).add(target);
          camera.lookAt(target);
        };
        sph.set(home.dist, home.pol, home.az);
        place();

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.copy(target);
        controls.enableDamping = true;
        controls.dampingFactor = 0.075;
        controls.rotateSpeed = 0.8;
        controls.enablePan = false;
        controls.enableZoom = false; // zoom with the buttons so the page keeps scrolling
        controls.minPolarAngle = 0.2;
        controls.maxPolarAngle = 1.52;
        controls.autoRotate = !reduce;
        controls.autoRotateSpeed = 0.9;
        if (window.matchMedia("(pointer: coarse)").matches) renderer.domElement.style.touchAction = "pan-y";
        controls.update();

        const MIN_D = 24;
        const MAX_D = 84;

        /* smooth camera moves (reset / zoom / focus a pin) */
        let tween = null;
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const flyTo = (to, dur = 800) => {
          sph.setFromVector3(camera.position.clone().sub(controls.target));
          const from = { az: sph.theta, pol: sph.phi, dist: sph.radius };
          const next = { az: to.az ?? from.az, pol: to.pol ?? from.pol, dist: clamp(to.dist ?? from.dist, MIN_D, MAX_D) };
          const d = next.az - from.az;
          next.az = from.az + Math.atan2(Math.sin(d), Math.cos(d));
          tween = { from, to: next, t0: performance.now(), dur };
          controls.autoRotate = false;
        };

        let idleTimer = 0;
        const stageEl = stage;
        controls.addEventListener("start", () => {
          tween = null;
          controls.autoRotate = false;
          clearTimeout(idleTimer);
          stageEl.classList.add("is-dragging");
          stageEl.classList.add("has-interacted");
        });
        controls.addEventListener("end", () => {
          stageEl.classList.remove("is-dragging");
          if (!reduce) idleTimer = window.setTimeout(() => { controls.autoRotate = true; }, 6000);
        });

        /* pins */
        const anchorList = PINS.map((p) => ({ id: p.id, pos: anchors[p.id], el: () => pinEls.current[p.id] }));
        const ray = new THREE.Raycaster();
        const v = new THREE.Vector3();
        const dir = new THREE.Vector3();
        const hidden = {};
        let frame = 0;
        let w = 1;
        let h = 1;

        const updatePins = (checkOcclusion) => {
          anchorList.forEach(({ id, pos, el }) => {
            const node = el();
            if (!node) return;
            v.copy(pos).project(camera);
            const x = (v.x * 0.5 + 0.5) * w;
            const y = (-v.y * 0.5 + 0.5) * h;
            if (checkOcclusion) {
              dir.copy(pos).sub(camera.position);
              const dist = dir.length();
              ray.set(camera.position, dir.normalize());
              const hit = ray.intersectObjects(occluders, false)[0];
              hidden[id] = Boolean(hit && hit.distance < dist - 0.9);
            }
            const off = hidden[id] || v.z > 1;
            node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
            node.style.opacity = off ? "0" : "1";
            node.style.pointerEvents = off ? "none" : "auto";
          });
        };

        /* sizing */
        const resize = () => {
          w = Math.max(1, host.clientWidth);
          h = Math.max(1, host.clientHeight);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          // keep the same horizontal field of view on narrow stages so the villa is never cropped
          camera.fov = camera.aspect < 1.6 ? (2 * Math.atan(Math.tan((24.5 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI : 32;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        /* render loop — paused when off screen or the tab is hidden */
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        io.observe(stage);
        let raf = 0;
        const tick = () => {
          raf = requestAnimationFrame(tick);
          if (!visible || document.hidden) return;
          const now = performance.now();
          if (tween) {
            const k = Math.min(1, (now - tween.t0) / tween.dur);
            const e = ease(k);
            sph.set(
              tween.from.dist + (tween.to.dist - tween.from.dist) * e,
              tween.from.pol + (tween.to.pol - tween.from.pol) * e,
              tween.from.az + (tween.to.az - tween.from.az) * e
            );
            place();
            if (k >= 1) tween = null;
          }

          /* Smooth real-time architectural lighting transition */
          const preset = LIGHTING_PRESETS[lightingTargetRef.current] || LIGHTING_PRESETS.day;
          const kLight = reduce ? 1 : 0.07;
          sun.color.lerp(tmpColor.setHex(preset.sunColor), kLight);
          sun.intensity += (preset.sunIntensity - sun.intensity) * kLight;
          sun.position.lerp(tmpVec.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]), kLight);
          hemi.color.lerp(tmpColor.setHex(preset.hemiSky), kLight);
          hemi.groundColor.lerp(tmpColor.setHex(preset.hemiGround), kLight);
          hemi.intensity += (preset.hemiIntensity - hemi.intensity) * kLight;
          rim.color.lerp(tmpColor.setHex(preset.rimColor), kLight);
          rim.intensity += (preset.rimIntensity - rim.intensity) * kLight;
          scene.environmentIntensity += (preset.envIntensity - scene.environmentIntensity) * kLight;
          renderer.toneMappingExposure += (preset.exposure - renderer.toneMappingExposure) * kLight;

          if (materials) {
            materials.interior.emissiveIntensity += (preset.interior - materials.interior.emissiveIntensity) * kLight;
            materials.led.emissiveIntensity += (preset.led - materials.led.emissiveIntensity) * kLight;
            materials.poolLight.emissiveIntensity += (preset.poolLight - materials.poolLight.emissiveIntensity) * kLight;
            materials.water.emissiveIntensity += (preset.waterEmissive - materials.water.emissiveIntensity) * kLight;
            materials.fire.emissiveIntensity += (preset.fireEmissive - materials.fire.emissiveIntensity) * kLight;
          }
          if (lights) {
            lights.poolAuraLight.intensity += (preset.poolAura - lights.poolAuraLight.intensity) * kLight;
            lights.salonWarmLight.intensity += (preset.salonWarm - lights.salonWarmLight.intensity) * kLight;
          }
          curFireBase += (preset.fireBase - curFireBase) * kLight;
          root.userData.setFireBase?.(curFireBase);
          root.userData.update?.(now * 0.001);

          controls.update();
          frame += 1;
          updatePins(frame % 4 === 0);
          if (angleEl.current) {
            angleEl.current.textContent = `${Math.round(wrap360((controls.getAzimuthalAngle() * 180) / Math.PI))}°`;
          }
          if (zoomEl.current) {
            zoomEl.current.textContent = `${(home.dist / camera.position.distanceTo(controls.target)).toFixed(2)}×`;
          }
          renderer.render(scene, camera);
        };
        tick();
        updatePins(true);

        api.current = {
          reset: () => flyTo(home, 900),
          zoom: (factor) => flyTo({ dist: camera.position.distanceTo(controls.target) * factor }, 380),
          nudge: (deg) => {
            sph.setFromVector3(camera.position.clone().sub(controls.target));
            flyTo({ az: sph.theta + (deg * Math.PI) / 180 }, 320);
          },
          focus: (id) => {
            const a = anchors[id];
            if (a) flyTo({ az: Math.atan2(a.x - target.x, a.z - target.z) }, 900);
          }
        };

        setStatus("ready");

        cleanup = () => {
          cancelAnimationFrame(raf);
          clearTimeout(idleTimer);
          ro.disconnect();
          io.disconnect();
          controls.dispose();
          scene.traverse((o) => {
            o.geometry?.dispose?.();
            const m = o.material;
            if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose?.(); x.dispose(); });
          });
          envTex.dispose();
          pmrem.dispose();
          renderer.renderLists?.dispose?.();
          renderer.dispose();
          renderer.domElement.remove();
          api.current = null;
        };
        if (disposed) cleanup();
      } catch (err) {
        console.warn("3D viewer unavailable, showing the static model instead.", err);
        if (!disposed) setStatus("fallback");
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduce]);

  const selectPin = useCallback((id) => {
    setActivePin((cur) => (cur === id ? null : id));
    api.current?.focus(id);
  }, []);

  const onKeyDown = (e) => {
    const a = api.current;
    if (!a) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); a.nudge(-18); }
    else if (e.key === "ArrowRight") { e.preventDefault(); a.nudge(18); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); a.zoom(0.8); }
    else if (e.key === "-") { e.preventDefault(); a.zoom(1.25); }
    else if (e.key === "0") { e.preventDefault(); a.reset(); }
    else if (e.key === "Escape") setActivePin(null);
  };

  return (
    <>
      <div
        ref={stageRef}
        className="spin-stage is-model"
        tabIndex={0}
        role="application"
        aria-label="Interactive 3D villa. Drag to rotate in any direction, arrow keys to turn, plus and minus to zoom, zero to reset."
        onKeyDown={onKeyDown}
      >
        <div ref={hostRef} className="spin-canvas-host" />

        {status === "fallback" && (
          <img className="spin-fallback" src={asset("villa-3d-model.jpg")} alt="Aurelia Estates villa model" draggable={false} />
        )}
        {status === "loading" && (
          <div className="spin-loading" role="status">
            <span className="spin-loading-dot" /> Preparing 3D model
          </div>
        )}

        {status === "ready" && (
          <div className="spin-pins">
            {PINS.map((pin) => (
              <button
                key={pin.id}
                ref={(el) => { pinEls.current[pin.id] = el; }}
                type="button"
                className={`spin-pin ${activePin === pin.id ? "is-active" : ""}`}
                aria-label={`${pin.title}. ${pin.detail}`}
                aria-pressed={activePin === pin.id}
                onClick={() => selectPin(pin.id)}
              >
                <span className="spin-pin-pulse" aria-hidden="true" />
                <span className="spin-pin-dot">{pin.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="spin-hud-top">
          <span className="spin-badge">
            <IconDrag size={14} /> Drag to rotate
            <span className="spin-badge-sep" aria-hidden="true" />
            Use + / − to zoom
          </span>
          <span className="spin-angle">
            <span ref={angleEl}>0°</span>
            <span className="spin-badge-sep" aria-hidden="true" />
            <span ref={zoomEl}>1.00×</span>
          </span>
        </div>

        <NoteCard pin={status === "ready" ? currentPin : null} onClose={() => setActivePin(null)} reduce={reduce} />

        <div className="spin-lighting-bar" role="radiogroup" aria-label="Time of day lighting">
          {[
            { id: "day", label: "Day", Icon: IconSun },
            { id: "sunset", label: "Sunset", Icon: IconSunset },
            { id: "night", label: "Night", Icon: IconMoon }
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={timeOfDay === id}
              className={`spin-light-btn ${timeOfDay === id ? "is-active" : ""}`}
              onClick={() => {
                lightingTargetRef.current = id;
                setTimeOfDay(id);
              }}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="spin-controls" role="group" aria-label="View controls">
          <button type="button" aria-label="Zoom out" onClick={() => api.current?.zoom(1.25)}>
            <IconMinus size={15} />
          </button>
          <button type="button" aria-label="Reset view" onClick={() => api.current?.reset()}>
            <IconReset size={15} />
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => api.current?.zoom(0.8)}>
            <IconPlus size={15} />
          </button>
        </div>
      </div>

      <PinPills activePin={activePin} currentPin={currentPin} onSelect={selectPin} />
    </>
  );
});

/* ───────── 360° photographic orbit ───────── */
const OrbitStage = memo(function OrbitStage() {
  const reduce = useReducedMotion();
  const [angle, setAngle] = useState(180);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const st = useRef({ down: false, lastX: 0, lastT: 0, vel: 0, angle: 180, raf: 0 });

  useEffect(() => {
    for (let i = ORBIT_START; i <= ORBIT_END; i += 1) {
      const img = new Image();
      img.decoding = "async";
      img.src = frameUrl(i);
    }
    return () => cancelAnimationFrame(st.current.raf);
  }, []);

  const commit = (v) => {
    st.current.angle = v;
    setAngle(v);
  };

  const momentum = () => {
    const s = st.current;
    if (s.raf || reduce) return;
    let prev = performance.now();
    const step = (now) => {
      s.raf = 0;
      if (s.down) return;
      const dt = Math.min(32, now - prev);
      prev = now;
      if (Math.abs(s.vel) < 0.004) return;
      commit(wrap360(s.angle + s.vel * dt));
      s.vel *= Math.exp(-dt / 320);
      s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
  };

  const down = (e) => {
    if (e.target.closest("button")) return;
    const s = st.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.down = true;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    s.vel = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const s = st.current;
    if (!s.down) return;
    const now = performance.now();
    const delta = (e.clientX - s.lastX) * 0.42;
    s.vel = s.vel * 0.55 + (delta / Math.max(1, now - s.lastT)) * 0.45;
    s.lastX = e.clientX;
    s.lastT = now;
    commit(wrap360(s.angle + delta));
  };
  const up = () => {
    const s = st.current;
    if (!s.down) return;
    s.down = false;
    setDragging(false);
    if (performance.now() - s.lastT > 90) s.vel = 0;
    momentum();
  };

  const frame = clamp(ORBIT_START + Math.round((angle / 360) * (ORBIT_COUNT - 1)), ORBIT_START, ORBIT_END);
  const adjust = (d) => setZoom((z) => clamp(Number((z + d).toFixed(2)), 1, 2.4));

  return (
    <div
      className={`spin-stage is-orbit ${dragging ? "is-dragging" : ""}`}
      tabIndex={0}
      role="application"
      aria-label="360 degree estate orbit. Drag horizontally or use the arrow keys to rotate."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={() => setZoom((z) => (z > 1.1 ? 1 : 1.75))}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); commit(wrap360(st.current.angle - 12)); }
        else if (e.key === "ArrowRight") { e.preventDefault(); commit(wrap360(st.current.angle + 12)); }
        else if (e.key === "+" || e.key === "=") adjust(0.25);
        else if (e.key === "-") adjust(-0.25);
      }}
    >
      <img
        className="spin-orbit-img"
        src={frameUrl(frame)}
        alt="Aurelia Estates 360 degree exterior orbit"
        draggable={false}
        style={{ transform: `scale(${zoom})` }}
      />
      <div className="spin-hud-top">
        <span className="spin-badge">
          <IconDrag size={14} /> Drag to rotate
          <span className="spin-badge-sep" aria-hidden="true" />
          Double-click to zoom
        </span>
        <span className="spin-angle">
          {Math.round(angle)}° / 360°
          <span className="spin-badge-sep" aria-hidden="true" />
          {zoom.toFixed(2)}×
        </span>
      </div>
      <div className="spin-controls" role="group" aria-label="View controls">
        <button type="button" aria-label="Zoom out" onClick={() => adjust(-0.25)} disabled={zoom <= 1}>
          <IconMinus size={15} />
        </button>
        <button type="button" aria-label="Reset view" onClick={() => { commit(180); setZoom(1); }}>
          <IconReset size={15} />
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => adjust(0.25)} disabled={zoom >= 2.4}>
          <IconPlus size={15} />
        </button>
      </div>
    </div>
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
            <ShinyText text="Architectural inspection" color="#f3d284" shineColor="#fffaf0" speed={3.2} />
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
            <IconCube size={15} /> 3D model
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
        {mode === "model" ? <ModelStage /> : <OrbitStage />}
      </Reveal>
    </section>
  );
}
