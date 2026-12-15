// Renderers for the full-page scroll-scrubbed backdrop.
//
//  • createFrameRenderer  – plays the original 300-frame JPG sequence
//                           (public/ezgif-frame-001.jpg … 300): ocean → coast → villa → interior.
//                           Accepts a fractional frame and cross-blends neighbours for a
//                           video-smooth scrub. Memory stays bounded (dense window + sparse keys).
//  • createSceneRenderer  – self-contained cinematic fallback drawn on canvas if the frames are missing.
//
// Frame renderer: { resize(), render(frame 0..299), dispose() }
// Scene renderer: { resize(), render(progress 0..1, timeSeconds), dispose() }

export const FRAME_COUNT = 300;
const BASE = import.meta.env.BASE_URL;
export const frameUrl = (i) => `${BASE}ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

let probe;
export const probeFrames = () =>
  (probe ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = frameUrl(0);
  }));

/* ───────────────────────── helpers ───────────────────────── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const mixc = (a, b, t) => `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function fitCanvas(canvas, maxDpr) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const box = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round((box.width || window.innerWidth) * dpr));
  const h = Math.max(1, Math.round((box.height || window.innerHeight) * dpr));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  return { w, h, dpr };
}

/* ───────────────────── 300-frame sequence ───────────────────── */
export function createFrameRenderer(canvas, { onFrame } = {}) {
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const WINDOW = small ? 18 : 28;          // dense preload radius around the current frame
  const KEEP = WINDOW + 18;                // frames kept before pruning
  const SPARSE = small ? 8 : 5;            // every Nth frame stays cached for fast jumps
  const MAX_ACTIVE = small ? 5 : 8;        // parallel requests
  const cache = new Map();
  const state = new Uint8Array(FRAME_COUNT); // 0 idle · 1 loading · 2 ready · 3 failed
  let w = 1, h = 1, wanted = 0, active = 0, disposed = false, lastKey = "";

  const nearest = (i) => {
    if (cache.has(i)) return i;
    for (let d = 1; d < FRAME_COUNT; d++) {
      if (cache.has(i - d)) return i - d;
      if (cache.has(i + d)) return i + d;
    }
    return -1;
  };

  const cover = (bmp) => {
    const bw = bmp.width || bmp.naturalWidth;
    const bh = bmp.height || bmp.naturalHeight;
    const s = Math.max(w / bw, h / bh);
    const dw = bw * s, dh = bh * s;
    ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh);
  };

  const draw = (f) => {
    const idx = nearest(clamp(Math.round(f), 0, FRAME_COUNT - 1));
    if (idx < 0) return;
    const key = `${idx}|${w}x${h}`;
    if (key === lastKey) return;
    lastKey = key;
    cover(cache.get(idx));
  };

  const start = (i) => {
    state[i] = 1; active++;
    const img = new Image();
    img.decoding = "async";
    img.src = frameUrl(i);
    const done = async (ok) => {
      if (disposed) { active--; return; }
      if (ok) {
        let entry = img;
        if (typeof createImageBitmap === "function") {
          try { entry = await createImageBitmap(img); } catch { /* fallback to img */ }
        }
        if (disposed) { entry.close?.(); active--; return; }
        state[i] = 2; cache.set(i, entry);
        if (Math.abs(i - wanted) <= 2 || lastKey === "") { lastKey = ""; onFrame?.(); }
      } else state[i] = 3;
      active--;
      pump();
    };
    (img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; }))
      .then(() => done(true), () => done(img.complete && img.naturalWidth > 0));
  };

  const pick = () => {
    for (let d = 0; d <= WINDOW; d++) {
      if (wanted + d < FRAME_COUNT && state[wanted + d] === 0) return wanted + d;
      if (wanted - d >= 0 && state[wanted - d] === 0) return wanted - d;
    }
    for (let d = 0; d < FRAME_COUNT; d++) {
      const up = wanted + d, dn = wanted - d;
      if (up < FRAME_COUNT && up % SPARSE === 0 && state[up] === 0) return up;
      if (dn >= 0 && dn % SPARSE === 0 && state[dn] === 0) return dn;
    }
    return -1;
  };

  function pump() {
    while (!disposed && active < MAX_ACTIVE) {
      const i = pick();
      if (i < 0) return;
      start(i);
    }
  }

  const prune = () => {
    for (const [i, entry] of cache) {
      if (Math.abs(i - wanted) > KEEP && i % SPARSE !== 0) {
        entry.close?.();
        cache.delete(i);
        state[i] = 0;
      }
    }
  };

  return {
    resize() { ({ w, h } = fitCanvas(canvas, 1.5)); lastKey = ""; draw(wanted); },
    render(f) {
      f = clamp(f, 0, FRAME_COUNT - 1);
      const next = Math.round(f);
      if (next !== wanted) { wanted = next; prune(); }
      pump();
      draw(f);
    },
    dispose() {
      disposed = true;
      for (const entry of cache.values()) entry.close?.();
      cache.clear();
    }
  };
}

