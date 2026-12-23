import * as THREE from 'three';

/** Acero inoxidable: anillos soldados cada 1,8 m y un leve abollado de chapa. */
function steelMaps(meters) {
  const c = document.createElement('canvas'), b = document.createElement('canvas');
  c.width = b.width = 512; c.height = b.height = 2048;
  const g = c.getContext('2d'), h = b.getContext('2d');
  g.fillStyle = '#e9ebee'; g.fillRect(0, 0, 512, 2048);
  h.fillStyle = '#808080'; h.fillRect(0, 0, 512, 2048);
  let s = 11; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const rings = Math.round(meters / 1.83), step = 2048 / rings;
  for (let i = 0; i < rings; i++) {
    const v = 206 + rnd() * 44 | 0;                       // cada chapa refleja distinto
    g.fillStyle = `rgba(${v},${v + 2},${v + 5},.55)`; g.fillRect(0, i * step, 512, step);
    g.fillStyle = 'rgba(70,78,88,.55)'; g.fillRect(0, i * step, 512, 2);
    h.fillStyle = '#5a5a5a'; h.fillRect(0, i * step, 512, 3);
    h.fillStyle = '#a4a4a4'; h.fillRect(0, i * step + 3, 512, 2);
    const x = rnd() * 512;                                // costura vertical alternada
    g.fillStyle = 'rgba(80,88,98,.4)'; g.fillRect(x, i * step, 1.5, step);
  }
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 512, y = rnd() * 2048, r = 14 + rnd() * 46;
    const q = h.createRadialGradient(x, y, 0, x, y, r), l = rnd() > 0.5 ? 255 : 0;
    q.addColorStop(0, `rgba(${l},${l},${l},.09)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`);
    h.fillStyle = q; h.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(c), bumpMap = new THREE.CanvasTexture(b);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

/** Losetas hexagonales del escudo térmico (repetibles). */
function tileMaps(rx, ry) {
  const c = document.createElement('canvas'), W = 420, H = Math.round(W / Math.sqrt(3));
  c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#3a3d44'; g.fillRect(0, 0, W, H);
  let s = 5; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const cols = 6, rows = 2, w = W / cols, hh = H / rows, r = w * 2 / 3;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const tone = 24 + rnd() * 18 | 0, x = i * w, y = (j + (i % 2 ? 0.5 : 0)) * hh;
    for (const [dx, dy] of [[0, 0], [W, 0], [0, H], [0, -H], [W, H]]) {
      g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(x + dx + Math.cos(k * Math.PI / 3) * r * 0.93, y + dy + Math.sin(k * Math.PI / 3) * r * 0.93);
      g.closePath(); g.fillStyle = `rgb(${tone},${tone + 1},${tone + 4})`; g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}

const steelOf = (name, meters) => new THREE.MeshStandardMaterial({
  name, color: 0xdfe3e8, roughness: 0.3, metalness: 0.88, bumpScale: 1.4, side: THREE.DoubleSide, ...steelMaps(meters)
});
const M = {
  steel: new THREE.MeshStandardMaterial({ name: 'steel', color: 0xd9dde2, roughness: 0.3, metalness: 0.88, side: THREE.DoubleSide }),
  steel_booster: steelOf('steel_booster', 65),
  steel_ship: steelOf('steel_ship', 30),
  steel_dark: new THREE.MeshStandardMaterial({ name: 'steel_dark', color: 0x99a0a8, roughness: 0.42, metalness: 0.8, side: THREE.DoubleSide }),
  tile_black: new THREE.MeshStandardMaterial({ name: 'tile_black', color: 0x24262b, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide }),
  tile_hull: new THREE.MeshStandardMaterial({ name: 'tile_hull', color: 0xffffff, roughness: 0.92, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide, map: tileMaps(6, 26) }),
  tile_nose: new THREE.MeshStandardMaterial({ name: 'tile_nose', color: 0xffffff, roughness: 0.92, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide, map: tileMaps(6, 19) }),
  engine_black: new THREE.MeshStandardMaterial({ name: 'engine_black', color: 0x6d7178, roughness: 0.36, metalness: 0.82, side: THREE.DoubleSide }),
  plumbing: new THREE.MeshStandardMaterial({ name: 'plumbing', color: 0x575b62, roughness: 0.42, metalness: 0.75 }),
  void_black: new THREE.MeshStandardMaterial({ name: 'void_black', color: 0x0b0c0e, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
};

const R = 4.5;           // hull radius (9 m diameter)
const BOOSTER_TOP = 69;  // top of booster barrel
const HOT_RING_TOP = 71.5;
const SHIP_BARREL_TOP = 102;
const NOSE_TOP = 124;

function mesh(name, geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  return m;
}

/** Simplified Raptor: bell nozzle + throat + powerhead block + turbo plumbing. */
function raptor(name, exitR, len, vacuum) {
  const g = new THREE.Group();
  g.name = name;
  const throatR = exitR * 0.34;
  // bell: lathe so the contour flares like a real nozzle
  const pts = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = throatR + (exitR - throatR) * Math.pow(t, vacuum ? 0.62 : 0.78);
    pts.push(new THREE.Vector2(r, -len * t));
  }
  g.add(mesh(name + '_bell', new THREE.LatheGeometry(pts, 40), M.engine_black));
  g.add(mesh(name + '_throat', new THREE.CylinderGeometry(throatR * 0.9, throatR, len * 0.18, 24), M.engine_black));
  const head = mesh(name + '_powerhead', new THREE.CylinderGeometry(throatR * 1.35, throatR * 1.2, len * 0.3, 20), M.plumbing);
  head.position.y = len * 0.22;
  g.add(head);
  const dome = mesh(name + '_dome', new THREE.SphereGeometry(throatR * 1.15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.plumbing);
  dome.position.y = len * 0.36;
  g.add(dome);
  // two turbopumps flanking the powerhead
  for (const s of [-1, 1]) {
    const p = mesh(name + '_turbopump', new THREE.CylinderGeometry(throatR * 0.5, throatR * 0.5, len * 0.26, 16), M.plumbing);
    p.position.set(s * throatR * 1.5, len * 0.14, 0);
    g.add(p);
    const duct = mesh(name + '_duct', new THREE.TorusGeometry(throatR * 0.85, throatR * 0.2, 10, 20, Math.PI * 1.1), M.plumbing);
    duct.rotation.set(Math.PI / 2, 0, s * 0.4);
    duct.position.set(s * throatR * 0.9, -len * 0.1, 0);
    g.add(duct);
  }
  return g;
}

function ring(count, radius, y, build, phase = 0) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * Math.PI * 2;
    const o = build(i);
    o.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    out.push(o);
  }
  return out;
}

/** Raised raceway / chine strip running along a hull section. */
function raceway(name, angle, y0, y1, width = 0.55, depth = 0.35) {
  const h = y1 - y0;
  const m = mesh(name, new THREE.BoxGeometry(width, h, depth), M.steel_dark);
  m.position.set(Math.cos(angle) * (R + depth * 0.3), (y0 + y1) / 2, Math.sin(angle) * (R + depth * 0.3));
  m.rotation.y = -angle;
  return m;
}

/** Aleta rejilla calada; la rejilla se abre en vertical, por donde pasa el aire. */
function gridFinGeo(L, W, T, cell, bar) {
  const x0 = 0.8, sh = new THREE.Shape();
  sh.moveTo(x0, -W / 2); sh.lineTo(L * 0.8, -W / 2); sh.lineTo(L, -W * 0.27);
  sh.lineTo(L, W * 0.27); sh.lineTo(L * 0.8, W / 2); sh.lineTo(x0, W / 2); sh.closePath();
  const h = (cell - bar) / 2, inside = (x, y) => {
    if (x < x0 + 0.12 || x > L - 0.12 || Math.abs(y) > W / 2 - 0.12) return false;
    return x <= L * 0.8 || Math.abs(y) < W / 2 - (x - L * 0.8) / (L * 0.2) * W * 0.23 - 0.12;
  };
  for (let i = 0; i < 40; i++) for (let j = -20; j <= 20; j++) {
    const cx = x0 + i * cell / 2, cy = (j + (i % 2 ? 0.5 : 0)) * cell;
    if (![[h, 0], [-h, 0], [0, h], [0, -h]].every(([a, b]) => inside(cx + a, cy + b))) continue;
    const p = new THREE.Path();
    p.moveTo(cx + h, cy); p.lineTo(cx, cy + h); p.lineTo(cx - h, cy); p.lineTo(cx, cy - h); p.closePath();
    sh.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
  g.translate(0, 0, -T / 2); g.rotateX(-Math.PI / 2);
  return g;
}

/** Aleta aerodinámica: placa VERTICAL, paralela al eje de la nave y abisagrada al
 *  borde del escudo. outline va en (hacia afuera, altura). La cara que mira al
 *  escudo (-z) lleva losetas y la otra es de acero. */
function flap(name, outline, thick, angle, y) {
  const g = new THREE.Group();
  g.name = name;
  const sh = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b)));
  const plate = (t, z, mat, suffix) => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 2 });
    geo.translate(0, 0, z);
    g.add(mesh(name + suffix, geo, mat));
  };
  const s = Math.cos(angle) < 0 ? 1 : -1;               // de qué lado de la placa queda el escudo
  plate(thick * 0.45, s > 0 ? 0.05 : -thick * 0.45 - 0.05, M.tile_black, '_tiles');
  plate(thick * 0.45, s > 0 ? -thick * 0.45 - 0.05 : 0.05, M.steel, '_panel');
  const y0 = outline[0][1], y1 = outline[outline.length - 1][1];
  const hinge = mesh(name + '_hinge', new THREE.CapsuleGeometry(0.42, y1 - y0 - 0.6, 8, 20), M.steel_dark);
  hinge.position.set(0.2, (y0 + y1) / 2, 0);
  g.add(hinge);
  g.position.set(Math.cos(angle) * R, y, Math.sin(angle) * R);
  g.rotation.y = -angle;
  return g;
}

