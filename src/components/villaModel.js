import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
  Photoreal procedural model of the Aurelia cliffside villa.
  Units are metres. +Y up, +Z faces the ocean-side front.
  Call applyRealisticRendering(renderer, scene) once, and
  root.userData.update(timeSeconds) every frame for moving water.
*/

const TAU = Math.PI * 2;
const mulberry = (seed) => {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const hash2 = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const noise3 = (x, y, z) =>
  (Math.sin(x * 1.3 + Math.sin(y * 1.7)) * Math.cos(z * 1.1 + Math.sin(x * 0.9)) +
    Math.sin(y * 2.1 + z * 0.7 + Math.cos(x * 1.9)) * 0.5) / 1.5;

/* ───────── procedural texture toolkit ───────── */
function fbm(size, seed, base = 4, oct = 5) {
  const rand = mulberry(seed);
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i++) grid[i] = rand();
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n, iy = Math.floor(gy), fy = sm(gy - iy);
      const y0 = iy % n, y1 = (iy + 1) % n;
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n, ix = Math.floor(gx), fx = sm(gx - ix);
        const x0 = ix % n, x1 = (ix + 1) % n;
        const top = lerp(grid[y0 * n + x0], grid[y0 * n + x1], fx);
        const bot = lerp(grid[y1 * n + x0], grid[y1 * n + x1], fx);
        out[y * size + x] += lerp(top, bot, fy) * amp;
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function finishTex(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  return finishTex(c, srgb);
}
function pixelTex(size, fn, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const img = g.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const px = fn(x, y, i);
    d[i * 4] = px[0]; d[i * 4 + 1] = px[1]; d[i * 4 + 2] = px[2]; d[i * 4 + 3] = px[3] ?? 255;
  }
  g.putImageData(img, 0, 0);
  return finishTex(c, srgb);
}
const normalFrom = (h, size, strength) => pixelTex(size, (x, y) => {
  const l = h[y * size + ((x - 1 + size) % size)], r = h[y * size + ((x + 1) % size)];
  const u = h[((y - 1 + size) % size) * size + x], dn = h[((y + 1) % size) * size + x];
  const nx = (l - r) * strength, ny = (dn - u) * strength, len = Math.hypot(nx, ny, 1);
  return [(nx / len * 0.5 + 0.5) * 255, (ny / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255];
}, false);
const roughFrom = (h, size, lo, hi) => pixelTex(size, (x, y, i) => {
  const v = (lo + (hi - lo) * h[i]) * 255; return [v, v, v];
}, false);

function surface(seed, { size = 256, base = 4, oct = 5, shape = (h) => h, color, normal = 8, rough = [0.7, 0.95] }) {
  const raw = fbm(size, seed, base, oct);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    h[i] = Math.min(1, Math.max(0, shape(raw[i], x, y, size)));
  }
  return {
    map: pixelTex(size, (x, y, i) => color(h[i], x, y, raw[i])),
    normalMap: normalFrom(h, size, normal),
    roughnessMap: roughFrom(h, size, rough[0], rough[1])
  };
}
function tile(set, rx, ry) {
  const o = {};
  Object.keys(set).forEach((k) => { const t = set[k].clone(); t.needsUpdate = true; t.repeat.set(rx, ry); o[k] = t; });
  return o;
}

function teakSet() {
  const size = 256, rows = 8, rowH = size / rows;
  const rand = mulberry(11);
  const h = fbm(size, 11, 4, 5);
  const tones = Array.from({ length: rows }, () => 0.82 + rand() * 0.3);
  const seams = Array.from({ length: rows }, () => rand() * size);
  const col = new Array(size * size), hh = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, r = Math.floor(y / rowH), local = y % rowH;
    const groove = local < 2 || Math.abs(x - seams[r]) < 1.5;
    const grain = 0.5 + 0.5 * Math.sin(y * 0.8 + h[i] * 34 + r * 7);
    let c = shade([156, 100, 60], tones[r] * (0.8 + 0.2 * grain) * (0.94 + 0.12 * hash2(x, y)));
    if (groove) c = shade(c, 0.3);
    col[i] = c; hh[i] = groove ? 0 : 0.6 + 0.12 * grain;
  }
  return {
    map: pixelTex(size, (x, y, i) => col[i]),
    normalMap: normalFrom(hh, size, 10),
    roughnessMap: roughFrom(hh, size, 0.85, 0.55)
  };
}

