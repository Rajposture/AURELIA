import * as THREE from "three";

/*
  Procedural architectural 3D model of the Aurelia cliffside villa.
  Units are metres. +Y is up, +Z faces the ocean-side front of the estate.

  Includes procedural teak, travertine, mosaic pool caustic, and coastal rock textures,
  multi-level interiors, recessed warm LED cove strips, cedar louver screens,
  cantilevered infinity pool with waterfall weir, rooftop pergola & fire-pit lounge,
  flowering bougainvillea/hibiscus landscaping, and surrounding turquoise surf ring.
*/

const mulberry = (seed) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

function makeTexture(size, drawFn) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  drawFn(c.getContext("2d"), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function plankTexture() {
  return makeTexture(256, (g, s) => {
    const rand = mulberry(11);
    const rows = 10;
    const h = s / rows;
    for (let i = 0; i < rows; i += 1) {
      const v = 0.86 + rand() * 0.24;
      g.fillStyle = `rgb(${Math.round(186 * v)},${Math.round(126 * v)},${Math.round(74 * v)})`;
      g.fillRect(0, i * h, s, h);
      // subtle wood grain streaks
      g.fillStyle = "rgba(88,48,18,0.16)";
      for (let k = 0; k < 4; k += 1) {
        g.fillRect(0, i * h + rand() * h, s, 1.2);
      }
      g.fillStyle = "rgba(38,22,10,0.6)";
      g.fillRect(0, i * h, s, 2);
      g.fillRect(rand() * s, i * h, 2, h);
    }
  });
}

function stoneTexture() {
  return makeTexture(256, (g, s) => {
    const rand = mulberry(23);
    g.fillStyle = "#8a7860";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i += 1) {
      const warm = rand();
      g.fillStyle = warm > 0.5
        ? `rgba(196,168,128,${0.12 + rand() * 0.16})`
        : `rgba(74,62,48,${0.14 + rand() * 0.2})`;
      const w = 16 + rand() * 54;
      const h = 6 + rand() * 18;
      g.fillRect(rand() * s, rand() * s, w, h);
    }
  });
}

function poolTexture() {
  return makeTexture(256, (g, s) => {
    const rand = mulberry(37);
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, "#12b8d4");
    grad.addColorStop(0.5, "#28e0ec");
    grad.addColorStop(1, "#0ea2c4");
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    // mosaic grid
    g.strokeStyle = "rgba(255,255,255,0.16)";
    g.lineWidth = 1;
    for (let i = 0; i <= s; i += 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
    }
    // water caustic highlights
    for (let i = 0; i < 42; i += 1) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 10 + rand() * 24;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, "rgba(220,255,255,0.45)");
      rg.addColorStop(1, "rgba(220,255,255,0)");
      g.fillStyle = rg;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
}

function marbleTexture() {
  return makeTexture(256, (g, s) => {
    const rand = mulberry(53);
    g.fillStyle = "#f2ece1";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(182,164,136,0.35)";
    for (let i = 0; i < 14; i += 1) {
      g.lineWidth = 0.8 + rand() * 1.8;
      g.beginPath();
      g.moveTo(rand() * s, 0);
      g.bezierCurveTo(rand() * s, s * 0.33, rand() * s, s * 0.66, rand() * s, s);
      g.stroke();
    }
  });
}

