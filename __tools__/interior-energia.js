/* Interiores animados de los modelos de energía (generador por inducción y celda solar).
   FUENTE ÚNICA: se edita acá y se incrusta en cada modelo con
     node __tools__/inyectar-interior.cjs
   Script clásico, sin red. No usar acento grave ni la secuencia dólar-llave:
   en los modelos empaquetados el texto viaja dentro de String.raw.

   Física del generador (un par de polos, seis bobinas cada 60°):
     flujo en la bobina i        Φi = cos(θi − φ)          φ = ángulo del rotor
     tensión inducida (Faraday)  Ei = −dΦi/dt = −ω·sen(θi − φ)
     vaivén de las cargas        ∫E dt ∝ −Φi               (amplitud fija, no depende de ω)
   Si el rotor se detiene, ω = 0 y no hay tensión: el campo tiene que CAMBIAR. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var AMBAR = [1, 0.62, 0.12], CELESTE = [0.12, 0.72, 1];

  function mat(T, color, o) {
    o = o || {};
    var m = new T.MeshStandardMaterial({
      color: color, roughness: o.rough === undefined ? 0.42 : o.rough, metalness: o.metal === undefined ? 0.35 : o.metal,
      emissive: o.emi === undefined ? color : o.emi, emissiveIntensity: o.ei === undefined ? 0.22 : o.ei
    });
    if (o.op !== undefined) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; m.side = T.DoubleSide; }
    m.userData.sinRealce = true;
    return m;
  }
  function pieza(T, padre, geo, m, x, y, z) {
    var k = new T.Mesh(geo, m); k.position.set(x || 0, y || 0, z || 0);
    k.castShadow = false; k.receiveShadow = false; k.userData.sinSombra = true; padre.add(k); return k;
  }
  // cilindro acostado sobre el eje X
  function barra(T, padre, r, largo, m, x, abierto) {
    var k = pieza(T, padre, new T.CylinderGeometry(r, r, largo, 40, 1, !!abierto), m, x, 0, 0);
    k.rotation.z = Math.PI / 2; return k;
  }
  // extruye un perfil (y,z) a lo largo de X, centrado
  function extruirX(T, forma, largo) {
    var g = new T.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false, curveSegments: 24 });
    g.translate(0, 0, -largo / 2);
    g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)));
    return g;
  }
  function curva(T, pts, cerrada) { return new T.CatmullRomCurve3(pts, !!cerrada, 'catmullrom', 0.12); }

  var rotulos = [], etiquetasActivas = false;
  function rotulo(T, padre, texto, desde, hasta, alto) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), f = '600 44px Inter, Helvetica, Arial, sans-serif';
    g.font = f; c.width = Math.ceil(g.measureText(texto).width) + 48; c.height = 76;
    g.fillStyle = 'rgba(10,15,22,.86)'; g.fillRect(0, 0, c.width, 76);
    g.fillStyle = '#ffd38a'; g.fillRect(0, 0, 6, 76);
    g.fillStyle = '#f6f3ec'; g.font = f; g.textBaseline = 'middle'; g.fillText(texto, 26, 40);
    var tex = new T.CanvasTexture(c); tex.anisotropy = 4;
    if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
    var s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    s.scale.set(alto * c.width / 76, alto, 1); s.position.set(desde[0], desde[1], desde[2]); s.renderOrder = 30; padre.add(s);
    var l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(desde[0], desde[1], desde[2]), new T.Vector3(hasta[0], hasta[1], hasta[2])]),
      new T.LineBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0.8, depthTest: false, fog: false }));
    l.renderOrder = 29; padre.add(l);
    s.visible = l.visible = etiquetasActivas;
    rotulos.push(s, l);
    return s;
  }
  function letra(T, txt) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = '800 104px Inter, Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 70);
    var m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    m.userData.sinRealce = true; return m;
  }

  /* ── Generador: rotor imantado que gira dentro de bobinas fijas. Eje = X ── */
  function crearGenerador(T, o) {
    o = o || {};
    var L = o.largo || 2.6, R = 1.5, RB = 1.2, RM = 0.92;
    var G = new T.Group(), rotor = new T.Group(); G.add(rotor);
    var acero = mat(T, 0x9aa5ae, { metal: 0.6, ei: 0.12 });

    // estator: carcasa translúcida con aros y barras de sostén
    barra(T, G, R, L, mat(T, 0xa9c4d6, { op: 0.07, metal: 0.1, ei: 0.1 }), 0, true).renderOrder = 6;
    [-1, 1].forEach(function (s) { pieza(T, G, new T.TorusGeometry(R, 0.055, 10, 64), acero, s * L / 2).rotation.y = Math.PI / 2; });
    for (var b = 0; b < 6; b++) {
      var tb = (b + 0.5) * TAU / 6, q = pieza(T, G, new T.BoxGeometry(L, 0.07, 0.07), acero, 0, Math.cos(tb) * R, Math.sin(tb) * R);
      q.rotation.x = tb;
    }

    // seis bobinas: 0-3, 1-4 y 2-5 forman las tres fases
    var bobinas = [], N = 9;
    for (var i = 0; i < 6; i++) {
      var th = i * TAU / 6, m = mat(T, 0xc57a3e, { metal: 0.5, rough: 0.35, emi: 0x000000, ei: 1 }), ref = null;
      [[0.43, 0.14], [0.33, 0.3], [0.23, 0.46]].forEach(function (v) {
        var a = v[0], h = L / 2 - v[1], pts = [];
        // recorrido positivo según la normal saliente: primero θ, después x
        [[-h, -a], [-h, 0], [-h, a], [0, a], [h, a], [h, 0], [h, -a], [0, -a]].forEach(function (e) {
          pts.push(new T.Vector3(e[0], RB * Math.cos(th + e[1]), RB * Math.sin(th + e[1])));
        });
        var cv = curva(T, pts, true);
        pieza(T, G, new T.TubeGeometry(cv, 72, 0.062, 8, true), m);
        if (!ref) ref = cv;
      });
      bobinas.push({ th: th, mat: m, curva: ref });
    }
    var electrones = new T.InstancedMesh(new T.SphereGeometry(0.075, 10, 8), new T.MeshBasicMaterial({ color: 0xfff6c8, toneMapped: false }), 6 * N);
    electrones.material.userData.sinRealce = true; electrones.userData.sinSombra = true; electrones.frustumCulled = false; G.add(electrones);

    // rotor: eje, núcleo y dos polos
    barra(T, rotor, 0.17, L + 0.7, acero, 0);
    barra(T, rotor, 0.46, L - 0.3, mat(T, 0x59636c, { metal: 0.5, ei: 0.12 }), 0);
    [[0, 0xe0444b, 'N'], [Math.PI, 0x3f86e8, 'S']].forEach(function (p) {
      var s = new T.Shape(), w = 1.25;
      s.absarc(0, 0, RM, p[0] - w, p[0] + w, false); s.absarc(0, 0, 0.47, p[0] + w, p[0] - w, true); s.closePath();
      pieza(T, rotor, extruirX(T, s, L - 0.34), mat(T, p[1], { metal: 0.15, ei: 0.45 }));
      var lm = letra(T, p[2]), sg = Math.cos(p[0]);
      [-1, 1].forEach(function (d) { // en las tapas
        var k = pieza(T, rotor, new T.PlaneGeometry(0.42, 0.42), lm, d * (L / 2 - 0.15), sg * 0.7, 0); k.rotation.y = d * Math.PI / 2;
      });
      var k2 = pieza(T, rotor, new T.PlaneGeometry(0.62, 0.62), lm, 0, sg * (RM + 0.05), 0); k2.rotation.x = -sg * Math.PI / 2;
    });
    // líneas de campo: giran con los imanes, salen del N y entran por el S
    var mc = new T.MeshBasicMaterial({ color: 0xc9b6ff, transparent: true, opacity: 0.55, depthWrite: false }); mc.userData.sinRealce = true;
    [-L * 0.3, L * 0.3].forEach(function (x) {
      [0.28, 0.75, -0.28, -0.75].forEach(function (d) {
        var pts = [], fin = d > 0 ? Math.PI - d : -Math.PI - d;
        for (var n = 0; n <= 16; n++) { var t = d + (fin - d) * n / 16; pts.push(new T.Vector3(x, 1.4 * Math.cos(t), 1.4 * Math.sin(t))); }
        pieza(T, rotor, new T.TubeGeometry(curva(T, pts, true), 80, 0.013, 5, true), mc);
        var me = (d + fin) / 2, f = pieza(T, rotor, new T.ConeGeometry(0.055, 0.17, 8), mc, x, 1.4 * Math.cos(me), 1.4 * Math.sin(me));
        f.rotation.x = Math.PI; // a mitad del arco el campo va del N (arriba) al S (abajo)
      });
    });

    if (o.rotulos) {
      rotulo(T, G, 'Bobinas (fijas)', [L * 0.3, 2.25, 0], [L * 0.2, 1.22, 0], o.rotulos);
      rotulo(T, G, 'Imán (gira)', [-L * 0.3, -2.1, 0], [-L * 0.15, -0.8, 0], o.rotulos);
    }
    // salida: tres cables, uno por fase
    var cables = [];
    if (o.salida) for (var f = 0; f < 3; f++) {
      var cv2 = new T.CatmullRomCurve3(o.salida.map(function (p) { return new T.Vector3(p[0], p[1], p[2] + (f - 1) * 0.2); }));
      var mm = mat(T, 0x6b4a34, { emi: 0x000000, ei: 1, metal: 0.2 });
      pieza(T, G, new T.TubeGeometry(cv2, 48, 0.055, 7), mm); cables.push(mm);
    }

    var M = new T.Matrix4(), P = new T.Vector3();
    // sin corriente se ve cobre; con corriente, el color de su sentido (se apaga el cobre para que no se lave)
    function tenir(m, v) { var c = v > 0 ? AMBAR : CELESTE, k = Math.min(1, Math.abs(v)), r = 1 - 0.85 * k; m.color.setRGB(0.5 * r, 0.2 * r, 0.06 * r); m.emissive.setRGB(c[0] * c[0] * k, c[1] * c[1] * k * 0.8, c[2] * c[2] * k); }
    return {
      grupo: G, rotor: rotor,
      /* phi: ángulo del rotor; w: velocidad relativa a la nominal (con signo); carga: 0 a 1 */
      actualizar: function (phi, w, carga) {
        rotor.rotation.x = phi;
        var e = [];
        for (var i = 0; i < 6; i++) {
          var B = bobinas[i], d = B.th - phi, v = -w * Math.sin(d); e.push(v);
          tenir(B.mat, v * carga);
          var u0 = 0.05 * Math.cos(d) * carga; // los electrones van al revés que la corriente convencional
          for (var j = 0; j < N; j++) { B.curva.getPointAt((((j / N + u0) % 1) + 1) % 1, P); M.makeTranslation(P.x, P.y, P.z); electrones.setMatrixAt(i * N + j, M); }
        }
        electrones.instanceMatrix.needsUpdate = true;
        var fases = [e[0], e[2], e[4]];
        cables.forEach(function (m, k) { tenir(m, fases[k] * carga); });
        return fases;
      }
    };
  }

  /* ── Multiplicadora planetaria 36/9/18: el eje de salida gira 3 veces por vuelta ── */
  function rueda(T, z, r, interior) {
    var s = new T.Shape(), ad = 0.045, n = z * 4, i;
    var perfil = [];
    for (i = 0; i < n; i++) {
      var c = Math.floor(i / 4) * TAU / z, off = [-0.30, -0.14, 0.14, 0.30][i % 4] * TAU / z, arriba = i % 4 === 1 || i % 4 === 2;
      if (interior) { c += Math.PI / z; arriba = !arriba; } // diente hacia adentro, corrido medio paso
      var rr = r + (arriba ? ad : -ad);
      perfil.push([rr * Math.cos(c + off), rr * Math.sin(c + off)]);
    }
    if (interior) {
      s.absarc(0, 0, r + 0.2, 0, TAU, false);
      var h = new T.Path(); perfil.reverse().forEach(function (p, k) { k ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1]); }); h.closePath(); s.holes.push(h);
    } else { perfil.forEach(function (p, k) { k ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); }); s.closePath(); }
    return s;
  }

  /* ── Tren completo: eje lento, multiplicadora, eje rápido, freno y generador.
        Va de x = 0 (rotor de palas) a x = 6.6; radio máximo 1.5 ── */
  function crearTren(T, o) {
    o = o || {};
    var G = new T.Group(), acero = mat(T, 0xa7b1b9, { metal: 0.6, ei: 0.12 }), oscuro = mat(T, 0x47515a, { ei: 0.15 });
    var lento = new T.Group(); G.add(lento);
    barra(T, lento, 0.32, 2.2, mat(T, 0x4f9bd0, { metal: 0.45, ei: 0.2 }), 1.0);
    pieza(T, lento, new T.BoxGeometry(1.5, 0.1, 0.72), acero, 0.95); // chaveta: hace visible el giro
    barra(T, G, 0.6, 0.45, oscuro, 0.55);
    pieza(T, G, new T.BoxGeometry(0.5, 0.9, 0.9), oscuro, 0.55, -0.8, 0);
    var porta = barra(T, lento, 1.02, 0.1, mat(T, 0x4f9bd0, { op: 0.4, metal: 0.3 }), 2.02);
    porta.renderOrder = 4;
    pieza(T, G, extruirX(T, rueda(T, 36, 1.2, true), 0.42), mat(T, 0x8f9aa3, { metal: 0.55, ei: 0.14 }), 2.4);
    var planetas = [], mp = mat(T, 0xe3b04b, { metal: 0.45, ei: 0.25 });
    for (var i = 0; i < 3; i++) planetas.push(pieza(T, G, extruirX(T, rueda(T, 9, 0.3), 0.42), mp, 2.4));
    var rapido = new T.Group(); G.add(rapido);
    pieza(T, rapido, extruirX(T, rueda(T, 18, 0.6), 0.42), mat(T, 0xd9dee2, { metal: 0.5, ei: 0.2 }), 2.4);
    barra(T, rapido, 0.17, 1.6, acero, 3.2);
    barra(T, rapido, 0.55, 0.09, acero, 3.2);
    pieza(T, G, new T.BoxGeometry(0.32, 0.4, 0.42), mat(T, 0xc23b3b, { ei: 0.25 }), 3.2, 0.55, 0); // pinza del freno
    var gen = crearGenerador(T, { largo: 2.6, salida: o.salida && o.salida.map(function (p) { return [p[0] - 5.2, p[1], p[2]]; }) }); gen.grupo.position.x = 5.2; G.add(gen.grupo);
    var h = o.rotulo || 0.42;
    rotulo(T, G, 'Eje lento', [0.6, 1.9, 0], [0.9, 0.3, 0], h);
    rotulo(T, G, 'Multiplicadora', [2.2, 2.5, 0], [2.4, 1.3, 0], h);
    rotulo(T, G, 'Bobinas (fijas)', [6.1, 2.35, 0], [5.6, 1.22, 0], h);
    rotulo(T, G, 'Imanes (giran)', [4.4, -2.15, 0], [4.9, -0.8, 0], h);
    return {
      grupo: G,
      actualizar: function (phi, w, carga) {
        lento.rotation.x = phi; rapido.rotation.x = 3 * phi;
        planetas.forEach(function (p, k) { var a = k * TAU / 3 + phi; p.position.y = 0.9 * Math.cos(a); p.position.z = 0.9 * Math.sin(a); p.rotation.x = -3 * phi; });
        return gen.actualizar(3 * phi, w, carga);
      }
    };
  }

  /* ── Celda fotovoltaica: sin piezas móviles. 20 × 12, capas en Y ── */
  function crearCelda(T) {
    var G = new T.Group(), W = 20, D = 12, N = 16;
    function capa(y, alto, color, op) { var k = pieza(T, G, new T.BoxGeometry(W, alto, D), mat(T, color, { op: op, metal: 0.05, ei: 0.12 }), 0, y + alto / 2, 0); k.renderOrder = 5; return k; }
    var metal = mat(T, 0xc9d0d6, { metal: 0.5, ei: 0.25 });
    pieza(T, G, new T.BoxGeometry(W, 0.4, D), metal, 0, 0.2, 0);
    capa(0.4, 4, 0x9c2f68, 0.42); capa(4.4, 1.3, 0x1450c8, 0.55);
    var union = capa(4.36, 0.08, 0xe8dcff, 0.22); union.material.emissiveIntensity = 0.3;
    for (var i = 0; i < 6; i++) pieza(T, G, new T.BoxGeometry(W, 0.22, 0.28), metal, 0, 5.8, -5 + i * 2);
    pieza(T, G, new T.BoxGeometry(0.5, 0.26, D), metal, W / 2 - 0.4, 5.82, 0);
    capa(7.2, 0.35, 0x9fd0e6, 0.13);
    // circuito externo con una lámpara
    var cable = new T.CatmullRomCurve3([[9.6, 5.9, 0], [12.4, 5.9, 0], [13, 5.2, 0], [13, 3, 0], [13, 0.8, 0], [12.4, 0.2, 0], [9.8, 0.2, 0]].map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, 'catmullrom', 0.2);
    pieza(T, G, new T.TubeGeometry(cable, 60, 0.14, 8), mat(T, 0xc57a3e, { ei: 0.3 }));
    var foco = mat(T, 0xfff0c0, { emi: 0xffc34d, ei: 0, metal: 0 });
    pieza(T, G, new T.SphereGeometry(0.95, 24, 16), foco, 13, 3, 0);
    pieza(T, G, new T.CylinderGeometry(0.5, 0.5, 0.7, 16), metal, 13, 1.9, 0);
    // partículas: fotón → par electrón-hueco → circuito
    var gf = new T.ConeGeometry(0.22, 1.1, 8); gf.rotateX(Math.PI);
    function b(c, op) { var m = new T.MeshBasicMaterial({ color: c, toneMapped: false, transparent: op < 1, opacity: op }); return m; }
    var mF = b(0xffd84a, 1), mE = b(0x7fe3ff, 1), mH = b(0xff9dc6, 1), ps = [];
    for (i = 0; i < N; i++) ps.push({
      f: pieza(T, G, gf, mF), e: pieza(T, G, new T.SphereGeometry(0.27, 12, 10), mE), h: pieza(T, G, new T.TorusGeometry(0.24, 0.07, 8, 18), mH),
      x: -8 + ((i * 7) % 16), z: -5 + ((i * 5) % 6) * 2, o: i / N
    });
    rotulo(T, G, 'Vidrio', [-13.4, 8.4, 0], [-9.6, 7.4, 3], 1.25);
    rotulo(T, G, 'Silicio tipo N', [-14.4, 5.6, 0], [-9.8, 5.1, 3], 1.25);
    rotulo(T, G, 'Silicio tipo P', [-14.4, 2.6, 0], [-9.8, 2.4, 3], 1.25);
    rotulo(T, G, 'Contacto metálico', [-13.4, -0.8, 0], [-9.8, 0.2, 3], 1.25);
    var q = new T.Vector3(), t = 0;
    return {
      grupo: G,
      /* luz: 0 (noche) a 1 (mediodía): cuántos fotones llegan, no cuán rápido van */
      actualizar: function (dt, luz) {
        t += dt * 0.11;
        ps.forEach(function (p, i) {
          var s = (t + p.o) % 1;
          if (s < 0.02) p.on = i < Math.round(N * luz); // un ciclo empezado se termina
          var on = !!p.on;
          p.f.visible = on && s < 0.24; p.e.visible = on && s >= 0.24; p.h.visible = on && s >= 0.24 && s < 0.6;
          if (!on) return;
          if (s < 0.24) p.f.position.set(p.x, 13 - (13 - 4.4) * s / 0.24, p.z);
          else {
            if (s < 0.38) p.e.position.set(p.x, 4.4 + 1.55 * (s - 0.24) / 0.14, p.z);
            else if (s < 0.6) { var a = (s - 0.38) / 0.22; p.e.position.set(p.x + (9.6 - p.x) * a, 5.95, p.z * (1 - Math.max(0, a - 0.6) / 0.4)); }
            else { cable.getPointAt((s - 0.6) / 0.4, q); p.e.position.copy(q); }
            p.h.position.set(p.x, 4.3 - 3.9 * Math.min(1, (s - 0.24) / 0.36), p.z);
          }
        });
        foco.emissiveIntensity += (luz * 1.6 - foco.emissiveIntensity) * Math.min(1, dt * 1.5);
        return [luz];
      }
    };
  }

  /* ── Panel explicativo con la tensión en vivo ── */
  function crearPanel(o) {
    if (!document.getElementById('ni-estilo')) {
      var st = document.createElement('style'); st.id = 'ni-estilo';
      st.textContent = '.ni-panel{position:fixed;z-index:9;width:286px;box-sizing:border-box;padding:13px 15px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(11,16,23,.86);backdrop-filter:blur(12px);color:#f4f1ea;font:13px/1.45 Inter,Helvetica,Arial,sans-serif}' +
        '.ni-panel[hidden]{display:none}.ni-panel h3{margin:0 0 7px;font:600 14px/1.25 Inter,Helvetica,Arial,sans-serif;color:#fff}' +
        '.ni-panel canvas{display:block;width:100%;height:58px;border-radius:5px;background:rgba(255,255,255,.05)}' +
        '.ni-panel .ni-pie{margin:5px 0 0;font-size:11.5px;color:rgba(244,241,234,.78)}' +
        '.ni-panel summary{margin-top:7px;padding:3px 0;cursor:pointer;font-weight:600;color:#ffd38a}' +
        '.ni-panel ol{margin:5px 0 0;padding-left:18px}.ni-panel li{margin:0 0 4px}.ni-panel .ni-nota{margin:7px 0 0;font-size:11.5px;color:rgba(244,241,234,.7)}' +
        '@media(max-width:700px){.ni-panel{width:188px;padding:8px 10px;font-size:12px}.ni-panel h3{font-size:12px;margin-bottom:5px}.ni-panel canvas{height:36px}.ni-panel details[open]{max-height:190px;overflow:auto}}';
      st.textContent += '.ni-panel{padding:0;max-width:calc(100vw - 24px);max-height:60vh;overflow:hidden;overscroll-behavior:contain}' +
        '.ni-panel:not(:has(details[open])){width:max-content}' +
        '.ni-panel summary,.ni-panel .ni-labels{margin:0;padding:10px;cursor:pointer;font:600 12px/18px system-ui;color:white}' +
        '.ni-panel summary{padding-right:96px}.ni-panel .ni-labels{position:absolute;right:0;top:0;border:0;border-left:1px solid #ffffff40;background:transparent;width:86px}' +
        '.ni-panel .ni-labels[aria-pressed=true]{color:#ffda96;background:#ffbb3326}' +
        '.ni-panel .ni-contenido{padding:8px 12px 12px;max-height:32vh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box}.ni-panel details[open]{max-height:none;overflow:visible}' +
        '@media(max-width:700px){.ni-panel{width:min(286px,calc(100vw - 24px))}}';
      document.head.appendChild(st);
    }
    function el(t, txt, c) { var e = document.createElement(t); if (txt) e.textContent = txt; if (c) e.className = c; return e; }
    var p = el('section', '', 'ni-panel'); p.hidden = true; p.setAttribute('aria-label', o.titulo);
    if (o.clase) p.classList.add(o.clase);
    var d = el('details'), l = el('ol'), contenido = el('div', '', 'ni-contenido');
    d.appendChild(el('summary', 'Cómo funciona'));
    p.appendChild(d);
    var etiquetas = el('button', 'Etiquetas', 'ni-labels');
    etiquetas.type = 'button';
    function rotular(valor) {
      etiquetasActivas = valor;
      etiquetas.setAttribute('aria-pressed', String(valor));
      rotulos.forEach(function (objeto) { objeto.visible = valor; });
    }
    rotular(false);
    etiquetas.onclick = function () { rotular(!etiquetasActivas); };
    p.appendChild(etiquetas);
    d.appendChild(contenido);
    contenido.appendChild(el('h3', o.titulo));
    var c = el('canvas'); c.width = 512; c.height = 116; c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.pie); contenido.appendChild(c);
    var pie = el('p', o.pie, 'ni-pie'); contenido.appendChild(pie);

    o.pasos.forEach(function (s) { l.appendChild(el('li', s)); }); contenido.appendChild(l); contenido.appendChild(el('p', o.nota, 'ni-nota'));
    document.body.appendChild(p);
    var g = c.getContext('2d'), h = [], ac = 0, COL = ['#ffb43a', 'rgba(127,205,255,.55)', 'rgba(255,150,190,.5)'];
    return {
      el: p,
      mostrar: function (v) { if (!v && !p.hidden) { h = []; d.open = false; rotular(false); } p.hidden = !v; },
      dibujar: function (dt, vals, texto) {
        if (p.hidden) return;
        if (texto && pie.textContent !== texto) pie.textContent = texto;
        ac += dt; if (ac < 0.033) return; ac = 0;
        h.push(vals); if (h.length > 170) h.shift();
        g.clearRect(0, 0, 512, 116);
        var cero = o.continua ? 104 : 58, esc = o.continua ? 92 : 48;
        g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, cero); g.lineTo(512, cero); g.stroke();
        for (var k = vals.length - 1; k >= 0; k--) {
          g.strokeStyle = COL[k]; g.lineWidth = k ? 2.5 : 5; g.beginPath();
          h.forEach(function (v, i) { var x = 512 * i / 169, y = cero - esc * Math.max(-1, Math.min(1, v[k])); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
        }
      }
    };
  }

  window.NaturaInterior = { crearGenerador: crearGenerador, crearTren: crearTren, crearCelda: crearCelda, crearPanel: crearPanel };
})();
