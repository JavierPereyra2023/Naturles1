/* Reproducción de ambientes locales. Los modelos descargables llevan una copia integrada. */
function ambienteNatural(nombre, etiqueta, boton) {
  const buscar = selector => document.querySelector(selector);
  const portada = boton?.id === 'audio-toggle';
  if (!boton) {
    boton = document.createElement('button');
    boton.type = 'button';
    boton.id = 'ambiente-natural';
    const barra = buscar('.toolbar[role="toolbar"]');
    if (barra) {
      boton.className = 'tool';
      barra.prepend(boton);
    } else {
      boton.style.cssText = 'position:fixed;right:12px;top:42%;z-index:9999;background:#10243ded;color:white;border:1px solid #ffffff59;border-radius:50%;height:40px;width:40px;display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 2px 9px #0003';
      document.body.append(boton);
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('width','20');
    svg.setAttribute('height','20');
    const trazo = document.createElementNS(svg.namespaceURI,'path');
    trazo.setAttribute('stroke','currentColor');
    trazo.setAttribute('fill','none');
    trazo.setAttribute('stroke-width','1.8');
    svg.append(trazo);
    boton.append(svg);
  }
  let activo = false, audio, fuente, ganancia, carga, timer;
  function indicar(valor) {
    activo = valor;
    boton.setAttribute('aria-pressed', String(valor));
    boton.title = (valor ? 'Silenciar ' : 'Escuchar ') + etiqueta;
    boton.setAttribute('aria-label', boton.title);
    boton.classList.toggle('active', valor);
    if (portada) {
      buscar('#audio-icon-on').classList.toggle('hidden', !valor);
      buscar('#audio-icon-off').classList.toggle('hidden', valor);
      buscar('#audio-label').textContent = valor ? 'Mar activo' : 'Activar mar';
      boton.classList.toggle('sound-pulse', !valor);
    } else if (boton.id === 'ambiente-natural') {
      boton.classList.toggle('on', valor);
      if (!boton.classList.contains('tool')) boton.style.background = valor ? '#036963' : '#10243ded';
      boton.querySelector('path').setAttribute('d','M3 9h4l5-4v14l-5-4H3Z '+(valor ?
        'M15 8q4 4 0 8M18 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'));
    }
  }
  function ajustar() {
    let nivel = .46;
    if (nombre === 'viento') {
      const viento = Number(buscar('input[max="3"]')?.value ?? 1);
      nivel = .24 + viento * .15;
      fuente.playbackRate.setTargetAtTime(.85 + viento * .12, audio.currentTime, .5);
    }
    if (nombre === 'digestivo' && buscar('#play')?.textContent === 'Reanudar') nivel = 0;
    if (nombre === 'mar') nivel = portada ? .58 : .36 + .22 * (window.intensidadMarea ?? 1);
    if (nombre === 'pulmon' && buscar('#btnBreath').getAttribute('aria-pressed') === 'false') nivel = 0;
    ganancia.gain.setTargetAtTime(nivel, audio.currentTime, portada ? .55 : .09);
  }
  async function activar() {
    if (activo) return;
    indicar(true);
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      carga ||= audio.decodeAudioData(Uint8Array.from(atob(window.pistaNatural), c => c.charCodeAt(0)).buffer);
      const buffer = await carga;
      if (!activo || fuente) return;
      fuente = audio.createBufferSource();
      fuente.buffer = buffer;
      fuente.loop = true;
      ganancia = audio.createGain();
      ganancia.gain.value = 0;
      fuente.connect(ganancia).connect(audio.destination);
      ajustar();
      fuente.start(0, nombre === 'pulmon' ? (window.faseRespiratoria || 0) * buffer.duration : 0);
      if (['pulmon','digestivo','viento','mar'].includes(nombre) && !portada) timer = setInterval(ajustar,120);
    } catch (error) {
      apagar();
      carga = null;
      boton.title = 'Audio no disponible';
      console.warn(boton.title,error);
    }
  }
  function apagar() {
    indicar(false);
    clearInterval(timer);
    if (!fuente) return;
    ganancia.gain.setTargetAtTime(0,audio.currentTime,.055);
    fuente.stop(audio.currentTime + .35);
    fuente = null;
    setTimeout(() => { if (!activo) audio.suspend(); },400);
  }
  indicar(false);
  boton.addEventListener('click', () => activo ? apagar() : activar());
  document.addEventListener('visibilitychange', () => { if (document.hidden) apagar(); });
  window.addEventListener('pagehide', apagar);
  return activar;
}
