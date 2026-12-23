// Incrusta __tools__/interior-energia.js en los modelos de energía, entre sus marcas.
// Uso: node __tools__/inyectar-interior.cjs   (después subir el ?v= de los iframes)
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
const lib = fs.readFileSync(path.join(__dirname, 'interior-energia.js'), 'utf8').replace(/\r\n/g, '\n').trim();
if (/`|\$\{|<\/script/i.test(lib)) throw new Error('La fuente no puede tener acentos graves, ${ ni cierre de script');
const A = '/*<interior-energia>*/', B = '/*</interior-energia>*/';
for (const f of [
  'modelo3D_eolico/parque-eolico-3d.html',
  'modelo3D_mareomotriz/maqueta-mareomotriz-3d-v2.html',
  'modelo3D-central_nuclear/central-nuclear-3d.html',
  'modelo3D_parque_solar/Parque Solar 3D (descarga).html',
]) {
  const p = path.join(raiz, f), s = fs.readFileSync(p, 'utf8'), i = s.indexOf(A), j = s.indexOf(B);
  if (i < 0 || j < i) throw new Error('Faltan las marcas en ' + f);
  fs.writeFileSync(p, s.slice(0, i + A.length) + '\n' + lib + '\n' + s.slice(j));
  console.log('ok', f);
}
