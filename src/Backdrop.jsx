import React, { useEffect, useRef } from "react";
import { FRAME_COUNT, createFrameRenderer, createSceneRenderer, probeFrames } from "./stage.js";

/*
  Full-page cinematic backdrop.

  One fixed canvas sits behind the whole app — hero, residences, story, contact and footer —
  and the 300-frame sequence (ocean → coast → villa → interior) is scrubbed by the page scroll
  from the very top to the very bottom of the footer, like the reference recording.

  Sections tell the backdrop which frame should be on screen when they are in view:
    data-frame="160"       frame when the element's centre crosses the viewport centre
    data-frame-end="138"   frame when a pinned element (the hero stage) finishes pinning
    data-scrim / data-scrim-end   darkness of the scrim at that point (0–1), for legibility
  The top of the page is frame 0 and the bottom of the footer is the final frame.
  Between anchors everything is linearly interpolated, so every pixel of scroll moves the film.
*/

const LAST = FRAME_COUNT - 1;

function buildAnchors() {
  const vh = window.innerHeight;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const pts = [{ y: 0, f: 0, s: 0 }];
  document.querySelectorAll("[data-frame],[data-frame-end]").forEach((el) => {
    const r = el.getBoundingClientRect();
    const top = r.top + window.scrollY;
    if (el.dataset.frameEnd) pts.push({ y: top + r.height - vh, f: +el.dataset.frameEnd, s: +(el.dataset.scrimEnd ?? 0.05) });
    if (el.dataset.frame) pts.push({ y: top + r.height / 2 - vh / 2, f: +el.dataset.frame, s: +(el.dataset.scrim ?? 0.14) });
  });
  pts.push({ y: max, f: LAST, s: 0.12 });
  pts.forEach((p) => { p.y = Math.min(max, Math.max(0, p.y)); });
  pts.sort((a, b) => a.y - b.y || a.f - b.f);
  // keep frames monotonic so the film never runs backwards while scrolling down
  for (let i = 1; i < pts.length; i++) pts[i].f = Math.max(pts[i].f, pts[i - 1].f);
  return pts;
}

function sample(pts, y, key) {
  if (y <= pts[0].y) return pts[0][key];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (y <= b.y) {
      const span = b.y - a.y;
      return span <= 0 ? b[key] : a[key] + (b[key] - a[key]) * ((y - a.y) / span);
    }
  }
  return pts[pts.length - 1][key];
}

export default function Backdrop() {
  const canvasRef = useRef(null);
  const scrimRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scrim = scrimRef.current;
    if (!canvas || !scrim) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer = null, isFrames = false, pts = buildAnchors();
    let shown = -1, raf = 0, last = performance.now(), disposed = false, lastW = window.innerWidth;
    const t0 = performance.now();

    const tick = (now) => {
      raf = 0;
      if (disposed) return;
      const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
      last = now;
      const y = window.scrollY;
      const target = sample(pts, y, "f");
      // silky inertia: frame glides smoothly to the scroll position with zero jitter
      if (shown < 0 || reduce) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt / 0.055));
      if (Math.abs(target - shown) < 0.008) shown = target;
      scrim.style.opacity = sample(pts, y, "s").toFixed(3);
      if (renderer) {
        if (isFrames) renderer.render(shown);
        else renderer.render(1 - shown / LAST, (now - t0) / 1000);
      }
      if (shown !== target || (renderer && !isFrames && !reduce)) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const remeasure = () => { pts = buildAnchors(); kick(); };
    const onResize = () => {
      // mobile URL bars change the height constantly; only re-fit the canvas when the width changes
      // or the height changes a lot, the CSS box (100lvh) absorbs the rest.
      const wChanged = window.innerWidth !== lastW;
      lastW = window.innerWidth;
      if (wChanged || Math.abs(canvas.height / Math.min(window.devicePixelRatio || 1, 1.5) - canvas.getBoundingClientRect().height) > 140) renderer?.resize();
      remeasure();
    };

    probeFrames().then((has) => {
      if (disposed) return;
      isFrames = has;
      renderer = has ? createFrameRenderer(canvas, { onFrame: kick }) : createSceneRenderer(canvas);
      renderer.resize();
      shown = -1;
      kick();
    });

    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    document.fonts?.ready.then(remeasure);
    kick();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="backdrop-canvas" />
      <div ref={scrimRef} className="backdrop-scrim" />
      <div className="backdrop-vignette" />
    </div>
  );
}
