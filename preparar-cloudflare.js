#!/usr/bin/env node
/* =========================================================================
   preparar-cloudflare.js
   Deja el proyecto listo para publicarse con Cloudflare Workers (archivos estáticos).

   Qué hace:
     1) Crea  wrangler.jsonc        -> le dice a Cloudflare qué carpeta publicar (docs/) y cómo
                                       mostrar la página 404.
     2) Crea  scripts/build-cloudflare.js y el comando  npm run build:cloudflare
                                    -> los mismos 3 pasos que hacía GitHub Actions: optimizar fotos,
                                       ubicar obras en el mapa y armar el sitio. Si fallan las fotos o
                                       el mapa, igual se publica (igual que antes).
     3) Crea  .node-version (22)    -> fija la versión de Node con la que Cloudflare arma el sitio.
     4) Agrega a .gitignore: _respaldo-logo/, .wrangler/, .dev.vars, .env
     5) Completa "url" en config/sitio.json (por defecto https://cumorah.ar): es la dirección que usan
        el sitemap, robots.txt y los datos para buscadores.
     6) Mueve .github/workflows/build.yml a  .github/workflows-desactivados/  porque ese flujo publicaba
        en GitHub Pages (no funciona con repositorio privado). Cloudflare arma y publica solo cada vez que
        se sube un cambio. Nada se borra: si querés volver atrás, devolvé el archivo a su carpeta.

   USO (desde la carpeta del proyecto):
     node preparar-cloudflare.js                        -> SOLO MUESTRA qué haría
     node preparar-cloudflare.js --aplicar              -> aplica
     (opcional)  --nombre cumorah     nombre del Worker (letras minúsculas, números y guiones)
     (opcional)  --url https://cumorah.ar
   Es seguro correrlo dos veces: lo que ya está hecho se saltea.
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const APLICAR = process.argv.includes('--aplicar');
const arg = (n, def) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const NOMBRE = arg('--nombre', 'cumorah');
const URL_SITIO = arg('--url', 'https://cumorah.ar').replace(/\/+$/, '');

if (!fs.existsSync(path.join(RAIZ, 'build.js')) || !fs.existsSync(path.join(RAIZ, 'docs'))) {
  console.error('Ejecutá este archivo desde la carpeta del proyecto (la que tiene build.js y docs/).'); process.exit(1);
}
if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(NOMBRE)) {
  console.error('El nombre del Worker solo puede tener letras minúsculas, números y guiones (ej: cumorah).'); process.exit(1);
}
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(URL_SITIO)) {
  console.error('La dirección debe verse así: https://cumorah.ar (sin barra al final).'); process.exit(1);
}

const hoy = new Date().toISOString().slice(0, 10);
const leer = f => fs.existsSync(path.join(RAIZ, f)) ? fs.readFileSync(path.join(RAIZ, f), 'utf8') : null;
const acciones = [];   // { texto, hacer }
const nota = t => console.log('  ' + t);

/* 1) wrangler.jsonc */
const WRANGLER = `{
  // Configuración de Cloudflare Workers: publica la carpeta docs/ como sitio de archivos estáticos.
  "$schema": "node_modules/wrangler/config-schema.json",
  // Este nombre tiene que ser el mismo que le pongas al proyecto en el panel de Cloudflare.
  "name": "${NOMBRE}",
  "compatibility_date": "${hoy}",
  "assets": {
    "directory": "./docs",
    // Las direcciones inexistentes muestran docs/404.html (con código 404).
    "not_found_handling": "404-page"
    // html_handling: se deja el valor por defecto ("auto-trailing-slash"): obras.html se muestra como /obras
  }
}
`;
if (leer('wrangler.jsonc') === null) acciones.push({ texto: `crea wrangler.jsonc (Worker "${NOMBRE}", publica docs/)`, hacer: () => fs.writeFileSync(path.join(RAIZ, 'wrangler.jsonc'), WRANGLER) });
else nota('wrangler.jsonc: ya existe (se deja como está)');