/* ───────────────────── procedural cinematic ───────────────────── */
function frond(ctx, x, y, len, ang, droop) {
  const tx = x + Math.cos(ang) * len, ty = y + Math.sin(ang) * len + droop;
  const cx = x + Math.cos(ang) * len * 0.55, cy = y + Math.sin(ang) * len * 0.55 - len * 0.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy - len * 0.07, tx, ty);
  ctx.quadraticCurveTo(cx, cy + len * 0.1, x, y);
  ctx.fill();
}
function palm(ctx, x, baseY, h, lean, sway, col) {
  const topX = x + lean, topY = baseY - h;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.2, h * 0.032);
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x + lean * 0.15, baseY - h * 0.6, topX, topY); ctx.stroke();
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI - 0.3 + (i / 10) * (Math.PI + 0.6);
    frond(ctx, topX, topY, h * (0.36 + (i % 2) * 0.08), a + sway * (i % 3 ? 1 : -1), h * 0.11);
  }
}

function drawVilla(ctx, glow, t) {
  const g = 392;
  // lower volume
  ctx.fillStyle = "#ead9c3"; ctx.fillRect(1030, 358, 266, g - 358);
  ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(1272, 358, 24, g - 358);
  // glazing bays
  const bays = 6, bw = 36, x0 = 1046;
  for (let i = 0; i < bays; i++) {
    const x = x0 + i * (bw + 3);
    const gr = ctx.createLinearGradient(0, 362, 0, g - 2);
    gr.addColorStop(0, `rgba(255,${200 + glow * 30},${130 + glow * 20},${0.55 + glow * 0.45})`);
    gr.addColorStop(1, `rgba(${150 + glow * 40},${86 + glow * 10},${56},${0.7 + glow * 0.3})`);
    ctx.fillStyle = "#1a1418"; ctx.fillRect(x - 1, 361, bw + 2, g - 361 - 1);
    ctx.fillStyle = gr; ctx.fillRect(x, 362, bw, g - 364);
    // interior: ceiling light, sofa, lamp
    ctx.fillStyle = `rgba(255,244,214,${0.5 + glow * 0.5})`; ctx.fillRect(x + 4, 364, bw - 8, 1.2);
    ctx.fillStyle = "rgba(40,22,24,.75)"; ctx.fillRect(x + 4, g - 11, bw - 12, 6);
    ctx.fillRect(x + 4, g - 15, 5, 5);
    ctx.fillStyle = `rgba(255,236,180,${0.4 + glow * 0.6})`; ctx.beginPath(); ctx.arc(x + bw - 7, g - 17, 2.2, 0, 7); ctx.fill();
    // mullion highlight
    ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(x + 2, 362, 1, g - 364);
  }
  // roof slab (lower)
  ctx.fillStyle = "#f6ecde"; ctx.fillRect(1018, 350, 290, 7);
  ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(1018, 357, 290, 3);
  // upper volume
  ctx.fillStyle = "#e9dcc9"; ctx.fillRect(1104, 322, 202, 28);
  ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(1286, 322, 20, 28);
  const ug = ctx.createLinearGradient(0, 328, 0, 346);
  ug.addColorStop(0, `rgba(255,214,150,${0.6 + glow * 0.4})`); ug.addColorStop(1, `rgba(170,100,70,${0.8 + glow * 0.2})`);
  ctx.fillStyle = "#1a1418"; ctx.fillRect(1116, 327, 178, 19);
  ctx.fillStyle = ug; ctx.fillRect(1117, 328, 176, 17);
  ctx.fillStyle = "rgba(20,12,16,.55)";
  for (let x = 1146; x < 1290; x += 30) ctx.fillRect(x, 328, 1.6, 17);
  ctx.fillStyle = "#f6ecde"; ctx.fillRect(1094, 316, 222, 7);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(1094, 323, 222, 2.5);
  // glass balustrade
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
  ctx.strokeRect(1104, 337, 12, 13);
  // pool
  const pg = ctx.createLinearGradient(0, g, 0, g + 12);
  pg.addColorStop(0, "#9fe3ea"); pg.addColorStop(1, "#2c7b94");
  ctx.fillStyle = "#f1e5d2"; ctx.fillRect(1000, g, 310, 3);
  ctx.fillStyle = pg; ctx.fillRect(1010, g + 3, 250, 9);
  ctx.fillStyle = `rgba(255,214,150,${0.35 + glow * 0.4})`;
  for (let i = 0; i < 6; i++) ctx.fillRect(1050 + i * 39, g + 4, 24, 5 + 1.5 * Math.sin(t * 2 + i));
}