export function buildStarship() {
  const stack = new THREE.Group();
  stack.name = 'starship_full_stack';

  /* ---------- Super Heavy booster ---------- */
  const booster = new THREE.Group();
  booster.name = 'super_heavy_booster';
  stack.add(booster);

  const skirtH = 4.2;
  const skirtBase = 0.9;   // bells reach below the skirt, as on the real booster
  booster.add((() => {
    const m = mesh('booster_engine_skirt', new THREE.CylinderGeometry(R, R * 0.985, skirtH, 64, 1, true), M.steel_dark);
    m.position.y = skirtBase + skirtH / 2;
    m.material.side = THREE.DoubleSide;
    return m;
  })());
  booster.add((() => {
    const m = mesh('booster_barrel', new THREE.CylinderGeometry(R, R, BOOSTER_TOP - skirtH - skirtBase, 96, 1, true), M.steel_booster);
    m.position.y = skirtBase + skirtH + (BOOSTER_TOP - skirtH - skirtBase) / 2;
    m.material.side = THREE.DoubleSide;
    return m;
  })());
  booster.add((() => {
    const m = mesh('booster_thrust_dome', new THREE.SphereGeometry(R * 0.98, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), M.steel_dark);
    m.position.y = skirtBase + skirtH + 0.2;
    return m;
  })());

  // 33 Raptors: 3 gimbaling center, 10 mid ring, 20 outer ring
  const engines = new THREE.Group();
  engines.name = 'booster_raptors';
  booster.add(engines);
  // tobera de 1,3 m de diámetro: es lo que permite que entren 33 sin tocarse
  const engLen = 2.0, engR = 0.6, engTop = 2.0;
  let n = 0;
  const place = (count, radius) =>
    ring(count, radius, engTop, () => raptor('raptor_' + (++n), engR, engLen, false)).forEach((e) => engines.add(e));
  place(3, 0.85);
  place(10, 2.3);
  place(20, 3.83);

  // hull detail: raceways + downcomer fairing
  booster.add(raceway('booster_raceway_a', 0.35, skirtH, BOOSTER_TOP - 1.5));
  booster.add(raceway('booster_raceway_b', 0.62, skirtH + 6, BOOSTER_TOP - 1.5, 0.9, 0.5));
  booster.add(raceway('booster_raceway_c', -0.25, skirtH + 2, BOOSTER_TOP - 14, 0.7, 0.45));
  booster.add((() => {
    const m = mesh('booster_lox_fairing', new THREE.CylinderGeometry(0.95, 0.95, 22, 24, 1, false, 0, Math.PI), M.steel_dark);
    m.position.set(Math.cos(1.1) * (R - 0.1), skirtH + 8, Math.sin(1.1) * (R - 0.1));
    m.rotation.y = -1.1 + Math.PI / 2;
    return m;
  })());

  // 4 grid fins near the top
  const finGeo = gridFinGeo(6.0, 4.0, 0.55, 0.78, 0.17);
  const fins = new THREE.Group();
  fins.name = 'grid_fins';
  booster.add(fins);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const f = new THREE.Group();
    f.name = 'grid_fin_' + (i + 1);
    f.add(mesh('grid_fin_lattice_' + (i + 1), finGeo, M.steel));
    const root = mesh('grid_fin_root_' + (i + 1), new THREE.CylinderGeometry(0.42, 0.55, 1.5, 20), M.steel_dark);
    root.rotation.z = Math.PI / 2; root.position.x = 0.35;
    f.add(root);
    f.position.set(Math.cos(a) * R, BOOSTER_TOP - 5.5, Math.sin(a) * R);
    f.rotation.y = -a;
    fins.add(f);
  }

  // hot-stage ring: vented lattice collar at the booster's top
  const hot = new THREE.Group();
  hot.name = 'hot_stage_ring';
  booster.add(hot);
  // interior oscuro y puntales a la vista: por los huecos escapa el gas de los
  // motores de la nave, que se encienden antes de separarse
  hot.add((() => {
    const m = mesh('hot_stage_core', new THREE.CylinderGeometry(R * 0.93, R * 0.93, HOT_RING_TOP - BOOSTER_TOP, 64, 1, true), M.void_black);
    m.position.y = (BOOSTER_TOP + HOT_RING_TOP) / 2;
    return m;
  })());
  for (const y of [BOOSTER_TOP + 0.15, HOT_RING_TOP - 0.15]) {
    const m = mesh('hot_stage_hoop', new THREE.CylinderGeometry(R * 1.015, R * 1.015, 0.34, 96), M.steel_dark);
    m.position.y = y; hot.add(m);
  }
  ring(36, R * 0.985, (BOOSTER_TOP + HOT_RING_TOP) / 2, (i) =>
    mesh('hot_stage_strut_' + i, new THREE.BoxGeometry(0.3, HOT_RING_TOP - BOOSTER_TOP, 0.26), M.steel)
  ).forEach((v, i) => { v.rotation.y = -((i / 36) * Math.PI * 2); hot.add(v); });

  /* ---------- Starship upper stage ---------- */
  const ship = new THREE.Group();
  ship.name = 'starship_upper_stage';
  stack.add(ship);

  const shipBase = HOT_RING_TOP;
  ship.add((() => {
    const m = mesh('ship_barrel', new THREE.CylinderGeometry(R, R, SHIP_BARREL_TOP - shipBase, 96, 1, true), M.steel_ship);
    m.position.y = shipBase + (SHIP_BARREL_TOP - shipBase) / 2;
    m.material.side = THREE.DoubleSide;
    return m;
  })());

  // ogive nose
  const nosePts = [];
  const noseH = NOSE_TOP - SHIP_BARREL_TOP;
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = R * Math.pow(Math.cos(t * Math.PI * 0.5), 0.62);
    nosePts.push(new THREE.Vector2(Math.max(r, 0.001), SHIP_BARREL_TOP + noseH * t));
  }
  ship.add(mesh('ship_nose_cone', new THREE.LatheGeometry(nosePts, 64), M.steel));

  // windward heat-shield tiles (media cáscara oscura: la cara que recibe el calor del reingreso)
  ship.add((() => {
    const m = mesh('heat_shield_tiles_hull', new THREE.CylinderGeometry(R + 0.06, R + 0.06, SHIP_BARREL_TOP - shipBase - 0.4, 64, 1, true, Math.PI * 0.5, Math.PI), M.tile_hull);
    m.position.y = shipBase + (SHIP_BARREL_TOP - shipBase) / 2;
    m.material.side = THREE.DoubleSide;
    return m;
  })());
  ship.add((() => {
    const pts = nosePts.map((p) => new THREE.Vector2(p.x * 1.012 + 0.02, p.y));
    const m = mesh('heat_shield_tiles_nose', new THREE.LatheGeometry(pts, 64, Math.PI * 0.5, Math.PI), M.tile_nose);
    m.material.side = THREE.DoubleSide;
    return m;
  })());

  // dos pares de aletas: grandes atrás, chicas junto a la nariz
  const aft = [[0, 0], [4.4, 0.5], [4.4, 5.6], [2.2, 9.4], [0, 11.6]];
  const fwd = [[0, 0], [2.7, 0.5], [2.9, 3.6], [1.7, 5.8], [0, 7.0]];
  ship.add(flap('aft_flap_port', aft, 0.6, 0.04, shipBase + 1.2));
  ship.add(flap('aft_flap_starboard', aft, 0.6, Math.PI - 0.04, shipBase + 1.2));
  ship.add(flap('forward_flap_port', fwd, 0.5, 0.42, SHIP_BARREL_TOP - 3.6));
  ship.add(flap('forward_flap_starboard', fwd, 0.5, Math.PI - 0.42, SHIP_BARREL_TOP - 3.6));

  // hull detail
  ship.add((() => {
    const m = mesh('ship_raceway', new THREE.BoxGeometry(0.5, SHIP_BARREL_TOP - shipBase - 6, 0.32), M.steel_dark);
    m.position.set(Math.cos(0.15) * (R + 0.1), shipBase + (SHIP_BARREL_TOP - shipBase) / 2, Math.sin(0.15) * (R + 0.1));
    m.rotation.y = -0.15;
    return m;
  })());
  ring(2, R + 0.12, shipBase + (SHIP_BARREL_TOP - shipBase) / 2 + 2, (i) =>
    mesh('ship_header_line_' + i, new THREE.BoxGeometry(0.22, SHIP_BARREL_TOP - shipBase - 14, 0.22), M.steel_dark), -0.35
  ).forEach((o, i) => { o.rotation.y = 0.35 - i * Math.PI; ship.add(o); });

  // 3 sea-level + 3 vacuum Raptors tucked in the ship's aft
  const shipEngines = new THREE.Group();
  shipEngines.name = 'ship_raptors';
  ship.add(shipEngines);
  ring(3, 0.85, shipBase + 3.0, (i) => raptor('ship_raptor_sl_' + (i + 1), 0.6, 2.0, false), 0.5)
    .forEach((e) => shipEngines.add(e));
  ring(3, 2.9, shipBase + 3.6, (i) => raptor('ship_raptor_vac_' + (i + 1), 1.15, 3.0, true), 0.5 + Math.PI / 3)
    .forEach((e) => shipEngines.add(e));
  ship.add((() => {
    const m = mesh('ship_aft_skirt', new THREE.CylinderGeometry(R * 0.99, R * 0.99, 1.4, 64, 1, true), M.steel_dark);
    m.position.y = shipBase + 0.7;
    m.material.side = THREE.DoubleSide;
    return m;
  })());

  // Rótulo negro "STARSHIP" sobre la cara limpia del Super Heavy.
  // Se ubica lejos de los raceways para que permanezca legible en la vista inicial.
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 256;
  labelCanvas.height = 1024;
  const labelContext = labelCanvas.getContext('2d');
  labelContext.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
  labelContext.translate(labelCanvas.width / 2, labelCanvas.height / 2);
  labelContext.scale(1, 1.15);
  labelContext.rotate(Math.PI / 2);
  labelContext.fillStyle = '#05070a';
  labelContext.font = '700 116px "Inter", Arial, sans-serif';
  labelContext.textAlign = 'center';
  labelContext.textBaseline = 'middle';
  labelContext.letterSpacing = '14px';
  labelContext.fillText('STARSHIP', 0, 0);

  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = 8;

  // curvado sobre el casco, no un cartel plano apoyado
  const wordmark = mesh(
    'starship_wordmark',
    new THREE.CylinderGeometry(R + 0.03, R + 0.03, 16, 32, 1, true, 0.42 - 0.3, 0.6),
    new THREE.MeshStandardMaterial({
      name: 'starship_wordmark_black', map: labelTexture, transparent: true,
      roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    })
  );
  wordmark.position.set(0, 40, 0);
  wordmark.renderOrder = 2;
  booster.add(wordmark);

  return stack;
}
