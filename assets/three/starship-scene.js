import * as THREE from 'three';

// Starship + Super Heavy. Medidas en metros: 0 = boca de los motores, 121 = punta de la nave.
// El dibujo, la cámara y las medidas los resuelve assets/three/plano-cohete.js
const R = 4.5;
const N = 71;        // altura a la que empieza la nave

function construir(t, cohete) {
  const nave = new THREE.Group();
  cohete.add(nave);

  // Nariz: bahía de carga y punta. La mitad que recibe el calor lleva baldosas
  t.revol(nave, 'nose', [[R, N + 33], [R, N + 38]].concat(t.ojiva(R, N + 38, 12)), { anillos: [N + 33], loseta: 0.75 });
  const compuerta = [];
  [[-0.55, 34.2], [0.55, 34.2], [0.55, 36.6], [-0.55, 36.6], [-0.55, 34.2]].forEach(([a, y], i, l) => {
    if (i && l[i - 1][1] === y) {
      for (let k = 1; k < 10; k++) { const b = l[i - 1][0] + (a - l[i - 1][0]) * k / 10; compuerta.push([Math.sin(b) * R * 1.004, N + y, Math.cos(b) * R * 1.004]); }
    }
    compuerta.push([Math.sin(a) * R * 1.004, N + y, Math.cos(a) * R * 1.004]);
  });
  t.trazo(nave, 'nose', compuerta);

  // Dos aletas delanteras y dos traseras, más grandes
  [0, Math.PI].forEach((a) => {
    t.placa(nave, 'flaps', [[2.6, N + 36.5], [7.4, N + 37.4], [7.4, N + 41], [2.6, N + 46]], 0.5, a);
    t.placa(nave, 'flaps', [[3.6, N + 0.8], [8.5, N + 1.2], [8.5, N + 7.6], [4.4, N + 13.5], [3.6, N + 13.5]], 0.6, a);
  });

  t.revol(nave, 'shipTanks', [[R, N + 4.5], [R, N + 33]], { anillos: [N + 4.5, N + 19, N + 33], loseta: 0.75 });

  // 3 Raptor normales en el centro y 3 Raptor Vacuum, de campana más ancha, alrededor
  t.revol(nave, 'shipEngines', [[0.05, N + 4], [R, N + 4], [R, N + 4.5]], { anillos: [] });
  t.revol(nave, 'shipEngines', [[R, N], [R, N + 4.5]], { anillos: [N] });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, b = a + Math.PI / 3;
    t.revol(nave, 'shipEngines', t.campana(0.65, N + 0.9, 3.1), { x: Math.cos(a) * 1.05, z: Math.sin(a) * 1.05, seg: 20, anillos: [N + 0.9], oculta: true });
    t.revol(nave, 'shipEngines', t.campana(1.15, N + 0.2, 3.8), { x: Math.cos(b) * 2.85, z: Math.sin(b) * 2.85, seg: 26, anillos: [N + 0.2], oculta: true });
  }

  // Super Heavy, con el anillo de hot-staging arriba
  t.revol(cohete, 'booster', [[0.05, 2.2], [R, 2.2], [R, 68]], { anillos: [2.2, 68] });
  t.revol(cohete, 'booster', [[R, 68], [R, 71], [0.05, 71]], { anillos: [71] });
  const ranuras = 24;
  for (let i = 0; i < ranuras; i++) {
    const a = (i / ranuras) * Math.PI * 2;
    t.trazo(cohete, 'booster', [[Math.sin(a) * R * 1.004, 68, Math.cos(a) * R * 1.004], [Math.sin(a) * R * 1.004, 71, Math.cos(a) * R * 1.004]]);
  }
  for (let i = 0; i < 4; i++) t.rejilla(cohete, 'booster', R, 65, 4, 3.4, (i / 4) * Math.PI * 2 + Math.PI / 4, 6);
  // pivotes que apoyan sobre los brazos de la torre
  [-1, 1].forEach((s) => t.caja(cohete, 'booster', 1.1, 0.7, 0.7, s * (R + 0.5), 61, 0));

  // 33 Raptor: 3 en el centro, 10 en el medio y 20 afuera
  [[3, 0.95], [10, 2.45], [20, 3.85]].forEach(([n, r]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      t.revol(cohete, 'boosterEngines', t.campana(0.58, 0, 2.2), { x: Math.cos(a) * r, z: Math.sin(a) * r, seg: 16, anillos: [0] });
    }
  });

  return (v) => { nave.position.y = v.separa * 13 * t.e; };
}

PlanoCohete.iniciar(THREE, {
  prefijo: 'starship',
  color: 0x38bdf8,
  escala: 15.4 / 121,
  giroInicial: 0.9,
  pasos: ['nose', 'flaps', 'shipTanks', 'shipEngines', 'booster', 'boosterEngines'],
  // y = altura que se mira, d = distancia, sube = cuánto más alta está la cámara
  vistas: [
    { y: 13.9, d: 6.4, semiancho: 1.2 },
    { y: 12.2, d: 10.6, semiancho: 1.3, semialto: 3.4, frente: 0 },
    { y: 11.4, d: 8.6, semiancho: 1.3, semialto: 2.1, frente: Math.PI * 0.7, vuelta: Math.PI * 2 },
    { y: 10.9, d: 4.6, semiancho: 0.95, sube: -3.3 },
    { y: 4.8, d: 15.8, semiancho: 1.5, semialto: 4.9 },
    { y: 0.25, d: 3.8, semiancho: 0.85, sube: -2.8 },
  ],
  poses: { shipEngines: { separa: 1 } },
  medidas: {
    nose: () => [{ ancho: 9, y: N + 31.5, texto: '9 m' }],
    flaps: () => [{ alto: [N, N + 50], r: 13, texto: '50 m' }],
    shipTanks: () => [{ ancho: 9, y: N + 24, texto: '9 m' }],
    shipEngines: (v) => [{ ancho: 9, y: N + 7 + v.separa * 13, texto: '9 m' }],
    booster: () => [{ alto: [0, 71], r: 11, texto: '71 m' }, { ancho: 9, y: 34, texto: '9 m' }],
    boosterEngines: () => [{ ancho: 9, y: 5, texto: '9 m' }],
  },
  construir,
});