export function createSceneRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let W = 1, H = 1, dpr = 1;
  const r = rng(7);
  const fish = Array.from({ length: 84 }, () => {
    const layer = r();
    return { x: r(), y: 0.14 + r() * 0.7, s: 4 + layer * 13, v: (0.5 + r()) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, c: Math.floor(r() * 5), layer };
  });
  const snow = Array.from({ length: 110 }, () => ({ x: r(), y: r(), s: 0.6 + r() * 1.8, v: 0.2 + r() * 0.6 }));
  const bubbles = Array.from({ length: 22 }, () => ({ x: r(), o: r(), s: 2 + r() * 6, v: 28 + r() * 42, w: r() * 6 }));
  const fishCols = [[255, 148, 52], [240, 76, 62], [255, 214, 70], [96, 166, 255], [240, 248, 255]];
  const corals = Array.from({ length: 9 }, () => ({ x: r(), a: r(), s: 0.7 + r() * 0.8, c: r() < 0.6 ? [226, 98, 58] : [214, 160, 76] }));

  const resize = () => { ({ w: W, h: H, dpr } = fitCanvas(canvas, 1.5)); };

  /* world-space (1600×900) above-water drawing */
  const drawWorld = (p, t) => {
    const k = Math.max(W / 1600, H / 900);
    const s1 = easeOut(ss(0, 0.27, p)), s2 = ss(0.27, 0.5, p), s3 = ss(0.5, 0.64, p);
    let fx = lerp(1165, 860, s1), fy = lerp(352, 440, s1), Z = lerp(3.5, 1.0, s1);
    fx = lerp(fx, 900, s2); fy = lerp(fy, 470, s2); Z = lerp(Z, 1.14, s2);
    const dive = s3 * s3;
    fx = lerp(fx, 860, dive); fy = lerp(fy, 930, dive); Z = lerp(Z, 2.3, dive);
    ctx.setTransform(k * Z, 0, 0, k * Z, W / 2 - fx * k * Z, H / 2 - fy * k * Z);
    const glow = 1 - 0.35 * ss(0.15, 0.5, p);

    // sky
    let g = ctx.createLinearGradient(0, -1600, 0, 430);
    g.addColorStop(0, "#14183c"); g.addColorStop(0.5, "#3d2f66"); g.addColorStop(0.78, "#b85a74"); g.addColorStop(0.93, "#ff9a62"); g.addColorStop(1, "#ffd08a");
    ctx.fillStyle = g; ctx.fillRect(-3000, -1600, 7600, 2030);
    // clouds
    for (let i = 0; i < 9; i++) {
      const cx = ((i * 331 + t * (3 + i)) % 2400) - 400, cy = 150 + (i % 4) * 52;
      ctx.fillStyle = `rgba(255,${150 + i * 6},${130 - i * 4},${0.12 + (i % 3) * 0.04})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, 190 + i * 18, 9 + (i % 3) * 4, 0, 0, 7); ctx.fill();
    }
    // sun
    ctx.globalCompositeOperation = "lighter";
    g = ctx.createRadialGradient(860, 420, 0, 860, 420, 720);
    g.addColorStop(0, "rgba(255,196,110,.75)"); g.addColorStop(0.2, "rgba(255,150,80,.32)"); g.addColorStop(1, "rgba(255,120,60,0)");
    ctx.fillStyle = g; ctx.fillRect(-300, -300, 2300, 1000);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fff1cd"; ctx.beginPath(); ctx.arc(860, 416, 44, 0, 7); ctx.fill();
    // ridge (kept right of the sun so the disc stays visible)
    const ridge = () => { ctx.beginPath(); ctx.moveTo(960, 436); ctx.lineTo(1040, 392); ctx.lineTo(1240, 318); ctx.lineTo(1600, 258); ctx.lineTo(3600, 258); ctx.lineTo(3600, 440); ctx.lineTo(960, 440); ctx.closePath(); };
    ctx.fillStyle = "#4b3b63"; ridge(); ctx.fill();
    g = ctx.createLinearGradient(0, 258, 0, 432); g.addColorStop(0, "rgba(255,160,110,0)"); g.addColorStop(1, "rgba(255,170,110,.45)");
    ctx.fillStyle = g; ridge(); ctx.fill();
    // far houses on ridge
    ctx.fillStyle = "rgba(255,214,150,.8)";
    for (let i = 0; i < 12; i++) ctx.fillRect(1180 + i * 34 + (i % 3) * 6, 392 - i * 3.2 + 2, 7, 2);

    // sea
    g = ctx.createLinearGradient(0, 430, 0, 1300);
    g.addColorStop(0, "#f2a272"); g.addColorStop(0.06, "#a95f7a"); g.addColorStop(0.22, "#33396b"); g.addColorStop(0.5, "#14336a"); g.addColorStop(1, "#0a2a52");
    ctx.fillStyle = g; ctx.fillRect(-3000, 430, 7600, 900);
    // glitter
    ctx.fillStyle = "#ffe2a8";
    for (let i = 0; i < 70; i++) {
      const y = 433 + i * i * 0.1 + i * 2, w = 26 + i * 6.5, x = 860 + Math.sin(i * 12.9) * (20 + i * 2.2) - w / 2;
      ctx.globalAlpha = Math.max(0, 0.7 - i / 90) * (0.45 + 0.55 * Math.sin(t * 2.2 + i * 1.7));
      ctx.fillRect(x, y, w, 1.4 + i * 0.045);
    }
    // wave lines
    ctx.strokeStyle = "#ffd6a0"; ctx.lineWidth = 1;
    for (let i = 0; i < 34; i++) {
      const y = 440 + i * i * 0.42 + i * 4, x = ((i * 97 + t * 14 * (1 + i / 20)) % 2600) - 500;
      ctx.globalAlpha = 0.05 + i * 0.002; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 160 + i * 6, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // cliff
    g = ctx.createLinearGradient(0, 380, 0, 700);
    g.addColorStop(0, "#3a2a33"); g.addColorStop(1, "#120d14");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(800, 520); ctx.lineTo(850, 474); ctx.lineTo(900, 440); ctx.lineTo(960, 414); ctx.lineTo(1010, 399);
    ctx.lineTo(1050, 392); ctx.lineTo(3600, 386); ctx.lineTo(3600, 900); ctx.lineTo(1260, 760); ctx.lineTo(1080, 660); ctx.lineTo(940, 580); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,120,.65)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(850, 474); ctx.lineTo(900, 440); ctx.lineTo(960, 414); ctx.lineTo(1010, 399); ctx.lineTo(1050, 392); ctx.lineTo(1400, 388); ctx.stroke();
    // foam
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 26; i++) {
      const a = i / 25, fxp = lerp(800, 1090, a) + Math.sin(t * 1.3 + i) * 4, fyp = lerp(522, 664, a);
      ctx.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.7 + i * 2) ** 2;
      ctx.beginPath(); ctx.ellipse(fxp, fyp, 9 + (i % 4) * 4, 2.4, -0.45, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // shrubs + palms on plateau
    ctx.fillStyle = "#1a1620";
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(1000 + i * 30, 392, 15 + (i % 3) * 5, 8 + (i % 4) * 2, 0, Math.PI, 0); ctx.fill(); }
    drawVilla(ctx, glow, t);
    const sw = Math.sin(t * 0.8) * 0.05;
    palm(ctx, 990, 396, 70, -6, sw, "#171220");
    palm(ctx, 1338, 392, 82, 10, sw, "#171220");
    palm(ctx, 1372, 390, 62, -8, sw * 1.2, "#120e19");
    palm(ctx, 1450, 388, 70, 8, sw, "#171220");
  };

  const drawUnder = (p, t, alpha) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const k = Math.max(W / 1600, H / 900);
    const depth = ss(0.56, 1, p), reef = ss(0.6, 0.92, p);
    ctx.globalAlpha = alpha;
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mixc([70, 190, 214], [20, 110, 150], depth));
    g.addColorStop(0.45, mixc([16, 116, 168], [8, 66, 110], depth));
    g.addColorStop(1, mixc([6, 56, 104], [4, 24, 48], depth));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // god-rays
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i++) {
      const x = W * (i / 8) + Math.sin(t * 0.25 + i * 1.7) * W * 0.03, top = (14 + (i % 3) * 8) * k, bot = (150 + (i % 4) * 50) * k, lean = W * 0.16;
      const rg = ctx.createLinearGradient(x, 0, x + lean, H * 0.95);
      const a = (0.2 - depth * 0.12) * (0.55 + 0.45 * Math.sin(t * 0.6 + i));
      rg.addColorStop(0, `rgba(200,246,255,${a})`); rg.addColorStop(1, "rgba(200,246,255,0)");
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(x - top, 0); ctx.lineTo(x + top, 0); ctx.lineTo(x + lean + bot, H * 0.95); ctx.lineTo(x + lean - bot, H * 0.95); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";

    // surface seen from below (rises out of frame as we descend)
    const sy = H * (0.2 - 1.4 * ss(0.6, 0.8, p));
    if (sy > -H * 0.1) {
      const sg = ctx.createLinearGradient(0, sy - 120 * k, 0, sy + 60 * k);
      sg.addColorStop(0, "rgba(255,236,196,.95)"); sg.addColorStop(0.7, "rgba(255,214,150,.45)"); sg.addColorStop(1, "rgba(255,214,150,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, sy);
      for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, sy + Math.sin(x * 0.012 + t * 1.6) * 9 * k + Math.sin(x * 0.03 - t) * 4 * k);
      ctx.fill();
    }

    // reef (three parallax layers)
    const layers = [
      { f: 0.55, c: [10, 70, 110], hz: 0.5, amp: 0.22, off: 0 },
      { f: 0.75, c: [8, 54, 92], hz: 0.62, amp: 0.2, off: 3 },
      { f: 1.0, c: [4, 30, 56], hz: 0.78, amp: 0.2, off: 7 }
    ];
    layers.forEach((L, li) => {
      const base = H * (1.1 - (1.1 - L.hz) * reef) + (1 - reef) * 0;
      ctx.fillStyle = mixc(L.c, [3, 16, 30], depth * 0.5);
      ctx.beginPath(); ctx.moveTo(0, H + 4);
      for (let x = 0; x <= W + 24; x += 24) {
        const n = Math.sin(x * 0.004 + L.off) * 0.5 + Math.sin(x * 0.011 + L.off * 2) * 0.3 + Math.sin(x * 0.027 + L.off) * 0.15;
        ctx.lineTo(x, base - (n + 0.8) * H * L.amp * 0.5 - (p - 0.6) * 20 * L.f * k);
      }
      ctx.lineTo(W + 24, H + 4); ctx.fill();
    });
    // coral accents on foreground layer
    ctx.lineCap = "round";
    corals.forEach((c) => {
      const x = c.x * W, y = H * (1.12 - 0.34 * reef) + c.a * H * 0.06;
      ctx.strokeStyle = `rgba(${c.c[0]},${c.c[1]},${c.c[2]},${0.85 - depth * 0.35})`;
      const branch = (bx, by, len, ang, d) => {
        if (d === 0) return;
        const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
        ctx.lineWidth = d * 1.6 * k; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
        const sw = Math.sin(t * 0.7 + bx * 0.01) * 0.05;
        branch(ex, ey, len * 0.72, ang - 0.5 + sw, d - 1); branch(ex, ey, len * 0.72, ang + 0.5 + sw, d - 1);
      };
      branch(x, y, 46 * k * c.s, -Math.PI / 2, 5);
    });

    // fish
    fish.forEach((f) => {
      const lf = 0.35 + f.layer * 0.65;
      const x = ((f.x + t * 0.012 * f.v * (0.4 + f.layer) + p * 0.12 * (f.v > 0 ? -1 : 1) * lf) % 1.3 + 1.3) % 1.3;
      const px = x * W - W * 0.15, py = f.y * H + Math.sin(t * 0.8 + f.ph) * 12 * k;
      const s = f.s * k * lf * 1.1, c = fishCols[f.c], dir = f.v > 0 ? 1 : -1;
      ctx.globalAlpha = alpha * (0.35 + f.layer * 0.6) * (1 - depth * 0.35);
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.beginPath(); ctx.ellipse(px, py, s * 1.6, s * 0.7, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - dir * s * 1.4, py); ctx.lineTo(px - dir * s * 2.6, py - s * 0.8 + Math.sin(t * 6 + f.ph) * s * 0.3); ctx.lineTo(px - dir * s * 2.6, py + s * 0.8 + Math.sin(t * 6 + f.ph) * s * 0.3); ctx.fill();
      ctx.fillStyle = "#04121f"; ctx.beginPath(); ctx.arc(px + dir * s * 0.9, py - s * 0.12, Math.max(0.6, s * 0.12), 0, 7); ctx.fill();
    });
    ctx.globalAlpha = alpha;

    // marine snow + bubbles
    ctx.fillStyle = "rgba(210,240,255,.55)";
    snow.forEach((s) => {
      const y = ((s.y + t * 0.01 * s.v + p * 0.25) % 1) * H, x = (s.x + Math.sin(t * 0.3 + s.y * 9) * 0.01) * W;
      ctx.globalAlpha = alpha * 0.4; ctx.fillRect(x, y, s.s * k, s.s * k);
    });
    ctx.globalAlpha = alpha * 0.7; ctx.strokeStyle = "rgba(235,250,255,.6)"; ctx.lineWidth = 1;
    bubbles.forEach((b) => {
      const y = H - (((t * b.v + b.o * H * 1.4) % (H * 1.1))) , x = b.x * W + Math.sin(t * 1.4 + b.w) * 10 * k;
      ctx.beginPath(); ctx.arc(x, y, b.s * k, 0, 7); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // depth tint → charcoal at the end of the stage
    ctx.fillStyle = `rgba(2,12,26,${0.5 * depth})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(16,17,15,${ss(0.9, 1, p)})`; ctx.fillRect(0, 0, W, H);
  };

  const drawDrone = (p, t) => {
    const k = Math.max(W / 1600, H / 900);
    const a = ss(0.27, 0.33, p) * (1 - ss(0.46, 0.52, p)), m = ss(0.27, 0.5, p);
    if (a <= 0.01) return;
    const x = W * lerp(1.08, 0.26, m), y = H * (0.2 + 0.05 * Math.sin(m * 5) + 0.015 * Math.sin(t * 2)), s = k * lerp(120, 70, m);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.04 - 0.08); ctx.globalAlpha = a;
    ctx.fillStyle = "#0d0a12"; ctx.strokeStyle = "#0d0a12"; ctx.lineWidth = s * 0.06; ctx.lineCap = "round";
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.45, s * 0.16, 0, 0, 7); ctx.fill();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
      const ax = dx * s * 1.05, ay = dy * s * 0.28;
      ctx.beginPath(); ctx.moveTo(dx * s * 0.3, 0); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ax, ay - s * 0.05, s * 0.5, s * 0.05, 0, 0, 7); ctx.globalAlpha = a * 0.55; ctx.fill(); ctx.globalAlpha = a;
    });
    ctx.beginPath(); ctx.arc(0, s * 0.22, s * 0.12, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,120,80,.9)"; ctx.beginPath(); ctx.arc(-s * 0.3, s * 0.04, s * 0.025, 0, 7); ctx.fill();
    ctx.restore();
  };

  const drawFramePalms = (p, t) => {
    const a = 1 - ss(0.06, 0.24, p);
    if (a <= 0.01) return;
    const k = Math.max(W / 1600, H / 900);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
    const sw = Math.sin(t * 0.7) * 0.04;
    palm(ctx, W * 0.03, H * 1.05, H * 0.95, W * 0.11, sw, "#0d0912");
    palm(ctx, W * 0.99, H * 1.05, H * 0.8, -W * 0.08, -sw, "#0d0912");
    ctx.globalAlpha = 1; void k;
  };

  return {
    resize,
    render(p, t) {
      p = clamp(p);
      const under = ss(0.555, 0.6, p);
      drawWorld(p, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawDrone(p, t);
      drawFramePalms(p, t);
      if (under > 0) {
        drawUnder(p, t, under);
        // bright waterline as we break the surface
        const fl = Math.sin(clamp((p - 0.535) / 0.075) * Math.PI);
        if (fl > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,236,196,${0.82 * fl})`; ctx.fillRect(0, 0, W, H); }
      }
      ctx.globalAlpha = 1;
      void dpr;
    },
    dispose() {}
  };
}