function poolTileTexture() {
  return canvasTex(256, 256, (g, s) => {
    const rand = mulberry(37);
    for (let y = 0; y < s; y += 16) for (let x = 0; x < s; x += 16) {
      const v = 0.92 + rand() * 0.12;
      g.fillStyle = `rgb(${Math.round(92 * v)},${Math.round(186 * v)},${Math.round(198 * v)})`;
      g.fillRect(x, y, 16, 16);
    }
    g.strokeStyle = "rgba(235,250,250,0.35)"; g.lineWidth = 1;
    for (let i = 0; i <= s; i += 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
    }
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = "rgba(200,255,250,0.22)"; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.ellipse(rand() * s, rand() * s, 8 + rand() * 18, 4 + rand() * 10, rand() * 3, 0, TAU);
      g.stroke();
    }
  });
}

function interiorTexture() {
  return canvasTex(512, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f3d2a0"); bg.addColorStop(0.45, "#b9875a"); bg.addColorStop(1, "#4a3020");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,236,196,0.95)"; g.fillRect(0, 6, w, 5);            // ceiling cove
    const rand = mulberry(91);
    for (let i = 0; i < 6; i++) {                                               // lamp pools
      const x = 40 + i * 85 + rand() * 20, y = 60 + rand() * 40;
      const rg = g.createRadialGradient(x, y, 0, x, y, 70);
      rg.addColorStop(0, "rgba(255,226,170,0.85)"); rg.addColorStop(1, "rgba(255,200,130,0)");
      g.fillStyle = rg; g.fillRect(x - 70, y - 70, 140, 140);
    }
    g.fillStyle = "rgba(60,44,34,0.55)";                                         // art frames
    for (let i = 0; i < 4; i++) g.fillRect(50 + i * 120, 70, 50 + rand() * 20, 36);
    g.fillStyle = "#2c211b";                                                     // sofas & tables
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 128 + rand() * 30;
      g.fillRect(x, h - 70, 90, 34); g.fillRect(x, h - 86, 90, 18);
      g.fillRect(x + 100, h - 52, 22, 16);
    }
    g.fillStyle = "#1f2a18";                                                     // plants
    for (let i = 0; i < 5; i++) {
      const x = 10 + i * 110 + rand() * 40;
      g.beginPath(); g.ellipse(x, h - 100, 14, 40, 0, 0, TAU); g.fill();
    }
  });
}

function frondTexture() {
  return canvasTex(128, 512, (g, w, h) => {
    const rand = mulberry(77);
    g.clearRect(0, 0, w, h);
    g.lineCap = "round";
    for (let i = 0; i < 52; i++) {
      const t = i / 52, y = h - 10 - t * (h - 20);
      const L = 58 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95));
      [-1, 1].forEach((s) => {
        const c = mix([52, 84, 36], [104, 128, 56], rand());
        const dry = rand() < 0.08 ? 0.6 : 0;
        const fc = mix(c, [150, 130, 70], dry);
        g.strokeStyle = `rgb(${fc.map(Math.round).join(",")})`;
        g.lineWidth = 5 * (1 - t * 0.55);
        g.beginPath(); g.moveTo(64, y);
        g.quadraticCurveTo(64 + s * L * 0.5, y - L * 0.12, 64 + s * L, y - L * 0.5);
        g.stroke();
      });
    }
    g.strokeStyle = "#857a46"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, h); g.lineTo(64, 6); g.stroke();
  });
}

