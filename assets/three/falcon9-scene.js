import * as THREE from 'three';

// Falcon 9. Medidas en metros: 0 = boca de los motores, 70 = punta de la cofia.
// El dibujo, la cámara y las medidas los resuelve assets/three/plano-cohete.js
const R = 1.83;

function construir(t, cohete) {
  const arriba = new THREE.Group();
  cohete.add(arriba);

  const abrirCofia = PlanoCohete.cofia(t, arriba, 'fairing', 56.9, 70);
  t.revol(arriba, 'stage2', [[0.6, 47.7], [R, 47.7], [R, 56.9]], { anillos: [47.7, 56.9] });
  t.revol(arriba, 'stage2', t.campana(1.25, 43.4, 4.3), { seg: 28 });

  t.revol(cohete, 'interstage', [[R, 41], [R, 47.7]]);
  t.revol(cohete, 'stage1', [[0.05, 1.6], [R, 1.6], [R, 41]], { anillos: [1.6, 3.4, 41] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 2, r = i === 8 ? 0 : 1.25;      // ocho alrededor y uno en el centro
    t.revol(cohete, 'stage1', t.campana(0.46, 0, 1.6), { x: Math.cos(a) * r, z: Math.sin(a) * r, seg: 18, anillos: [0] });
  }
  const patas = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    t.rejilla(cohete, 'fins', R, 42.6, 2, 1.5, a, 5);
    return t.pata(cohete, 'legs', R, 2, 8.2, a);
  });

  return (v) => {
    abrirCofia(v.cofia);
    arriba.position.y = v.separa * 5.6 * t.e;
    patas.forEach((mover) => mover(v.patas));
  };
}

PlanoCohete.iniciar(THREE, {
  prefijo: 'falcon9',
  color: 0x3b82f6,
  escala: 14.5 / 70,
  giroInicial: 0.35,
  pasos: ['fairing', 'stage2', 'interstage', 'stage1', 'fins', 'legs'],
  // y = altura que se mira, d = distancia, sube = cuánto más alta está la cámara
  vistas: [
    { y: 13.0, d: 7.0, semiancho: 1.85 },
    { y: 11.0, d: 7.4, semiancho: 1.0 },
    { y: 9.5, d: 5.6, semiancho: 1.0 },
    { y: 4.9, d: 16.0, semiancho: 1.4, semialto: 5.0 },
    { y: 8.8, d: 4.4, semiancho: 1.1, sube: 1.7 },
    { y: 0.9, d: 7.4, semiancho: 2.2, sube: 0.5 },
  ],
  poses: { fairing: { cofia: 1 }, stage2: { separa: 1 }, interstage: { separa: { fijo: 1 } }, legs: { patas: 1 } },
  medidas: {
    fairing: () => [{ alto: [56.9, 70], r: 7.6, texto: '13 m' }, { ancho: 5.2, y: 55.6, texto: '5,2 m' }],
    stage2: (v) => [{ ancho: 3.7, y: 52.5 + v.separa * 5.6, texto: '3,7 m' }],
    interstage: () => [{ ancho: 3.7, y: 44.4, texto: '3,7 m' }],
    stage1: () => [{ alto: [0, 47.7], r: 9.5, texto: 'casi 50 m' }, { ancho: 3.7, y: 24, texto: '3,7 m' }],
    fins: () => [{ ancho: 3.7, y: 45.4, texto: '3,7 m' }],
    legs: () => [{ ancho: 18, y: -2.4, texto: 'unos 18 m' }],
  },
  construir,
});
