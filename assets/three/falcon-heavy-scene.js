import * as THREE from 'three';

// Falcon Heavy. Medidas en metros: 0 = boca de los motores, 70 = punta de la cofia.
// El dibujo, la cámara y las medidas los resuelve assets/three/plano-cohete.js
const R = 1.83;
const LADO = 4.27;   // del eje central al eje de cada lateral: 12,2 m de ancho total

function construir(t, cohete) {
  const arriba = new THREE.Group();
  cohete.add(arriba);
  const abrirCofia = PlanoCohete.cofia(t, arriba, 'fairing', 56.9, 70);
  t.revol(arriba, 'stage2', [[0.6, 47.7], [R, 47.7], [R, 56.9]], { anillos: [47.7, 56.9] });
  t.revol(arriba, 'stage2', t.campana(1.25, 43.4, 4.3), { seg: 28 });

  const patas = [];
  const nucleos = [-1, 0, 1].map((lado) => {
    const g = new THREE.Group();
    const id = lado ? 'boosters' : 'centerCore';
    if (lado) {
      // los laterales son primeras etapas de Falcon 9 rematadas en punta
      t.revol(g, id, [[0.05, 1.6], [R, 1.6], [R, 41]].concat(t.ojiva(R, 41, 4.6, 14)), { anillos: [1.6, 3.4, 41] });
    } else {
      t.revol(g, id, [[0.05, 1.6], [R, 1.6], [R, 47.7]], { anillos: [1.6, 3.4, 41, 47.7] });
      // anclajes que lo unen con los laterales
      [-1, 1].forEach((s) => [3.2, 40].forEach((y) => t.caja(g, id, 0.8, 0.7, 0.7, s * (R + 0.35), y, 0)));
    }
    // 27 motores: nueve por núcleo, ocho alrededor y uno en el centro
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI * 2, r = i === 8 ? 0 : 1.25;
      t.revol(g, 'engines', t.campana(0.46, 0, 1.6), { x: Math.cos(a) * r, z: Math.sin(a) * r, seg: 18, anillos: [0] });
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      t.rejilla(g, 'recovery', R, lado ? 39 : 42.6, 2, 1.5, a, 5);
      patas.push(t.pata(g, 'recovery', R, 2, 8.2, a));
    }
    cohete.add(g);
    return { g, lado };
  });

  return (v) => {
    abrirCofia(v.cofia);
    arriba.position.y = (v.separa * 5.6 + v.aterriza * 70) * t.e;
    nucleos.forEach(({ g, lado }) => {
      g.position.x = lado * (LADO + v.laterales * 3.2 + v.aterriza * 16) * t.e;
      g.rotation.z = -lado * v.laterales * 0.03;
    });
    patas.forEach((mover) => mover(v.aterriza));
  };
}

PlanoCohete.iniciar(THREE, {
  prefijo: 'falconheavy',
  color: 0x3b82f6,
  escala: 14.5 / 70,
  giroInicial: 0.5,
  pasos: ['fairing', 'stage2', 'boosters', 'centerCore', 'engines', 'recovery'],
  // y = altura que se mira, d = distancia, sube = cuánto más alta está la cámara
  vistas: [
    { y: 13.0, d: 7.0, semiancho: 1.85 },
    { y: 11.0, d: 7.4, semiancho: 1.4 },
    { y: 4.9, d: 16.5, semiancho: 2.6, semialto: 5.0, frente: 0 },
    { y: 5.1, d: 16.5, semiancho: 1.9, semialto: 5.0, frente: 0 },
    { y: 0.5, d: 6.0, semiancho: 1.5, sube: -3.4 },
    { y: 4.7, d: 18.0, semiancho: 6.6, sube: 1.5, frente: 0 },
  ],
  poses: { fairing: { cofia: 1 }, stage2: { separa: 1 }, boosters: { laterales: 1 }, recovery: { aterriza: 1 } },
  medidas: {
    fairing: () => [{ alto: [56.9, 70], r: 7.6, texto: '13 m' }, { ancho: 5.2, y: 55.6, texto: '5,2 m' }],
    stage2: (v) => [{ ancho: 3.7, y: 52.5 + v.separa * 5.6, texto: '3,7 m' }],
    boosters: () => [{ alto: [0, 45.6], r: 14.5, texto: 'unos 45 m' }],
    centerCore: () => [{ alto: [0, 47.7], r: 12, texto: 'casi 50 m' }, { ancho: 3.7, y: 24, texto: '3,7 m' }],
    engines: () => [{ ancho: 12.2, y: 7, texto: '12,2 m' }],
    recovery: () => [{ alto: [0, 47.7], r: 5.2, texto: 'casi 50 m' }],
  },
  construir,
});
