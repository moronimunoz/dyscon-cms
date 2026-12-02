// Armado del sitio en Cloudflare: los mismos pasos que hacía GitHub Actions.
// Si fallan las fotos o el mapa se sigue igual (el sitio usa la foto original / el centro de la ciudad).
const { spawnSync } = require('child_process');
const path = require('path');
const raiz = path.join(__dirname, '..');
const correr = (archivo, tolerante) => {
  console.log('\n> node ' + archivo);
  const r = spawnSync(process.execPath, [archivo], { cwd: raiz, stdio: 'inherit' });
  if (r.status !== 0) {
    if (tolerante) { console.warn('(aviso) ' + archivo + ' terminó con error; se sigue igual'); return; }
    process.exit(r.status || 1);
  }
};
correr('optimizar-imagenes.js', true);
correr('scripts/geocodificar.js', true);
correr('build.js', false);
