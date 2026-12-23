/* Motor común de los planos 3D de Falcon 9, Falcon Heavy y Starship.
   Es un script clásico (no un módulo) para que funcione también con file://.
   Cada página importa Three.js y llama a PlanoCohete.iniciar(THREE, {...}).
   Las medidas de las piezas se escriben en METROS; `escala` las pasa a unidades de la escena. */
(function () {
  'use strict';

  var GRIS = 0x6f8277;

  function suave(a, b, x) {
    var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // Perfil de una punta redondeada: pares [radio, altura]
  function ojiva(r, y0, largo, n) {
    var p = [];
    n = n || 22;
    for (var i = 0; i <= n; i++) {
      var t = Math.sin((i / n) * Math.PI / 2);           // más puntos cerca de la punta
      p.push([r * Math.pow(Math.max(0, 1 - t * t), 0.62), y0 + largo * t]);
    }
    return p;
  }

  // Campana de motor: angosta arriba (garganta) y ancha abajo (salida de los gases)
  function campana(rSalida, ySalida, largo) {
    var p = [];
    for (var i = 0; i <= 7; i++) {
      var t = i / 7;
      p.push([rSalida * (1 - 0.68 * Math.pow(t, 1.7)), ySalida + largo * t]);
    }
    return p;
  }

  var VERT = 'varying vec3 vN; varying vec3 vV; varying vec3 vP;' +
    'void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0);' +
    'vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }';
  // Cuerpo oscuro con el borde encendido; en el Starship, media nave lleva las baldosas
  var FRAG = 'uniform vec3 uColor; uniform float uActivo; uniform float uLoseta;' +
    'varying vec3 vN; varying vec3 vV; varying vec3 vP;' +
    'void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));' +
    'vec3 c = vec3(0.034, 0.052, 0.046) + uColor * (0.035 + 0.05 * uActivo) + uColor * pow(f, 2.6) * (0.20 + 0.28 * uActivo);' +
    'if (uLoseta > 0.0 && vP.z < 0.0) {' +
    ' vec2 p = vec2(atan(vP.x, -vP.z) * length(vP.xz), vP.y) / uLoseta; vec2 s = vec2(1.0, 1.7320508);' +
    ' vec2 a = mod(p, s) - s * 0.5; vec2 b = mod(p - s * 0.5, s) - s * 0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g);' +
    ' float d = 0.5 - max(g.x, dot(g, vec2(0.5, 0.8660254))); float w = length(fwidth(p));' +
    ' c = c * 0.75 + uColor * 0.24 * (1.0 - smoothstep(0.02, 0.02 + w, d)) * (1.0 - smoothstep(0.25, 0.6, w)); }' +
    'gl_FragColor = vec4(c, 1.0); }';

  function crearTaller(THREE, escala, colorActivo) {
    var piezas = {};      // materiales por pieza (id del paso)
    var siluetas = [];    // contornos que dependen de dónde mira la cámara
    var cam = new THREE.Vector3();

    function pieza(id) {
      if (piezas[id]) return piezas[id];
      var c = new THREE.Color(GRIS);
      return (piezas[id] = {
        color: c, activo: 0, meta: 0,
        linea: new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.95 }),
        fina: new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.4 }),
        oculta: new THREE.LineDashedMaterial({ color: c, transparent: true, opacity: 0.5, dashSize: 0.05, gapSize: 0.04, depthFunc: THREE.GreaterDepth, depthWrite: false }),
        relleno: {}
      });
    }
    function relleno(id, loseta) {
      var p = pieza(id), k = loseta || 0;
      if (!p.relleno[k]) {
        p.relleno[k] = new THREE.ShaderMaterial({
          uniforms: { uColor: { value: p.color }, uActivo: { value: 0 }, uLoseta: { value: k * escala } },
          vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
          polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2
        });
      }
      return p.relleno[k];
    }
    function lineas(puntos, material) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
      return new THREE.LineSegments(g, material);
    }

    // Cuerpo de revolución. op: x, z (centro), anillos (alturas), desde/hasta (ángulos, para medias
    // cáscaras), oculta (se ve punteado cuando queda tapado), loseta
    function revol(grupo, id, perfil, op) {
      op = op || {};
      var desde = op.desde || 0, hasta = op.hasta === undefined ? Math.PI * 2 : op.hasta;
      var entero = hasta - desde > 6.28, seg = op.seg || 48, i, k;
      var p = perfil.map(function (q) { return [q[0] * escala, q[1] * escala]; });
      var obj = new THREE.Group();
      obj.position.set((op.x || 0) * escala, 0, (op.z || 0) * escala);

      // Lathe mide el ángulo desde +z hacia +x; acá todo se mide igual: x = r·sen, z = r·cos
      obj.add(new THREE.Mesh(new THREE.LatheGeometry(p.map(function (q) { return new THREE.Vector2(Math.max(1e-4, q[0]), q[1]); }), seg, desde, hasta - desde), relleno(id, op.loseta)));

      function radio(y) {
        for (var n = 1; n < p.length; n++) {
          var a = p[n - 1], b = p[n];
          if (y >= Math.min(a[1], b[1]) - 1e-6 && y <= Math.max(a[1], b[1]) + 1e-6) {
            return Math.abs(b[1] - a[1]) < 1e-9 ? b[0] : a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
          }
        }
        return p[0][0];
      }
      var trazos = [];
      (op.anillos || [perfil[0][1], perfil[perfil.length - 1][1]]).forEach(function (yM) {
        var y = yM * escala, r = radio(y) * 1.001;
        if (r < 0.01) return;
        for (var n = 0; n < seg; n++) {
          var a = desde + (hasta - desde) * n / seg, b = desde + (hasta - desde) * (n + 1) / seg;
          trazos.push(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(b) * r, y, Math.cos(b) * r);
        }
      });
      if (!entero) {
        [desde, hasta].forEach(function (a) {
          for (var n = 1; n < p.length; n++) {
            trazos.push(Math.sin(a) * p[n - 1][0], p[n - 1][1], Math.cos(a) * p[n - 1][0], Math.sin(a) * p[n][0], p[n][1], Math.cos(a) * p[n][0]);
          }
        });
      }
      if (trazos.length) obj.add(lineas(trazos, pieza(id).linea));

      if (op.oculta) {
        var t = trazos.slice();
        for (k = 0; k < 6; k++) {
          var ang = k * Math.PI / 3;
          for (i = 1; i < p.length; i++) t.push(Math.sin(ang) * p[i - 1][0], p[i - 1][1], Math.cos(ang) * p[i - 1][0], Math.sin(ang) * p[i][0], p[i][1], Math.cos(ang) * p[i][0]);
        }
        var o = lineas(t, pieza(id).oculta);
        o.computeLineDistances();
        obj.add(o);
      }

      var s = lineas(new Float32Array((p.length - 1) * 12), pieza(id).linea);
      s.frustumCulled = false;
      obj.add(s);
      siluetas.push({ obj: obj, linea: s, p: p, desde: desde, hasta: hasta, entero: entero });
      grupo.add(obj);
      return obj;
    }

    // Contorno exacto: los puntos donde la superficie se ve justo de canto
    function actualizarSiluetas(camara) {
      siluetas.forEach(function (s) {
        cam.copy(camara.position);
        s.obj.worldToLocal(cam);
        var d = Math.max(1e-3, Math.hypot(cam.x, cam.z)), giro = Math.atan2(cam.x, cam.z);
        var attr = s.linea.geometry.attributes.position, a = attr.array, n = 0, p = s.p;
        for (var lado = -1; lado <= 1; lado += 2) {
          for (var i = 1; i < p.length; i++) {
            var A = p[i - 1], B = p[i], dy = B[1] - A[1];
            var pend = Math.abs(dy) < 1e-6 ? 0 : (B[0] - A[0]) / dy;
            var ok = Math.abs(dy) >= 1e-6, xyz = [];
            [A, B].forEach(function (q) {
              var c = (q[0] + pend * (cam.y - q[1])) / d;
              if (Math.abs(c) > 1) { ok = false; return; }
              var ang = giro + lado * Math.acos(c);
              if (!s.entero) {
                var rel = ((ang - s.desde) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
                if (rel > s.hasta - s.desde) ok = false;
              }
              xyz.push(Math.sin(ang) * q[0], q[1], Math.cos(ang) * q[0]);
            });
            for (var k = 0; k < 6; k++) a[n++] = ok ? xyz[k] : 0;
          }
        }
        attr.needsUpdate = true;
      });
    }

    // Placa plana (aletas, patas): puntos [distancia al eje, altura], colocada en un ángulo
    function placa(grupo, id, puntos, espesor, angulo) {
      var f = new THREE.Shape(puntos.map(function (q) { return new THREE.Vector2(q[0] * escala, q[1] * escala); }));
      var g = new THREE.ExtrudeGeometry(f, { depth: espesor * escala, bevelEnabled: false });
      g.translate(0, 0, -espesor * escala / 2);
      var o = new THREE.Group();
      o.add(new THREE.Mesh(g, relleno(id)), new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), pieza(id).linea));
      o.rotation.y = angulo || 0;
      grupo.add(o);
      return o;
    }

    function caja(grupo, id, ancho, alto, prof, x, y, z) {
      var g = new THREE.BoxGeometry(ancho * escala, alto * escala, prof * escala);
      var o = new THREE.Group();
      o.add(new THREE.Mesh(g, relleno(id)), new THREE.LineSegments(new THREE.EdgesGeometry(g), pieza(id).linea));
      o.position.set(x * escala, y * escala, z * escala);
      grupo.add(o);
      return o;
    }

    // Aleta de rejilla desplegada: marco horizontal con celdas por donde pasa el aire
    function rejilla(grupo, id, r, y, largo, ancho, angulo, celdas) {
      var o = new THREE.Group(), e = escala, h = 0.09 * largo, t = [], u = [], i;
      var x0 = r + 0.12 * largo, x1 = x0 + largo;
      function tramo(dest, xa, za, xb, zb) {
        dest.push(xa * e, (y + h) * e, za * e, xb * e, (y + h) * e, zb * e, xa * e, (y - h) * e, za * e, xb * e, (y - h) * e, zb * e);
      }
      var a = ancho / 2;
      tramo(t, x0, -a, x1, -a); tramo(t, x1, -a, x1, a); tramo(t, x1, a, x0, a); tramo(t, x0, a, x0, -a);
      [[x0, -a], [x1, -a], [x1, a], [x0, a]].forEach(function (q) { t.push(q[0] * e, (y - h) * e, q[1] * e, q[0] * e, (y + h) * e, q[1] * e); });
      // celdas en diagonal, recortadas contra el marco
      var paso = ancho / celdas;
      for (i = -Math.ceil(largo / paso); i < celdas; i++) {
        var z0 = -a + i * paso, d0 = Math.max(0, -a - z0), d1 = Math.min(largo, a - z0);
        if (d1 <= d0) continue;
        [1, -1].forEach(function (s) {
          u.push((x0 + d0) * e, (y + h) * e, s * (z0 + d0) * e, (x0 + d1) * e, (y + h) * e, s * (z0 + d1) * e);
        });
      }
      t.push(r * e, y * e, 0, x0 * e, y * e, 0);   // eje que la une al cuerpo
      o.add(lineas(t, pieza(id).linea), lineas(u, pieza(id).fina));
      o.rotation.y = angulo;
      grupo.add(o);
      return o;
    }

    // Pata con bisagra en la base: plegada apunta hacia arriba, pegada al cuerpo
    function pata(grupo, id, r, yBisagra, largo, angulo) {
      var o = new THREE.Group(), giro = new THREE.Group(), e = escala;
      o.rotation.y = angulo;
      giro.position.set((r + 0.18) * e, yBisagra * e, 0);
      var f = new THREE.Shape([[-0.95, 0], [0.95, 0], [0.3, largo], [-0.3, largo]].map(function (q) { return new THREE.Vector2(q[0] * e, q[1] * e); }));
      var g = new THREE.ExtrudeGeometry(f, { depth: 0.22 * e, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      giro.add(new THREE.Mesh(g, relleno(id)), new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), pieza(id).linea));
      var puntal = lineas(new Float32Array(6), pieza(id).linea);
      puntal.frustumCulled = false;
      o.add(giro, puntal);
      grupo.add(o);
      return function (abierta) {                  // 0 = plegada, 1 = desplegada
        var a = abierta * 1.95;
        giro.rotation.z = -a;
        var arr = puntal.geometry.attributes.position.array, L = largo * 0.72;
        arr[0] = (r + 0.05) * e; arr[1] = (yBisagra + largo * 0.62) * e;
        arr[3] = (r + 0.18 + Math.sin(a) * L) * e; arr[4] = (yBisagra + Math.cos(a) * L) * e;
        puntal.visible = abierta > 0.04;
        puntal.geometry.attributes.position.needsUpdate = true;
      };
    }

    // Trazo suelto sobre la superficie (compuertas)
    function trazo(grupo, id, puntosM) {
      var t = [];
      for (var i = 1; i < puntosM.length; i++) t.push.apply(t, puntosM[i - 1].concat(puntosM[i]).map(function (v) { return v * escala; }));
      var l = lineas(t, pieza(id).linea);
      grupo.add(l);
      return l;
    }

    function colorear(idActivo) {
      Object.keys(piezas).forEach(function (id) { piezas[id].meta = id === idActivo ? 1 : 0; });
    }
    var gris = new THREE.Color(GRIS), vivo = new THREE.Color(colorActivo);
    function pasoColores(k) {
      Object.keys(piezas).forEach(function (id) {
        var p = piezas[id];
        p.activo += (p.meta - p.activo) * k;
        p.color.copy(gris).lerp(vivo, p.activo);
        [p.linea, p.fina, p.oculta].forEach(function (m) { m.color.copy(p.color); });
        p.linea.opacity = 0.8 + 0.2 * p.activo;
        p.oculta.opacity = 0.5 * p.activo;          // lo tapado solo se marca si es la pieza del paso
        Object.keys(p.relleno).forEach(function (l) { p.relleno[l].uniforms.uActivo.value = p.activo; });
      });
    }

    return { THREE: THREE, e: escala, revol: revol, placa: placa, caja: caja, rejilla: rejilla, pata: pata, trazo: trazo, ojiva: ojiva, campana: campana, colorear: colorear, pasoColores: pasoColores, actualizarSiluetas: actualizarSiluetas };
  }

  // Cofia en dos mitades con un satélite adentro. Devuelve una función: 0 = cerrada, 1 = abierta
  function cofia(t, grupo, id, y0, y1) {
    var THREE = t.THREE, R = 2.6, cuello = 1.83, yc = y0 + 1.4, yo = y0 + 6.6;
    var perfil = [[cuello, y0], [R, yc]].concat(t.ojiva(R, yo, y1 - yo));
    var mitades = [0, 1].map(function (i) {
      var g = new THREE.Group();
      t.revol(g, id, perfil, { desde: i * Math.PI, hasta: (i + 1) * Math.PI, anillos: [y0, yc, yo], seg: 28 });
      grupo.add(g);
      return g;
    });
    var sat = new THREE.Group();
    t.revol(sat, id, [[1.5, y0 + 0.1], [0.8, y0 + 1.3]], { seg: 24 });              // adaptador
    t.caja(sat, id, 1.7, 3, 1.7, 0, y0 + 2.8, 0);                                   // cuerpo
    [-1, 1].forEach(function (s) { t.caja(sat, id, 0.12, 2.7, 1.5, s * 1.1, y0 + 2.8, 0); });  // paneles plegados
    t.revol(sat, id, [[0.15, y0 + 4.35], [0.55, y0 + 4.6], [0.95, y0 + 5.1]], { seg: 24, anillos: [y0 + 5.1] }); // antena
    grupo.add(sat);
    return function (a) {
      mitades.forEach(function (g, i) {
        var s = i ? -1 : 1;
        g.position.x = s * a * 2.7 * t.e;
        // se inclina apenas hacia afuera, girando sobre su base
        g.rotation.z = -s * a * 0.13;
        g.position.x -= s * Math.sin(a * 0.13) * y0 * t.e;
        g.position.y = (1 - Math.cos(a * 0.13)) * y0 * t.e;
      });
      sat.visible = a > 0.01;
    };
  }

  function iniciar(THREE, cfg) {
    var wrap = document.getElementById(cfg.prefijo + '-wrap');
    if (!wrap) return;
    var canvas = document.getElementById(cfg.prefijo + '-canvas');
    var host = wrap.querySelector('[data-' + cfg.prefijo + '-canvas-host]');
    var pasosEl = Array.prototype.slice.call(wrap.querySelectorAll('[data-step-index]'));
    function sinWebGL() {
      var f = wrap.querySelector('[data-' + cfg.prefijo + '-fallback]');
      if (f) f.style.display = 'block';
      if (host) host.style.display = 'none';
      if (boton) boton.style.display = 'none';
    }
    var boton = wrap.querySelector('[data-plano-medidas]');
    if (!canvas || !host) return sinWebGL();
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); }
    catch (e) { return sinWebGL(); }

    var escena = new THREE.Scene();
    var camara = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    var taller = crearTaller(THREE, cfg.escala, cfg.color);
    var cohete = new THREE.Group();
    var aplicar = cfg.construir(taller, cohete);
    escena.add(cohete);
    cohete.rotation.y = cfg.giroInicial || 0;

    // ----- Medidas (apagadas al empezar) -----
    var verMedidas = false;
    var cota = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe8efe9, transparent: true, opacity: 0.85, depthTest: false }));
    cota.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 12), 3));
    cota.frustumCulled = false; cota.visible = false; cota.renderOrder = 5;
    escena.add(cota);
    var rotulos = [0, 1].map(function () {
      var s = document.createElement('span');
      s.className = 'plano-cota';
      s.hidden = true;
      host.appendChild(s);
      return s;
    });
    if (boton) boton.addEventListener('click', function () {
      verMedidas = !verMedidas;
      boton.setAttribute('aria-pressed', String(verMedidas));
      boton.textContent = verMedidas ? 'Ocultar medidas' : 'Ver medidas';
    });

    var ancho = 1, alto = 1, angosta = false;
    function medir() {
      ancho = Math.max(1, host.clientWidth); alto = Math.max(1, host.clientHeight);
      angosta = window.innerWidth < 768;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(ancho, alto, false);
      camara.aspect = ancho / alto;
      // En pantallas angostas el texto va abajo: el cohete sube para no quedar detrás
      if (angosta) camara.setViewOffset(ancho, alto, 0, alto * 0.17, ancho, alto); else camara.clearViewOffset();
      camara.updateProjectionMatrix();
    }
    medir();
    window.addEventListener('resize', medir);

    // ----- Girar con el dedo o el mouse; el desplazamiento vertical sigue siendo de la página -----
    var tocado = false, reloj = 0;
    var zona = wrap.querySelector('.rocket3d-sticky') || host, arrastre = null, inercia = 0;
    zona.style.touchAction = 'pan-y';
    zona.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('button, a, .rocket3d-step.active')) return;
      arrastre = { x: ev.clientX, id: ev.pointerId }; inercia = 0;
    });
    window.addEventListener('pointermove', function (ev) {
      if (!arrastre || ev.pointerId !== arrastre.id) return;
      var d = (ev.clientX - arrastre.x) * 0.009;
      arrastre.x = ev.clientX; cohete.rotation.y += d; inercia = d; tocado = true;
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { arrastre = null; }); });

    // ----- Pasos -----
    var paso = -1, frac = 0, valores = {}, vista = null;
    Object.keys(cfg.poses).forEach(function (k) { Object.keys(cfg.poses[k]).forEach(function (n) { valores[n] = 0; }); });

    function leerScroll() {
      var r = wrap.getBoundingClientRect(), total = r.height - window.innerHeight;
      var p = total <= 0 ? 0 : Math.min(1, Math.max(0, -r.top / total)) * cfg.pasos.length;
      var n = Math.min(cfg.pasos.length - 1, Math.floor(p));
      frac = Math.min(1, p - n);
      if (n !== paso) {
        paso = n; tocado = false;
        taller.colorear(cfg.pasos[n]);
        pasosEl.forEach(function (el) { el.classList.toggle('active', Number(el.dataset.stepIndex) === n); });
      }
    }

    // Cada paso tiene su encuadre: la cámara va siempre a la pieza que se está explicando
    function encuadre() {
      var v = cfg.vistas[paso], tan = Math.tan(21 * Math.PI / 180);
      return { y: v.y, d: Math.max(v.d * (angosta ? 1.25 : 1), v.semiancho / (tan * camara.aspect), angosta && v.semialto ? v.semialto / (tan * 0.45) : 0), sube: v.sube || 0 };
    }

    var der = new THREE.Vector3(), aux = new THREE.Vector3();
    function dibujarMedidas() {
      var lista = verMedidas && cfg.medidas[cfg.pasos[paso]] ? cfg.medidas[cfg.pasos[paso]](valores) : [];
      cota.visible = lista.length > 0;
      var a = cota.geometry.attributes.position.array, n = 0, e = cfg.escala;
      der.set(1, 0, 0).applyQuaternion(camara.quaternion);
      function pt(r, y) { a[n++] = der.x * r * e; a[n++] = y * e; a[n++] = der.z * r * e; }
      rotulos.forEach(function (s, i) {
        var m = lista[i];
        s.hidden = !m;
        if (!m) return;
        var t = 0.05 * vista.d / 7 / e, rx, ry;
        if (m.alto) {
          pt(m.r, m.alto[0]); pt(m.r, m.alto[1]);
          pt(m.r - t, m.alto[0]); pt(m.r + t, m.alto[0]); pt(m.r - t, m.alto[1]); pt(m.r + t, m.alto[1]);
          rx = m.r; ry = (m.alto[0] + m.alto[1]) / 2;
        } else {
          pt(-m.ancho / 2, m.y); pt(m.ancho / 2, m.y);
          pt(-m.ancho / 2, m.y - t); pt(-m.ancho / 2, m.y + t); pt(m.ancho / 2, m.y - t); pt(m.ancho / 2, m.y + t);
          rx = 0; ry = m.y;
        }
        aux.set(der.x * rx * e, ry * e, der.z * rx * e).project(camara);
        s.textContent = m.texto;
        var medio = s.offsetWidth / 2 + 6;          // que el rótulo no se salga de la pantalla
        var px = Math.max(medio, Math.min(ancho - medio, (aux.x + 1) / 2 * ancho));
        s.style.transform = 'translate(-50%, -50%) translate(' + px.toFixed(1) + 'px,' + ((1 - aux.y) / 2 * alto).toFixed(1) + 'px)';
      });
      while (n < a.length) a[n++] = 0;
      cota.geometry.attributes.position.needsUpdate = true;
    }

    var antes = performance.now(), cuadro = null;
    function animar(ahora) {
      cuadro = requestAnimationFrame(animar);
      var dt = Math.min(0.1, Math.max(0, (ahora - antes) / 1000));
      antes = ahora;
      leerScroll();

      var pose = cfg.poses[cfg.pasos[paso]] || {};
      Object.keys(valores).forEach(function (n) {
        var p = pose[n], meta = p === undefined ? 0 : p.fijo !== undefined ? p.fijo : p * suave(0.12, 0.55, frac);
        valores[n] += (meta - valores[n]) * (1 - Math.exp(-5 * dt));
      });
      aplicar(valores);

      if (!arrastre) {
        inercia *= Math.exp(-4 * dt);
        cohete.rotation.y += inercia;
        reloj += dt;
        if (cfg.vistas[paso].frente !== undefined && !tocado) {
          // Piezas que de canto no se entienden: se ponen de frente y apenas se hamacan.
          // La cámara mira desde 45°; `frente` es cuánto se aparta de ahí y `vuelta`, cada cuánto se repite.
          var vuelta = cfg.vistas[paso].vuelta || Math.PI;
          var ideal = Math.PI / 4 + cfg.vistas[paso].frente + Math.sin(reloj * 0.5) * 0.32;
          ideal += Math.round((cohete.rotation.y - ideal) / vuelta) * vuelta;
          cohete.rotation.y += (ideal - cohete.rotation.y) * (1 - Math.exp(-2.5 * dt));
        } else cohete.rotation.y += dt * 0.15;
      }
      var m = encuadre(), k = 1 - Math.exp(-3.6 * dt);
      if (!vista) vista = m;
      vista = { y: vista.y + (m.y - vista.y) * k, d: vista.d + (m.d - vista.d) * k, sube: vista.sube + (m.sube - vista.sube) * k };
      camara.position.set(vista.d * 0.7071, vista.y + vista.sube, vista.d * 0.7071);
      camara.lookAt(0, vista.y, 0);
      escena.updateMatrixWorld(true);
      camara.updateMatrixWorld();

      taller.pasoColores(1 - Math.exp(-7 * dt));
      taller.actualizarSiluetas(camara);
      dibujarMedidas();
      renderer.render(escena, camara);
    }

    // Solo trabaja mientras está a la vista
    new IntersectionObserver(function (entradas) {
      var visible = entradas[entradas.length - 1].isIntersecting;
      if (visible && cuadro === null) { antes = performance.now(); cuadro = requestAnimationFrame(animar); }
      else if (!visible && cuadro !== null) { cancelAnimationFrame(cuadro); cuadro = null; }
    }, { threshold: 0 }).observe(wrap);
  }

  window.PlanoCohete = { iniciar: iniciar, cofia: cofia };
})();