export function buildVillaModel() {
  const root = new THREE.Group();
  const occluders = []; // solid meshes used to hide pins that sit behind the building
  const rand = mulberry(7);
  const G = 1.85; // ground level on top of the cliff plinth

  const wood = plankTexture();
  const stoneTex = stoneTexture();
  stoneTex.repeat.set(4, 2);
  const waterTex = poolTexture();
  waterTex.repeat.set(2, 1);
  const marbleTex = marbleTexture();
  marbleTex.repeat.set(3, 3);

  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    stucco: std({ color: 0xf7f3eb, roughness: 0.72 }),
    slab: std({ color: 0xeae3d5, roughness: 0.78 }),
    cedar: std({ color: 0xa66b3c, roughness: 0.78 }),
    teakDark: std({ color: 0x6f4726, roughness: 0.82 }),
    frame: std({ color: 0x1a1d22, roughness: 0.38, metalness: 0.55 }),
    brass: std({ color: 0xd9b166, roughness: 0.28, metalness: 0.82 }),
    stone: std({ map: stoneTex, color: 0x9b8970, roughness: 0.94, flatShading: true }),
    cliffLower: std({ color: 0x6b5d4d, roughness: 0.96, flatShading: true }),
    sand: std({ color: 0xf0e7d6, roughness: 0.96 }),
    lawn: std({ color: 0x458b44, roughness: 0.92 }),
    lawnLush: std({ color: 0x5ca84c, roughness: 0.9 }),
    marble: std({ map: marbleTex, roughness: 0.25, metalness: 0.05 }),
    water: new THREE.MeshPhysicalMaterial({
      map: waterTex,
      color: 0x42e4f4,
      roughness: 0.06,
      metalness: 0.05,
      emissive: 0x0a9cb2,
      emissiveIntensity: 0.45,
      clearcoat: 1,
      clearcoatRoughness: 0.06
    }),
    waterfall: new THREE.MeshPhysicalMaterial({
      color: 0x8ef3ff,
      roughness: 0.08,
      emissive: 0x20b8d0,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.78
    }),
    ocean: new THREE.MeshPhysicalMaterial({
      color: 0x139bb8,
      roughness: 0.14,
      emissive: 0x074d68,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.82,
      clearcoat: 0.8
    }),
    foam: std({ color: 0xe6fbff, roughness: 0.6, transparent: true, opacity: 0.75 }),
    interior: std({ color: 0x3b2c1d, roughness: 0.85, emissive: 0xe8a852, emissiveIntensity: 0.48 }),
    led: std({ color: 0xffe4ad, emissive: 0xffb858, emissiveIntensity: 1.5, roughness: 0.3 }),
    poolLight: std({ color: 0xb6ffff, emissive: 0x3ff0ff, emissiveIntensity: 1.6, roughness: 0.2 }),
    fire: std({ color: 0xff8b2e, emissive: 0xff5a14, emissiveIntensity: 1.8, roughness: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x9cd8ee,
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    }),
    rail: new THREE.MeshPhysicalMaterial({
      color: 0xc2ecf8,
      roughness: 0.05,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    }),
    coral: std({ color: 0xe96d54, roughness: 0.75 }),
    turquoise: std({ color: 0x2ec4b6, roughness: 0.7 }),
    cream: std({ color: 0xf7efe2, roughness: 0.8 }),
    leaf: std({ color: 0x328a3e, roughness: 0.78, side: THREE.DoubleSide }),
    leaf2: std({ color: 0x5ab84c, roughness: 0.78, side: THREE.DoubleSide }),
    trunk: std({ color: 0x8e6945, roughness: 0.92 }),
    rock: std({ color: 0x847d72, roughness: 0.94, flatShading: true }),
    rockWarm: std({ color: 0x9e8b74, roughness: 0.94, flatShading: true }),
    shrub: std({ color: 0x3c7d36, roughness: 0.92, flatShading: true }),
    flowerPink: std({ color: 0xe83f8c, emissive: 0x621134, emissiveIntensity: 0.25, roughness: 0.7 }),
    flowerCoral: std({ color: 0xff6b4a, emissive: 0x681d0f, emissiveIntensity: 0.22, roughness: 0.7 }),
    flowerGold: std({ color: 0xffc13b, emissive: 0x6b4b08, emissiveIntensity: 0.22, roughness: 0.7 })
  };

  /* ───────── geometry helpers ───────── */
  const add = (mesh, { cast = true, receive = true, occ = true } = {}) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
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
    const tex = wood.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, w / 2.6), Math.max(1, d / 1.3));
    const top = std({ map: tex, roughness: 0.78 });
    const side = M.teakDark;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [side, side, top, side, side, side]);
    m.position.set(x, y, z);
    return add(m);
  };

  /* glazed facade with warm interior, floor, glass, mullions & brass accent */
  const glazing = (width, height, cx, cy, cz, rotY = 0, bays = 5) => {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    g.rotation.y = rotY;
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.06), M.interior);
    back.position.z = 0.02;
    g.add(back);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.05), M.glass);
    pane.position.z = 0.1;
    pane.renderOrder = 2;
    g.add(pane);
    for (let i = 0; i <= bays; i += 1) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.1, height + 0.08, 0.14), M.frame);
      mull.position.set(-width / 2 + (i * width) / bays, 0, 0.1);
      mull.castShadow = true;
      g.add(mull);
    }
    [-1, 1].forEach((s) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.1, 0.14), M.frame);
      rail.position.set(0, (s * height) / 2, 0.1);
      g.add(rail);
    });
    root.add(g);
    return g;
  };

  /* vertical cedar privacy louver screen */
  const louvers = (width, height, cx, cy, cz, rotY = 0, count = 9) => {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    g.rotation.y = rotY;
    for (let i = 0; i < count; i += 1) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, 0.24), M.cedar);
      slat.position.set(-width / 2 + (i / (count - 1)) * width, 0, 0);
      slat.castShadow = true;
      g.add(slat);
    }
    root.add(g);
  };

  const railing = (len, x, y, z, rotY = 0, h = 1.05) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.06), M.rail);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = rotY;
    m.renderOrder = 2;
    root.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.1), M.brass);
    cap.position.set(x, y + h, z);
    cap.rotation.y = rotY;
    root.add(cap);
  };

  const lounger = (x, y, z, rotY = 0, cushionMat = M.cream, pillowMat = M.coral) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.9), M.cedar);
    frame.position.y = 0.14;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 1.82), cushionMat);
    pad.position.y = 0.24;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.72), cushionMat);
    back.position.set(0, 0.48, -0.74);
    back.rotation.x = -0.55;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.26), pillowMat);
    pillow.position.set(0, 0.59, -0.82);
    pillow.rotation.x = -0.55;
    [frame, pad, back, pillow].forEach((m) => { m.castShadow = true; g.add(m); });
    root.add(g);
  };

  const parasol = (x, y, z, canopyMat = M.cream) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.35, 8), M.brass);
    pole.position.y = 1.18;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.48, 8), canopyMat);
    canopy.position.y = 2.32;
    canopy.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), M.brass);
    finial.position.y = 2.58;
    [pole, canopy, finial].forEach((m) => g.add(m));
    root.add(g);
  };

  /* ───────── coastal cliff island & turquoise ocean ring ───────── */
  const RX = 15.8;
  const RZ = 11.8;
  const outline = [];
  const steps = 34;
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const k = 1 + (rand() - 0.5) * 0.12;
    outline.push(new THREE.Vector2(Math.cos(a) * RX * k, Math.sin(a) * RZ * k));
  }
  const shape = new THREE.Shape(outline);

  // Lower dark cliff shelf
  const lowerCliff = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.55, bevelSegments: 2 }),
    M.cliffLower
  );
  lowerCliff.rotation.x = -Math.PI / 2;
  lowerCliff.scale.set(1.04, 1.04, 1);
  add(lowerCliff, { occ: false });

  // Upper warm limestone cliff plinth
  const plinth = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 1.45, bevelEnabled: true, bevelThickness: 0.26, bevelSize: 0.36, bevelSegments: 2 }),
    M.stone
  );
  plinth.rotation.x = -Math.PI / 2;
  plinth.position.y = 0.2;
  add(plinth, { occ: false });

  // Surrounding turquoise coastal water & seafoam collar
  const seaRing = new THREE.Mesh(new THREE.RingGeometry(13.5, 22.5, 48), M.ocean);
  seaRing.rotation.x = -Math.PI / 2;
  seaRing.position.y = 0.06;
  seaRing.receiveShadow = true;
  root.add(seaRing);

  const foamRing = new THREE.Mesh(new THREE.RingGeometry(15.6, 16.9, 48), M.foam);
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.y = 0.12;
  root.add(foamRing);

  // Sand courtyard + lush emerald lawn terraces
  const cover = new THREE.Mesh(new THREE.ShapeGeometry(shape), M.sand);
  cover.rotation.x = -Math.PI / 2;
  cover.scale.set(0.98, 0.98, 1);
  cover.position.y = G + 0.01;
  cover.receiveShadow = true;
  root.add(cover);

  // Lush green garden lawns on east & west flanks
  const lawnWest = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.08, 18), M.lawn);
  lawnWest.scale.set(1.15, 1, 0.85);
  lawnWest.position.set(-9.5, G + 0.04, -3.2);
  lawnWest.receiveShadow = true;
  root.add(lawnWest);

  const lawnEast = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.08, 18), M.lawnLush);
  lawnEast.scale.set(1.1, 1, 0.95);
  lawnEast.position.set(9.6, G + 0.04, -2.5);
  lawnEast.receiveShadow = true;
  root.add(lawnEast);

  /* ───────── main architectural volumes ───────── */
  const FLOOR1 = G + 3.45;
  const ROOF = G + 6.6;

  // Ground level volume + marble interior floor
  box(12, 3, 8, -1.5, G + 1.5, -1, M.stucco);
  box(11.6, 0.08, 7.6, -1.5, G + 0.06, -1, M.marble, { occ: false });
  glazing(10, 2.5, -1.5, G + 1.55, 3.02, 0, 6);
  glazing(6, 2.5, -7.52, G + 1.55, -1, -Math.PI / 2, 4);
  // Warm cedar accent feature wall & louvers on ground level
  box(2.2, 3, 0.2, 3.4, G + 1.5, 3.05, M.cedar);
  louvers(2.4, 2.8, -6.2, G + 1.5, 3.08, 0, 8);

  // Exterior ground-level patio lounge furniture
  box(2.4, 0.42, 1.1, 1.2, G + 0.28, 4.3, M.cream);
  box(0.9, 0.24, 0.9, 1.2, G + 0.16, 5.5, M.cedar);
  box(0.5, 0.08, 0.5, 1.2, G + 0.31, 5.5, M.turquoise);

  // First-floor cantilevered slab + recessed warm LED cove light
  box(13.2, 0.45, 11.6, 0.5, G + 3.22, 0.25, M.slab);
  box(12.8, 0.06, 0.08, 0.5, G + 2.98, 5.98, M.led, { cast: false, occ: false });
  box(0.08, 0.06, 11.2, 7.05, G + 2.98, 0.25, M.led, { cast: false, occ: false });

  // First-floor volume + cedar soffit & louvers
  box(11, 2.7, 8, 1.5, G + 4.8, -1, M.stucco);
  glazing(10, 2.4, 1.5, G + 4.85, 3.02, 0, 6);
  glazing(6, 2.4, 7.02, G + 4.85, -1.2, Math.PI / 2, 4);
  glazing(5, 2.4, -4.02, G + 4.85, -1.2, -Math.PI / 2, 3);
  louvers(3.2, 2.6, 5.3, G + 4.85, 3.12, 0, 10);

  // First-floor terrace under the overhang
  deck(12.4, 2.8, 0.5, FLOOR1 + 0.06, 4.45, 0.12);
  railing(12.6, 0.5, FLOOR1, 5.9);
  railing(2.8, 6.75, FLOOR1, 4.5, Math.PI / 2);
  railing(2.8, -5.75, FLOOR1, 4.5, Math.PI / 2);
  lounger(-3.4, FLOOR1 + 0.1, 4.45, Math.PI, M.cream, M.turquoise);
  lounger(-2.2, FLOOR1 + 0.1, 4.45, Math.PI, M.cream, M.coral);

  // Roof slab + recessed LED cove strip
  box(13.2, 0.45, 11.6, 0.5, G + 6.37, 0.25, M.slab);
  box(12.8, 0.06, 0.08, 0.5, G + 6.13, 5.98, M.led, { cast: false, occ: false });

  /* ───────── rooftop sky terrace, plunge pool, pergola & fire pit ───────── */
  const poolX = 3.3;
  const poolZ = 3.6;
  box(5.4, 0.14, 3.0, poolX, ROOF + 0.03, poolZ, M.water, { cast: false, occ: false });
  [
    [5.9, 0.24, 0.25, poolX, ROOF + 0.12, poolZ - 1.6],
    [5.9, 0.24, 0.25, poolX, ROOF + 0.12, poolZ + 1.6],
    [0.25, 0.24, 3.0, poolX - 2.8, ROOF + 0.12, poolZ],
    [0.25, 0.24, 3.0, poolX + 2.8, ROOF + 0.12, poolZ]
  ].forEach(([w, h, d, x, y, z]) => box(w, h, d, x, y, z, M.stucco));

  // Rooftop teak sun deck + loungers + parasol
  deck(6.2, 4.2, -2.5, ROOF + 0.04, 3.5, 0.1);
  lounger(-1.1, ROOF + 0.06, 4.2, 0.2, M.cream, M.coral);
  lounger(-2.3, ROOF + 0.06, 4.2, 0.2, M.cream, M.turquoise);
  parasol(-1.7, ROOF + 0.08, 4.8, M.coral);

  // Rooftop fire-pit lounge
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.28, 16), M.stone);
  pit.position.set(-4.3, ROOF + 0.18, 3.4);
  add(pit, { occ: false });
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12), M.fire);
  embers.position.set(-4.3, ROOF + 0.31, 3.4);
  root.add(embers);

  railing(12.6, 0.5, ROOF, 5.8);
  railing(11.4, 6.75, ROOF, 0.25, Math.PI / 2);

  // Rooftop sky pavilion + cedar pergola beams
  box(5, 2.7, 4, -2.3, ROOF + 1.35, -2.4, M.stucco);
  glazing(4.4, 2.2, -2.3, ROOF + 1.4, -0.38, 0, 4);
  glazing(3.2, 2.2, 0.22, ROOF + 1.4, -2.4, Math.PI / 2, 3);
  box(6.6, 0.3, 5.6, -2.3, ROOF + 2.85, -2.2, M.slab);

  // Cedar pergola overhang extending forward on the roof
  for (let i = 0; i < 8; i += 1) {
    box(0.12, 0.18, 4.0, -4.6 + i * 0.68, ROOF + 2.75, 1.4, M.cedar);
  }
  box(5.4, 0.16, 0.18, -2.2, ROOF + 2.75, 3.3, M.cedar);
  [-4.7, 0.3].forEach((px) => box(0.16, 2.75, 0.16, px, ROOF + 1.38, 3.3, M.frame));

  /* ───────── cantilevered infinity pool with waterfall weir ───────── */
  const IPX = -7.0;
  const IPZ = 6.3;
  box(10, 1.15, 3.3, IPX, G + 0.58, IPZ, M.water, { cast: false, occ: false });
  [
    [10.5, 1.32, 0.25, IPX, G + 0.66, IPZ - 1.82],
    [10.5, 1.32, 0.25, IPX, G + 0.66, IPZ + 1.82],
    [0.25, 1.32, 3.9, IPX - 5.12, G + 0.66, IPZ],
    [0.25, 1.32, 3.9, IPX + 5.12, G + 0.66, IPZ]
  ].forEach(([w, h, d, x, y, z]) => box(w, h, d, x, y, z, M.stucco));

  // Waterfall sheet spilling over front infinity edge
  box(9.8, 1.15, 0.08, IPX, G + 0.6, IPZ + 1.97, M.waterfall, { cast: false, occ: false });
  box(10.6, 0.1, 0.12, IPX, G + 1.34, IPZ + 1.95, M.brass, { occ: false });

  // Glowing underwater LED pool lights
  [-10.2, -7.0, -3.8].forEach((lx) => {
    box(0.45, 0.12, 0.08, lx, G + 0.65, IPZ - 1.66, M.poolLight, { cast: false, occ: false });
  });

  // Poolside teak deck, colorful loungers & parasols
  deck(10.4, 1.8, -6.2, G + 0.08, 3.65, 0.16);
  [
    [-8.6, M.coral],
    [-7.3, M.turquoise],
    [-6.0, M.coral],
    [-4.7, M.turquoise]
  ].forEach(([x, pil]) => lounger(x, G + 0.14, 3.7, Math.PI, M.cream, pil));
  parasol(-7.9, G + 0.14, 3.2, M.turquoise);
  parasol(-5.3, G + 0.14, 3.2, M.coral);

  /* ───────── timber arrival pier & lighted steps ───────── */
  deck(6.2, 3.8, 8.6, G + 0.14, 6.4, 0.2);
  [[-2.8, -1.6], [2.8, -1.6], [-2.8, 1.6], [2.8, 1.6], [0, 1.6]].forEach(([dx, dz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 8), M.teakDark);
    post.position.set(8.6 + dx, G - 0.5, 6.4 + dz);
    post.castShadow = true;
    root.add(post);
  });

  // Warm brass bollard lanterns on the pier
  [[5.9, 7.9], [11.3, 7.9], [5.9, 4.9]].forEach(([lx, lz]) => {
    box(0.14, 0.55, 0.14, lx, G + 0.5, lz, M.frame);
    box(0.16, 0.12, 0.16, lx, G + 0.82, lz, M.led, { cast: false, occ: false });
  });

  // Stair link with warm under-tread LED strips
  for (let i = 0; i < 4; i += 1) {
    const h = 0.28 + i * 0.28;
    box(2.1, h, 0.52, 5.6, G + h / 2, 3.6 - i * 0.5, M.stucco);
    box(2.0, 0.04, 0.08, 5.6, G + h - 0.03, 3.86 - i * 0.5, M.led, { cast: false, occ: false });
  }

  /* ───────── colorful tropical landscaping (rocks, flowering shrubs, palms) ───────── */
  const footprints = [
    [-7.8, 4.6, -1.8, 8.4],
    [-12.4, 4.0, -1.6, 8.6],
    [5.2, 3.4, 11.8, 8.4]
  ];
  const blocked = (x, z, pad = 1.2) =>
    footprints.some(([x0, z0, x1, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) ||
    (x > -8.2 && x < 7.4 && z > -5.6 && z < 3.4);

  const rockGeo = new THREE.IcosahedronGeometry(1, 1);
  const placeRock = (x, y, z, s) => {
    const r = new THREE.Mesh(rockGeo, rand() > 0.45 ? M.rockWarm : M.rock);
    r.position.set(x, y, z);
    r.scale.set(s * (0.9 + rand() * 0.5), s * (0.55 + rand() * 0.4), s * (0.9 + rand() * 0.5));
    r.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    add(r, { occ: false });
  };
  for (let i = 0; i < 76; i += 1) {
    const a = rand() * Math.PI * 2;
    const k = 0.88 + rand() * 0.14;
    placeRock(Math.cos(a) * RX * k, 0.95 + rand() * 0.85, Math.sin(a) * RZ * k, 0.28 + rand() * 0.65);
  }

  // Flowering bougainvillea & hibiscus shrubs
  const shrubGeo = new THREE.IcosahedronGeometry(1, 1);
  const blossomGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const flowerMats = [M.flowerPink, M.flowerCoral, M.flowerGold];
  for (let i = 0; i < 22; i += 1) {
    const a = rand() * Math.PI * 2;
    const k = 0.68 + rand() * 0.24;
    const x = Math.cos(a) * RX * k;
    const z = Math.sin(a) * RZ * k;
    if (blocked(x, z, 0.45)) continue;
    const s = 0.34 + rand() * 0.42;
    const b = new THREE.Mesh(shrubGeo, M.shrub);
    b.position.set(x, G + s * 0.55, z);
    b.scale.set(s * 1.15, s * 0.95, s * 1.15);
    add(b, { occ: false });

    // cluster bright blossoms on each bush
    const fMat = flowerMats[i % flowerMats.length];
    for (let j = 0; j < 5; j += 1) {
      const fa = rand() * Math.PI * 2;
      const fl = new THREE.Mesh(blossomGeo, fMat);
      fl.position.set(x + Math.cos(fa) * s * 0.72, G + s * (0.6 + rand() * 0.45), z + Math.sin(fa) * s * 0.72);
      root.add(fl);
    }
  }

  // Multi-frond curved palms with coconuts
  const frondGeo = new THREE.PlaneGeometry(0.68, 3.4, 1, 6);
  {
    const p = frondGeo.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const t = Math.min(1, Math.max(0, (p.getY(i) + 1.7) / 3.4));
      p.setZ(i, Math.pow(t, 1.85) * 1.7);
      p.setX(i, p.getX(i) * (1 - t * 0.84));
      p.setY(i, p.getY(i) + 1.7);
    }
    frondGeo.computeVertexNormals();
  }
  const coconutGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const placePalm = (x, z, h) => {
    const g = new THREE.Group();
    g.position.set(x, G, z);
    const lean = (rand() - 0.5) * 0.22;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, h, 7), M.trunk);
    trunk.position.y = h / 2;
    trunk.rotation.z = lean;
    trunk.castShadow = true;
    g.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(-Math.sin(lean) * h * 0.5, h, 0);
    for (let c = 0; c < 3; c += 1) {
      const nut = new THREE.Mesh(coconutGeo, M.teakDark);
      const ca = (c / 3) * Math.PI * 2;
      nut.position.set(Math.cos(ca) * 0.16, -0.14, Math.sin(ca) * 0.16);
      crown.add(nut);
    }
    for (let i = 0; i < 12; i += 1) {
      const f = new THREE.Mesh(frondGeo, i % 2 ? M.leaf : M.leaf2);
      f.rotation.order = "YXZ";
      f.rotation.y = (i / 12) * Math.PI * 2 + rand() * 0.35;
      f.rotation.x = Math.PI / 2 - (0.28 + rand() * 0.58);
      f.castShadow = true;
      crown.add(f);
    }
    g.add(crown);
    root.add(g);
  };
  const palmSpots = [
    [-13.4, -1.6, 6.2], [-12.2, -6.4, 7.4], [-9.6, -9.0, 6.0], [-4.6, -9.8, 7.2],
    [2.8, -10.0, 6.4], [9.0, -8.4, 7.4], [13.0, -3.6, 6.2], [13.6, 1.4, 7.0],
    [12.4, 6.2, 5.6], [-11.6, 3.6, 5.0], [-14.0, 1.4, 5.6], [10.8, -1.4, 4.6]
  ];
  palmSpots.forEach(([x, z, h]) => placePalm(x, z, h));

  /* ───────── pin anchors (model space) ───────── */
  const anchors = {
    "sky-terrace": new THREE.Vector3(poolX, ROOF + 0.9, poolZ),
    "living-pavilion": new THREE.Vector3(1.5, FLOOR1 + 1.9, 3.2),
    "infinity-pool": new THREE.Vector3(IPX, G + 1.5, IPZ),
    "arrival-deck": new THREE.Vector3(8.6, G + 0.9, 6.4)
  };

  root.userData.occluders = occluders;
  return { root, anchors, occluders, size: { rx: RX, rz: RZ } };
}