/* 2) scripts/build-cloudflare.js + package.json */
const BUILD_CF = `// Armado del sitio en Cloudflare: los mismos pasos que hacía GitHub Actions.
// Si fallan las fotos o el mapa se sigue igual (el sitio usa la foto original / el centro de la ciudad).
const { spawnSync } = require('child_process');
const path = require('path');
const raiz = path.join(__dirname, '..');
const correr = (archivo, tolerante) => {
  console.log('\\n> node ' + archivo);
  const r = spawnSync(process.execPath, [archivo], { cwd: raiz, stdio: 'inherit' });
  if (r.status !== 0) {
    if (tolerante) { console.warn('(aviso) ' + archivo + ' terminó con error; se sigue igual'); return; }
    process.exit(r.status || 1);
  }
};
correr('optimizar-imagenes.js', true);
correr('scripts/geocodificar.js', true);
correr('build.js', false);
`;
if (leer('scripts/build-cloudflare.js') === null) acciones.push({ texto: 'crea scripts/build-cloudflare.js (optimizar fotos + mapa + armar sitio)', hacer: () => fs.writeFileSync(path.join(RAIZ, 'scripts/build-cloudflare.js'), BUILD_CF) });
else nota('scripts/build-cloudflare.js: ya existe');

const pkg = JSON.parse(leer('package.json'));
if (!(pkg.scripts && pkg.scripts['build:cloudflare'])) {
  acciones.push({
    texto: 'agrega a package.json el comando  npm run build:cloudflare',
    hacer: () => { pkg.scripts = pkg.scripts || {}; pkg.scripts['build:cloudflare'] = 'node scripts/build-cloudflare.js'; fs.writeFileSync(path.join(RAIZ, 'package.json'), JSON.stringify(pkg, null, 2) + '\n'); }
  });
} else nota('package.json: build:cloudflare ya existe');

/* 3) .node-version */
if (leer('.node-version') === null) acciones.push({ texto: 'crea .node-version (Node 22)', hacer: () => fs.writeFileSync(path.join(RAIZ, '.node-version'), '22\n') });
else nota('.node-version: ya existe');

/* 4) .gitignore */
const gi = leer('.gitignore') || '';
const lineasGi = ['_respaldo-logo/', '.wrangler/', '.dev.vars', '.env'];
const faltan = lineasGi.filter(l => !gi.split(/\r?\n/).map(x => x.trim()).includes(l));
if (faltan.length) acciones.push({ texto: `agrega a .gitignore: ${faltan.join(', ')}`, hacer: () => fs.writeFileSync(path.join(RAIZ, '.gitignore'), gi.replace(/\s*$/, '\n') + faltan.join('\n') + '\n') });
else nota('.gitignore: ya tiene esas líneas');

/* 5) config/sitio.json: "url" */
const sitioTxt = leer('config/sitio.json');
if (sitioTxt !== null) {
  const sitio = JSON.parse(sitioTxt);
  if (sitio.url === URL_SITIO) nota(`config/sitio.json: "url" ya es ${URL_SITIO}`);
  else acciones.push({
    texto: `config/sitio.json: "url" = "${URL_SITIO}"${sitio.url ? ` (antes: "${sitio.url}")` : ''}`,
    hacer: () => {
      let nuevo;
      if ('url' in sitio) nuevo = sitioTxt.replace(/("url"\s*:\s*)"[^"]*"/, `$1"${URL_SITIO}"`);
      else nuevo = sitioTxt.replace(/^\{\s*\r?\n/, `{\n  "url": "${URL_SITIO}",\n`);
      JSON.parse(nuevo);                                   // si quedó mal formado, no se escribe
      fs.writeFileSync(path.join(RAIZ, 'config/sitio.json'), nuevo);
    }
  });
}

/* 6) Desactivar el flujo de GitHub Pages */
const wf = path.join(RAIZ, '.github/workflows/build.yml');
if (fs.existsSync(wf)) acciones.push({
  texto: 'mueve .github/workflows/build.yml a .github/workflows-desactivados/ (publicaba en GitHub Pages)',
  hacer: () => { const d = path.join(RAIZ, '.github/workflows-desactivados'); fs.mkdirSync(d, { recursive: true }); fs.renameSync(wf, path.join(d, 'build.yml')); }
});
else nota('.github/workflows/build.yml: ya no está en su lugar original');

/* ---------------- Ejecutar ---------------- */
console.log(APLICAR ? '=== APLICANDO CAMBIOS ===' : '=== SIMULACIÓN (no se cambia nada; agregá --aplicar para aplicar) ===');
if (!acciones.length) console.log('  No hay nada para hacer: el proyecto ya está preparado.');
acciones.forEach(a => { console.log(`  ${APLICAR ? 'hecho: ' : 'haría: '}${a.texto}`); if (APLICAR) a.hacer(); });
if (!APLICAR) { console.log('\nNo se modificó ningún archivo.'); process.exit(0); }
console.log('\nListo. Probalo en tu computadora:  npx wrangler dev   (abre un servidor local con las mismas reglas que Cloudflare)');
