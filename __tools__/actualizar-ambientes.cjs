// Ejecutar con Node desde la raíz tras editar una pista MP3 o el reproductor.
// La copia integrada permite decodificar audio en file:// sin fetch ni servidor.
const fs = require('node:fs');
const dir = 'assets/ambiente/';
const player = fs.readFileSync(dir + 'reproductor.js','utf8').trimEnd();
const pistas = {
  'index.html':'mar', 'modelo3D_mareomotriz':'mar',
  'modelo3D_eolico':'viento','modelo3D_parque_solar':'campo',
  'modelo3D-central_nuclear':'central','modelos3D_rocket':'base',
  'modelado3D_corazon':'latido','modelado3D_pulmon':'pulmon',
  'modelo3D-digestivo':'digestivo'
};
for (const file of ['index.html', ...fs.globSync('model*/**/*.html')]) {
  const key = pistas[file.split(/[\\/]/)[0]];
  if (!key) continue;
  const src = fs.readFileSync(file,'utf8');
  const marker = key === 'latido' ? 'Uint8Array.from(atob("' : 'window.pistaNatural="';
  if (!src.includes(marker)) continue;
  const data = fs.readFileSync(dir + key + '.mp3').toString('base64');
  const start = src.indexOf(marker) + marker.length;
  const end = src.indexOf('"',start);
  if (end <= start) throw Error(file);
  let out = src.slice(0,start) + data + src.slice(end);
  const pos = out.indexOf('/* Reproducción de ambientes locales.');
  if (pos >= 0) out = out.slice(0,pos) + player + '\n' + out.slice(out.indexOf(marker));
  if (src !== out) fs.writeFileSync(file,out);
}