function trunkTexture() {
  return canvasTex(64, 256, (g, w, h) => {
    const rand = mulberry(5);
    g.fillStyle = "#7f6c58"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${rand() > 0.5 ? "160,140,115" : "60,48,38"},${0.15 + rand() * 0.2})`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 4 + rand() * 10);
    }
    for (let y = 0; y < h; y += 10 + rand() * 6) {
      g.fillStyle = "rgba(42,32,24,0.55)"; g.fillRect(0, y, w, 2 + rand() * 2);
    }
  });
}

/* ───────── rendering setup: tone mapping, sunset reflections, soft sun ───────── */
export function applyRealisticRendering(renderer, scene, { exposure = 1.05 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sky = canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#1c2850"); gr.addColorStop(0.3, "#46507e");
    gr.addColorStop(0.43, "#c78278"); gr.addColorStop(0.49, "#ffc488");
    gr.addColorStop(0.5, "#ffdcaa"); gr.addColorStop(0.53, "#3e5c78");
    gr.addColorStop(1, "#0a1828");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(700, 245, 0, 700, 245, 160);
    sun.addColorStop(0, "rgba(255,248,225,1)"); sun.addColorStop(0.15, "rgba(255,214,160,0.8)");
    sun.addColorStop(1, "rgba(255,170,110,0)");
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
  });
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(sky).texture;
  scene.environment = env;
  sky.dispose(); pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xc4d6f5, 0x5a4a38, 0.35);
  const sun = new THREE.DirectionalLight(0xffd0a0, 2.6);
  sun.position.set(-18, 22, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(hemi, sun, sun.target);
  return { sun, hemi, dispose: () => { env.dispose(); scene.remove(hemi, sun, sun.target); } };
}

/* ───────── organic geometry ───────── */
function blobGeometry(seed, detail = 3, amp = 0.22) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const r = mulberry(seed), o = [r() * 20, r() * 20, r() * 20];
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = noise3(x * 1.7 + o[0], y * 1.7 + o[1], z * 1.7 + o[2]) * amp +
      noise3(x * 4.3 + o[1], y * 4.3 + o[2], z * 4.3 + o[0]) * amp * 0.35;
    const k = 1 + n;
    x *= k; y *= k; z *= k;
    if (y < -0.25) y = -0.25 + (y + 0.25) * 0.4;   // settle flat on the ground
    p.setXYZ(i, x, y, z);
    uv[i * 2] = (x + z) * 0.5; uv[i * 2 + 1] = y * 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function buildVillaModel() {
  const root = new THREE.Group();
  const occluders = [];
  const rand = mulberry(7);
  const G = 1.85;

  /* ───────── surfaces ───────── */
  const S = {
    stucco: surface(3, { base: 16, oct: 4, color: (h) => shade([240, 236, 227], 0.94 + 0.07 * h), normal: 4, rough: [0.8, 0.94] }),
    travertine: surface(17, {
      shape: (h, x, y, s) => h * 0.7 + 0.3 * (0.5 + 0.5 * Math.sin((y / s) * TAU * 7 + h * 9)),
      color: (h, x, y, raw) => { const c = mix([198, 180, 150], [234, 222, 200], h); return raw < 0.32 ? shade(c, 0.84) : c; },
      normal: 7, rough: [0.45, 0.75]
    }),
    limestone: surface(29, {
      oct: 6,
      shape: (h, x, y, s) => h * 0.75 + 0.25 * (0.5 + 0.5 * Math.sin((y / s) * TAU * 10 + h * 8)),
      color: (h, x, y) => shade(mix([98, 86, 72], [196, 178, 150], h), 0.92 + 0.12 * hash2(x, y)),
      normal: 22, rough: [0.78, 1]
    }),
    grass: surface(41, {
      base: 32, oct: 4,
      color: (h, x, y) => shade(mix([44, 68, 30], [108, 130, 60], h), 0.8 + 0.35 * hash2(x, y)),
      normal: 10, rough: [0.88, 1]
    }),
    sand: surface(47, { base: 32, oct: 3, color: (h, x, y) => shade([214, 198, 168], 0.9 + 0.12 * h + 0.06 * hash2(x, y)), normal: 5, rough: [0.85, 1] })
  };
  const TEAK = teakSet();
  const waterH = fbm(256, 61, 8, 4);
  const waterN = normalFrom(waterH, 256, 14);
  const foamH = fbm(256, 67, 8, 5);
  const foamTex = pixelTex(256, (x, y, i) => {
    const v = foamH[i]; return [255, 255, 255, v > 0.52 ? Math.min(255, (v - 0.52) * 1400) : 0];
  });

  const pbr = (set, rx, ry, extra = {}) => {
    const t = tile(set, rx, ry);
    return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, ...extra });
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const interiorTex = interiorTexture();
  const frondTex = frondTexture();
  const trunkTex = trunkTexture();
  const poolN = waterN.clone(); poolN.needsUpdate = true; poolN.repeat.set(2, 1);
  const oceanN = waterN.clone(); oceanN.needsUpdate = true; oceanN.repeat.set(30, 30);
  const poolMap = poolTileTexture(); poolMap.repeat.set(3, 2);

  const M = {
    stucco: pbr(S.stucco, 2, 1),
    slab: pbr(S.stucco, 4, 1, { color: 0xf1ece2 }),
    travertine: pbr(S.travertine, 1, 1),
    cedar: std({ map: tile(TEAK, 0.4, 1).map, color: 0xd09a6a, roughness: 0.7 }),
    teakDark: std({ color: 0x5a3a22, roughness: 0.8 }),
    frame: std({ color: 0x222428, roughness: 0.35, metalness: 0.7 }),
    brass: std({ color: 0xc9a467, roughness: 0.3, metalness: 1 }),
    stone: pbr(S.limestone, 0.2, 0.2),
    cliffLower: pbr(S.limestone, 0.25, 0.25, { color: 0x8a7a68 }),
    rock: pbr(S.limestone, 1, 1, { color: 0xd8d0c4 }),
    rockWarm: pbr(S.limestone, 1, 1, { color: 0xe8d6bc }),
    grass: pbr(S.grass, 0.25, 0.25),
    sand: pbr(S.sand, 0.3, 0.3),
    marble: std({ color: 0xeee8de, roughness: 0.18 }),
    water: new THREE.MeshPhysicalMaterial({
      map: poolMap, normalMap: poolN, normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
      emissive: 0x0b6f80, emissiveIntensity: 0.12, envMapIntensity: 1.4
    }),
    waterfall: new THREE.MeshPhysicalMaterial({
      color: 0xbdf2f6, roughness: 0.05, normalMap: poolN, transparent: true, opacity: 0.55,
      emissive: 0x1a8ea0, emissiveIntensity: 0.15, depthWrite: false
    }),
    ocean: new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.06, metalness: 0, normalMap: oceanN,
      normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 1, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.94, envMapIntensity: 1.3
    }),
    foam: std({ map: foamTex, transparent: true, depthWrite: false, roughness: 0.7 }),
    interior: std({ map: interiorTex, emissiveMap: interiorTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.9 }),
    led: std({ color: 0xffe2b0, emissive: 0xffc07a, emissiveIntensity: 2.2, roughness: 0.3 }),
    poolLight: std({ color: 0xd8ffff, emissive: 0x7ff2ff, emissiveIntensity: 2, roughness: 0.2 }),
    fire: std({ color: 0xff8b2e, emissive: 0xff6a1c, emissiveIntensity: 2.4, roughness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xb8d4dc, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.2,
      envMapIntensity: 1.8, clearcoat: 1, depthWrite: false
    }),
    rail: new THREE.MeshPhysicalMaterial({
      color: 0xd2e6ea, roughness: 0.02, transparent: true, opacity: 0.18, envMapIntensity: 1.6, depthWrite: false
    }),
    coral: std({ color: 0xc8735e, roughness: 0.85 }),
    turquoise: std({ color: 0x4f9a98, roughness: 0.85 }),
    cream: std({ color: 0xeee6d6, roughness: 0.9 }),
    leaf: std({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65 }),
    trunk: std({ map: trunkTex, roughness: 0.95 }),
    shrub: pbr(S.grass, 1.5, 1.5, { color: 0xb4c4a0 }),
    flowerPink: std({ color: 0xc2306f, roughness: 0.7 }),
    flowerCoral: std({ color: 0xd9563c, roughness: 0.7 }),
    flowerGold: std({ color: 0xe3a82e, roughness: 0.7 })
  };
  const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex, alphaTest: 0.45 });

  /* ───────── helpers ───────── */
  const add = (mesh, { cast = true, receive = true, occ = true } = {}) => {
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    if (occ) occluders.push(mesh);
    root.add(mesh);
    return mesh;
  };
  const box = (w, h, d, x, y, z, mat, opts) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return add(m, opts);
  };
  const deck = (w, d, x, y, z, thick = 0.22) => {
    const t = tile(TEAK, Math.max(1, w / 2.4), Math.max(1, d / 1.6));
    const top = std({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap });
    const s = M.teakDark;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [s, s, top, s, s, s]);
    m.position.set(x, y, z);
    return add(m);
  };
  const glazing = (width, height, cx, cy, cz, rotY = 0, bays = 5) => {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz); g.rotation.y = rotY;
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.06), M.interior);
    back.position.z = -0.25;
    g.add(back);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.03), M.glass);
    pane.position.z = 0.1; pane.renderOrder = 2;
    g.add(pane);
    for (let i = 0; i <= bays; i++) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.06, height + 0.06, 0.12), M.frame);
      mull.position.set(-width / 2 + (i * width) / bays, 0, 0.1);
      mull.castShadow = true;
      g.add(mull);
    }
    [-1, 1].forEach((s) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, 0.12), M.frame);
      rail.position.set(0, (s * height) / 2, 0.1);
      g.add(rail);
    });
    root.add(g);
    return g;
  };
  const louvers = (width, height, cx, cy, cz, rotY = 0, count = 9) => {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz); g.rotation.y = rotY;
    for (let i = 0; i < count; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, 0.2), M.cedar);
      slat.position.set(-width / 2 + (i / (count - 1)) * width, 0, 0);
      slat.castShadow = slat.receiveShadow = true;
      g.add(slat);
    }
    root.add(g);
  };
  const railing = (len, x, y, z, rotY = 0, h = 1.05) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.03), M.rail);
    m.position.set(x, y + h / 2, z); m.rotation.y = rotY; m.renderOrder = 2;
    root.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.07), M.brass);
    cap.position.set(x, y + h, z); cap.rotation.y = rotY;
    root.add(cap);
  };
  const lounger = (x, y, z, rotY = 0, cushionMat = M.cream, pillowMat = M.coral) => {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    const parts = [
      [new THREE.BoxGeometry(0.76, 0.1, 1.9), M.cedar, [0, 0.14, 0], 0],
      [new THREE.BoxGeometry(0.68, 0.1, 1.82), cushionMat, [0, 0.24, 0], 0],
      [new THREE.BoxGeometry(0.68, 0.1, 0.72), cushionMat, [0, 0.48, -0.74], -0.55],
      [new THREE.BoxGeometry(0.46, 0.08, 0.26), pillowMat, [0, 0.59, -0.82], -0.55]
    ];
    parts.forEach(([geo, mat, pos, rx]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos); m.rotation.x = rx;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    root.add(g);
  };
  const parasol = (x, y, z, canopyMat = M.cream) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.35, 10), M.brass);
    pole.position.y = 1.18;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.42, 16, 1, true), canopyMat);
    canopy.position.y = 2.32; canopy.castShadow = true;
    canopy.material.side = THREE.DoubleSide;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), M.brass);
    finial.position.y = 2.55;
    g.add(pole, canopy, finial);
    root.add(g);
  };

  /* ───────── cliff island ───────── */
  const RX = 15.8, RZ = 11.8;
  const outline = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * TAU;
    const k = 1 + Math.sin(a * 3 + 1.3) * 0.035 + Math.sin(a * 7 + 0.4) * 0.025 + (rand() - 0.5) * 0.03;
    outline.push(new THREE.Vector2(Math.cos(a) * RX * k, Math.sin(a) * RZ * k));
  }
  const shape = new THREE.Shape(outline);
  const roughen = (geo, amp) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + (noise3(x * 0.5, y * 0.5, z * 1.6) + noise3(x * 1.6, y * 1.6, z * 3.1) * 0.4) * amp;
      p.setX(i, x * n); p.setY(i, y * n);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const lowerCliff = new THREE.Mesh(
    roughen(new THREE.ExtrudeGeometry(shape, { depth: 0.7, steps: 3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.55, bevelSegments: 3 }), 0.035),
    M.cliffLower
  );
  lowerCliff.rotation.x = -Math.PI / 2;
  lowerCliff.scale.set(1.04, 1.04, 1);
  add(lowerCliff, { occ: false });

  // top of this plinth is exactly G, which stops the old brown z-fighting
  const plinth = new THREE.Mesh(
    roughen(new THREE.ExtrudeGeometry(shape, { depth: 1.39, steps: 6, bevelEnabled: true, bevelThickness: 0.26, bevelSize: 0.36, bevelSegments: 3 }), 0.025),
    M.stone
  );
  plinth.rotation.x = -Math.PI / 2;
  plinth.position.y = 0.2;
  add(plinth, { occ: false });

  // ocean: turquoise shallows fading to deep navy
  const oceanGeo = new THREE.RingGeometry(0.5, 90, 160, 48);
  {
    const p = oceanGeo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    const shallow = new THREE.Color().setRGB(0.25, 0.74, 0.76, THREE.SRGBColorSpace);
    const mid = new THREE.Color().setRGB(0.07, 0.43, 0.56, THREE.SRGBColorSpace);
    const deep = new THREE.Color().setRGB(0.03, 0.17, 0.3, THREE.SRGBColorSpace);
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getY(i) / 0.75);
      if (r < 24) c.copy(shallow).lerp(mid, Math.max(0, (r - 16) / 8));
      else c.copy(mid).lerp(deep, Math.min(1, (r - 24) / 30));
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    oceanGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  }
  const ocean = new THREE.Mesh(oceanGeo, M.ocean);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = 0.06;
  ocean.receiveShadow = true;
  root.add(ocean);

  const foamTile = M.foam.map; foamTile.repeat.set(6, 6);
  const foam = new THREE.Mesh(new THREE.RingGeometry(16.4, 18.6, 128, 2), M.foam);
  foam.rotation.x = -Math.PI / 2;
  foam.scale.set(1, 0.76, 1);
  foam.position.y = 0.1;
  root.add(foam);

  // lawn across the cliff top + travertine terrace around the house
  const lawn = new THREE.Mesh(new THREE.ShapeGeometry(shape), M.grass);
  lawn.rotation.x = -Math.PI / 2;
  lawn.scale.set(0.98, 0.98, 1);
  lawn.position.y = G + 0.02;
  lawn.receiveShadow = true;
  root.add(lawn);
  const paving = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.04, 14.4), pbr(S.travertine, 10, 7));
  paving.position.set(-2.3, G + 0.03, 1.2);
  paving.receiveShadow = true;
  root.add(paving);

  /* ───────── main volumes ───────── */
  const FLOOR1 = G + 3.45;
  const ROOF = G + 6.6;

  box(12, 3, 8, -1.5, G + 1.5, -1, M.stucco);
  box(11.6, 0.08, 7.6, -1.5, G + 0.06, -1, M.marble, { occ: false });
  glazing(10, 2.5, -1.5, G + 1.55, 3.02, 0, 6);
  glazing(6, 2.5, -7.52, G + 1.55, -1, -Math.PI / 2, 4);
  box(2.2, 3, 0.2, 3.4, G + 1.5, 3.05, M.cedar);
  louvers(2.4, 2.8, -6.2, G + 1.5, 3.08, 0, 12);

  box(2.4, 0.42, 1.1, 1.2, G + 0.28, 4.3, M.cream);
  box(0.9, 0.24, 0.9, 1.2, G + 0.16, 5.5, M.cedar);
  box(0.5, 0.06, 0.5, 1.2, G + 0.31, 5.5, M.marble);

  box(13.2, 0.45, 11.6, 0.5, G + 3.22, 0.25, M.slab);
  box(12.8, 0.04, 0.06, 0.5, G + 2.98, 5.98, M.led, { cast: false, occ: false });
  box(0.06, 0.04, 11.2, 7.05, G + 2.98, 0.25, M.led, { cast: false, occ: false });

  box(11, 2.7, 8, 1.5, G + 4.8, -1, M.stucco);
  glazing(10, 2.4, 1.5, G + 4.85, 3.02, 0, 6);
  glazing(6, 2.4, 7.02, G + 4.85, -1.2, Math.PI / 2, 4);
  glazing(5, 2.4, -4.02, G + 4.85, -1.2, -Math.PI / 2, 3);
  louvers(3.2, 2.6, 5.3, G + 4.85, 3.12, 0, 14);

  deck(12.4, 2.8, 0.5, FLOOR1 + 0.06, 4.45, 0.12);
  railing(12.6, 0.5, FLOOR1, 5.9);
  railing(2.8, 6.75, FLOOR1, 4.5, Math.PI / 2);
  railing(2.8, -5.75, FLOOR1, 4.5, Math.PI / 2);
  lounger(-3.4, FLOOR1 + 0.1, 4.45, Math.PI, M.cream, M.turquoise);
  lounger(-2.2, FLOOR1 + 0.1, 4.45, Math.PI, M.cream, M.coral);

  box(13.2, 0.45, 11.6, 0.5, G + 6.37, 0.25, M.slab);
  box(12.8, 0.04, 0.06, 0.5, G + 6.13, 5.98, M.led, { cast: false, occ: false });

  /* ───────── rooftop ───────── */
  const poolX = 3.3, poolZ = 3.6;
  box(5.4, 0.14, 3.0, poolX, ROOF + 0.03, poolZ, M.water, { cast: false, occ: false });
  [
    [5.9, 0.24, 0.25, poolX, ROOF + 0.12, poolZ - 1.6],
    [5.9, 0.24, 0.25, poolX, ROOF + 0.12, poolZ + 1.6],
    [0.25, 0.24, 3.0, poolX - 2.8, ROOF + 0.12, poolZ],
    [0.25, 0.24, 3.0, poolX + 2.8, ROOF + 0.12, poolZ]
  ].forEach(([w, h, d, x, y, z]) => box(w, h, d, x, y, z, M.travertine));

  deck(6.2, 4.2, -2.5, ROOF + 0.04, 3.5, 0.1);
  lounger(-1.1, ROOF + 0.06, 4.2, 0.2, M.cream, M.coral);
  lounger(-2.3, ROOF + 0.06, 4.2, 0.2, M.cream, M.turquoise);
  parasol(-1.7, ROOF + 0.08, 4.8, M.cream.clone());

  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.28, 32), M.travertine);
  pit.position.set(-4.3, ROOF + 0.18, 3.4);
  add(pit, { occ: false });
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), M.fire);
  embers.position.set(-4.3, ROOF + 0.31, 3.4);
  root.add(embers);
  const fireLight = new THREE.PointLight(0xff8a3c, 6, 6, 2);
  fireLight.position.set(-4.3, ROOF + 0.8, 3.4);
  root.add(fireLight);

  railing(12.6, 0.5, ROOF, 5.8);
  railing(11.4, 6.75, ROOF, 0.25, Math.PI / 2);

  box(5, 2.7, 4, -2.3, ROOF + 1.35, -2.4, M.stucco);
  glazing(4.4, 2.2, -2.3, ROOF + 1.4, -0.38, 0, 4);
  glazing(3.2, 2.2, 0.22, ROOF + 1.4, -2.4, Math.PI / 2, 3);
  box(6.6, 0.3, 5.6, -2.3, ROOF + 2.85, -2.2, M.slab);
  for (let i = 0; i < 12; i++) box(0.08, 0.2, 4.0, -4.6 + i * 0.46, ROOF + 2.75, 1.4, M.cedar);
  box(5.4, 0.16, 0.18, -2.2, ROOF + 2.75, 3.3, M.cedar);
  [-4.7, 0.3].forEach((px) => box(0.12, 2.75, 0.12, px, ROOF + 1.38, 3.3, M.frame));

  /* ───────── infinity pool ───────── */
  const IPX = -7.0, IPZ = 6.3;
  box(10, 1.15, 3.3, IPX, G + 0.58, IPZ, M.water, { cast: false, occ: false });
  [
    [10.5, 1.32, 0.25, IPX, G + 0.66, IPZ - 1.82],
    [10.5, 1.32, 0.25, IPX, G + 0.66, IPZ + 1.82],
    [0.25, 1.32, 3.9, IPX - 5.12, G + 0.66, IPZ],
    [0.25, 1.32, 3.9, IPX + 5.12, G + 0.66, IPZ]
  ].forEach(([w, h, d, x, y, z]) => box(w, h, d, x, y, z, M.travertine));
  box(9.8, 1.15, 0.05, IPX, G + 0.6, IPZ + 1.97, M.waterfall, { cast: false, occ: false });
  box(10.6, 0.06, 0.1, IPX, G + 1.34, IPZ + 1.95, M.brass, { occ: false });
  [-10.2, -7.0, -3.8].forEach((lx) =>
    box(0.4, 0.1, 0.05, lx, G + 0.65, IPZ - 1.66, M.poolLight, { cast: false, occ: false }));

  deck(10.4, 1.8, -6.2, G + 0.08, 3.65, 0.16);
  [[-8.6, M.coral], [-7.3, M.turquoise], [-6.0, M.coral], [-4.7, M.turquoise]]
    .forEach(([x, pil]) => lounger(x, G + 0.14, 3.7, Math.PI, M.cream, pil));
  parasol(-7.9, G + 0.14, 3.2, M.cream.clone());
  parasol(-5.3, G + 0.14, 3.2, M.cream.clone());

  const poolAuraLight = new THREE.PointLight(0x3be8ff, 0, 14, 1.8);
  poolAuraLight.position.set(IPX, G + 1.5, IPZ);
  root.add(poolAuraLight);

  const salonWarmLight = new THREE.PointLight(0xffb969, 0, 18, 1.7);
  salonWarmLight.position.set(0.8, G + 3.2, 4.4);
  root.add(salonWarmLight);

  /* ───────── arrival pier & steps ───────── */
  deck(6.2, 3.8, 8.6, G + 0.14, 6.4, 0.2);
  [[-2.8, -1.6], [2.8, -1.6], [-2.8, 1.6], [2.8, 1.6], [0, 1.6]].forEach(([dx, dz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 12), M.teakDark);
    post.position.set(8.6 + dx, G - 0.5, 6.4 + dz);
    post.castShadow = true;
    root.add(post);
  });
  [[5.9, 7.9], [11.3, 7.9], [5.9, 4.9]].forEach(([lx, lz]) => {
    box(0.12, 0.55, 0.12, lx, G + 0.5, lz, M.frame);
    box(0.13, 0.1, 0.13, lx, G + 0.82, lz, M.led, { cast: false, occ: false });
  });
  for (let i = 0; i < 4; i++) {
    const h = 0.28 + i * 0.28;
    box(2.1, h, 0.52, 5.6, G + h / 2, 3.6 - i * 0.5, M.travertine);
    box(2.0, 0.03, 0.05, 5.6, G + h - 0.03, 3.86 - i * 0.5, M.led, { cast: false, occ: false });
  }

  /* ───────── landscaping ───────── */
  const footprints = [[-7.8, 4.6, -1.8, 8.4], [-12.4, 4.0, -1.6, 8.6], [5.2, 3.4, 11.8, 8.4]];
  const blocked = (x, z, pad = 1.2) =>
    footprints.some(([x0, z0, x1, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) ||
    (x > -12.6 && x < 8.3 && z > -6 && z < 8.4);

  const rockGeos = [1, 2, 3, 4].map((s) => blobGeometry(s * 13, 3, 0.26));
  for (let i = 0; i < 90; i++) {
    const a = rand() * TAU, k = 0.88 + rand() * 0.14, s = 0.28 + rand() * 0.7;
    const r = new THREE.Mesh(rockGeos[i % 4], rand() > 0.45 ? M.rockWarm : M.rock);
    r.position.set(Math.cos(a) * RX * k, 0.95 + rand() * 0.85, Math.sin(a) * RZ * k);
    r.scale.set(s * (0.9 + rand() * 0.5), s * (0.55 + rand() * 0.4), s * (0.9 + rand() * 0.5));
    r.rotation.y = rand() * TAU;
    add(r, { occ: false });
  }

  const shrubGeos = [5, 6, 7].map((s) => blobGeometry(s * 17, 2, 0.32));
  const blossomGeo = new THREE.IcosahedronGeometry(0.06, 0);
  const flowerMats = [M.flowerPink, M.flowerCoral, M.flowerGold];
  for (let i = 0; i < 40; i++) {
    const a = rand() * TAU, k = 0.6 + rand() * 0.3;
    const x = Math.cos(a) * RX * k, z = Math.sin(a) * RZ * k;
    if (blocked(x, z, 0.45)) continue;
    const s = 0.34 + rand() * 0.5;
    const b = new THREE.Mesh(shrubGeos[i % 3], M.shrub);
    b.position.set(x, G + s * 0.5, z);
    b.scale.set(s * 1.2, s * 0.9, s * 1.2);
    add(b, { occ: false });
    if (i % 3 === 0) continue;                 // not every bush is in bloom
    const fMat = flowerMats[i % 3];
    for (let j = 0; j < 14; j++) {
      const fa = rand() * TAU, up = rand();
      const fl = new THREE.Mesh(blossomGeo, fMat);
      fl.position.set(x + Math.cos(fa) * s * 1.05 * (1 - up * 0.5), G + s * (0.45 + up * 0.5), z + Math.sin(fa) * s * 1.05 * (1 - up * 0.5));
      root.add(fl);
    }
  }

  // palms: curved tapered trunks, leaflet-cut fronds with real shadows
  const frondGeo = new THREE.PlaneGeometry(1.5, 3.4, 2, 10);
  {
    const p = frondGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, (p.getY(i) + 1.7) / 3.4)), x = p.getX(i);
      p.setZ(i, Math.pow(t, 1.85) * 1.7 + Math.abs(x) * 0.25);
      p.setX(i, x * (1 - t * 0.3));
      p.setY(i, p.getY(i) + 1.7);
    }
    frondGeo.computeVertexNormals();
  }
  const coconutGeo = new THREE.SphereGeometry(0.12, 12, 10);
  const placePalm = (x, z, h) => {
    const g = new THREE.Group();
    g.position.set(x, G, z);
    g.rotation.y = rand() * TAU;
    const lean = 0.5 + rand() * 1.2;
    const tg = new THREE.CylinderGeometry(0.12, 0.22, h, 12, 16);
    tg.translate(0, h / 2, 0);
    const p = tg.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) + lean * t * t); }
    tg.computeVertexNormals();
    const tex = M.trunk.map.clone(); tex.needsUpdate = true; tex.repeat.set(1, h / 1.4);
    const trunk = new THREE.Mesh(tg, std({ map: tex, roughness: 0.95 }));
    trunk.castShadow = trunk.receiveShadow = true;
    g.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(lean, h, 0);
    for (let c = 0; c < 4; c++) {
      const nut = new THREE.Mesh(coconutGeo, M.teakDark);
      const ca = (c / 4) * TAU;
      nut.position.set(Math.cos(ca) * 0.15, -0.14, Math.sin(ca) * 0.15);
      crown.add(nut);
    }
    for (let i = 0; i < 16; i++) {
      const f = new THREE.Mesh(frondGeo, M.leaf);
      f.customDepthMaterial = leafDepth;
      f.rotation.order = "YXZ";
      f.rotation.y = (i / 16) * TAU + rand() * 0.3;
      f.rotation.x = Math.PI / 2 - (0.15 + rand() * 0.75);
      f.scale.setScalar(0.8 + rand() * 0.3);
      f.castShadow = true;
      crown.add(f);
    }
    g.add(crown);
    root.add(g);
  };
  [
    [-13.4, -1.6, 6.2], [-12.2, -6.4, 7.4], [-9.6, -9.0, 6.0], [-4.6, -9.8, 7.2],
    [2.8, -10.0, 6.4], [9.0, -8.4, 7.4], [13.0, -3.6, 6.2], [13.6, 1.4, 7.0],
    [12.4, 6.2, 5.6], [-11.6, 3.6, 5.0], [-14.0, 1.4, 5.6], [10.8, -1.4, 4.6]
  ].forEach(([x, z, h]) => placePalm(x, z, h));

  /* ───────── pin anchors ───────── */
  const anchors = {
    "sky-terrace": new THREE.Vector3(poolX, ROOF + 0.9, poolZ),
    "living-pavilion": new THREE.Vector3(1.5, FLOOR1 + 1.9, 3.2),
    "infinity-pool": new THREE.Vector3(IPX, G + 1.5, IPZ),
    "arrival-deck": new THREE.Vector3(8.6, G + 0.9, 6.4)
  };

  // animated water ripples + flicker
  let fireBase = 3.5;
  root.userData.setFireBase = (v) => { fireBase = v; };
  root.userData.update = (t) => {
    poolN.offset.set(t * 0.03, t * 0.02);
    oceanN.offset.set(t * 0.006, -t * 0.004);
    foamTile.offset.set(Math.sin(t * 0.3) * 0.01, t * 0.003);
    fireLight.intensity = Math.max(0, fireBase + Math.sin(t * 13) * 0.65 + Math.sin(t * 7.3) * 0.45);
  };
  root.userData.occluders = occluders;
  return {
    root,
    anchors,
    occluders,
    materials: M,
    lights: { fireLight, poolAuraLight, salonWarmLight },
    size: { rx: RX, rz: RZ }
  };
}
