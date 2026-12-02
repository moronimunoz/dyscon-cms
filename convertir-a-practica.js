#!/usr/bin/env node
/* =========================================================================
   convertir-a-practica.js
   Convierte el contenido de DyScon en material de práctica:

   1) IMÁGENES de obras y novedades -> una sola imagen de ejemplo.
      Se borra todo docs/img/obras, docs/img/novedades y docs/img/og, y se crea
      la carpeta "placeholder" con copias numeradas de la misma imagen (así cada
      obra conserva la misma cantidad de fotos y las galerías siguen funcionando).
      NO toca docs/video, el hero, el logo, las marcas ni las imágenes de Nosotros/Contacto.

   2) TEXTOS -> lorem ipsum con la MISMA cantidad de caracteres.
      Se conservan los nombres de las obras y las novedades (y todo lo que hace
      funcionar los filtros y el mapa: categoría, tipo, estado, ubicación, direcciones).
      Los números (años, superficies) se dejan: son datos, no texto.
      Las etiquetas HTML (<p>, <b>, <a href=...>) y los enlaces no se tocan.

   USO (desde la carpeta del proyecto):
     node convertir-a-practica.js                      -> SOLO MUESTRA qué haría (no cambia nada)
     node convertir-a-practica.js --aplicar            -> aplica los cambios
     node convertir-a-practica.js --aplicar --imagen mi-foto.jpg   -> usa TU imagen

   Después:  node optimizar-imagenes.js   y   node build.js
   ANTES de --aplicar: tené el ZIP original guardado. Esto borra fotos y reescribe textos.
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const DOCS = path.join(RAIZ, 'docs');
const APLICAR = process.argv.includes('--aplicar');
const iImg = process.argv.indexOf('--imagen');
const IMAGEN_PROPIA = iImg > -1 ? process.argv[iImg + 1] : null;

if (!fs.existsSync(path.join(RAIZ, 'content/obras')) || !fs.existsSync(path.join(RAIZ, 'build.js'))) {
  console.error('Ejecutá este archivo desde la carpeta del proyecto (la que tiene build.js y content/).');
  process.exit(1);
}
if (IMAGEN_PROPIA && !fs.existsSync(IMAGEN_PROPIA)) {
  console.error(`No encuentro la imagen: ${IMAGEN_PROPIA}`);
  process.exit(1);
}

/* ------------------------- Lorem ipsum con largo exacto ------------------------- */
const BASE = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et ' +
  'dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
  'consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint ' +
  'occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum').split(' ');
const PORLARGO = {};
BASE.forEach(w => (PORLARGO[w.length] = PORLARGO[w.length] || []).push(w));
let contador = 0;
const palabra = largo => {
  const lista = PORLARGO[largo];
  if (lista) return lista[contador++ % lista.length];
  let s = '';                                   // no hay una palabra de ese largo: se juntan y se corta
  while (s.length < largo) s += BASE[contador++ % BASE.length];
  return s.slice(0, largo);
};
const LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g;
const conMayusculas = (orig, w) =>
  orig.length > 1 && orig === orig.toUpperCase() ? w.toUpperCase()
    : orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1)
      : w;
// Cambia solo el texto: las etiquetas HTML y las entidades (&nbsp; &amp;) quedan como están.
const lorem = s => typeof s !== 'string' ? s
  : s.split(/(<[^>]*>|&[a-zA-Z#0-9]+;)/).map((p, i) =>
    i % 2 ? p : p.replace(LETRAS, m => conMayusculas(m, palabra(m.length)))).join('');
const loremLista = l => Array.isArray(l) ? l.map(lorem) : l;

/* ------------------------------- Utilidades ------------------------------- */
const leerJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const escribirJSON = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
const listar = d => fs.readdirSync(d).filter(f => f.endsWith('.json')).sort().map(f => path.join(d, f));
const carpetaPeso = d => {
  if (!fs.existsSync(d)) return { n: 0, mb: 0 };
  let n = 0, b = 0;
  const rec = x => fs.readdirSync(x, { withFileTypes: true }).forEach(e => {
    const p = path.join(x, e.name);
    if (e.isDirectory()) rec(p); else { n++; b += fs.statSync(p).size; }
  });
  rec(d);
  return { n, mb: (b / 1048576).toFixed(1) };
};
const pad = i => String(i).padStart(2, '0');
const ruta = (carpeta, i) => `/img/${carpeta}/placeholder/${pad(i)}.jpg`;

/* ------------------------------- Contenido ------------------------------- */
const archivosObras = listar(path.join(RAIZ, 'content/obras'));
const archivosNovedades = listar(path.join(RAIZ, 'content/novedades'));
const CAMPOS_TEXTO_OBRA = ['con', 'comitente', 'superficie', 'plazo', 'resumen'];
const CAMPOS_LISTA_OBRA = ['descripcion', 'datos_extra'];

const cambios = [];        // [archivo, datos nuevos]
let maxObras = 1, maxNovedades = 1, caracteres = 0;
const muestra = [];

const contar = d => {
  let n = 0;
  const rec = v => typeof v === 'string' ? (n += v.length) : Array.isArray(v) ? v.forEach(rec) : v && typeof v === 'object' ? Object.values(v).forEach(rec) : 0;
  rec(d);
  return n;
};

function convertirVideos(j, carpeta) {
  if (!Array.isArray(j.videos)) return;
  j.videos.forEach(v => { if (v && v.archivo && v.poster) v.poster = ruta(carpeta, 0); });
}

archivosObras.forEach(f => {
  const j = leerJSON(f);
  const antes = { ...j };
  const n = (j.fotos || []).length;
  maxObras = Math.max(maxObras, n);
  if (n) j.fotos = j.fotos.map((_, i) => ruta('obras', i));
  if (j.portada) j.portada = ruta('obras', 0);
  if (j.miniatura) j.miniatura = ruta('obras', 0);
  convertirVideos(j, 'obras');
  CAMPOS_TEXTO_OBRA.forEach(c => { if (typeof j[c] === 'string') { caracteres += j[c].length; j[c] = lorem(j[c]); } });
  CAMPOS_LISTA_OBRA.forEach(c => { if (Array.isArray(j[c])) { caracteres += contar(j[c]); j[c] = loremLista(j[c]); } });
  cambios.push([f, j]);
  if (muestra.length < 2 && antes.resumen) muestra.push([antes.nombre, antes.resumen.replace(/<[^>]+>/g, '').slice(0, 110), j.resumen.replace(/<[^>]+>/g, '').slice(0, 110)]);
});

archivosNovedades.forEach(f => {
  const j = leerJSON(f);
  const n = (j.fotos || []).length;
  maxNovedades = Math.max(maxNovedades, n);
  if (n) j.fotos = j.fotos.map((_, i) => ruta('novedades', i));
  if (j.portada) j.portada = ruta('novedades', 0);
  convertirVideos(j, 'novedades');
  if (typeof j.resumen === 'string') { caracteres += j.resumen.length; j.resumen = lorem(j.resumen); }
  if (Array.isArray(j.texto)) { caracteres += contar(j.texto); j.texto = loremLista(j.texto); }
  cambios.push([f, j]);
});

// Proyecto destacado del inicio y línea de tiempo: solo los textos largos.
const fDest = path.join(RAIZ, 'content/inicio/proyecto-destacado.json');
if (fs.existsSync(fDest)) {
  const j = leerJSON(fDest);
  if (typeof j.texto === 'string') { caracteres += j.texto.length; j.texto = lorem(j.texto); }
  cambios.push([fDest, j]);
}
const fTray = path.join(RAIZ, 'content/empresa/trayectoria.json');
if (fs.existsSync(fTray)) {
  const j = leerJSON(fTray);
  (j.hitos || []).forEach(h => { if (typeof h.texto === 'string') { caracteres += h.texto.length; h.texto = lorem(h.texto); } });
  cambios.push([fTray, j]);
}

/* ------------------------------- Resumen previo ------------------------------- */
const pObras = carpetaPeso(path.join(DOCS, 'img/obras'));
const pNov = carpetaPeso(path.join(DOCS, 'img/novedades'));
const pOg = carpetaPeso(path.join(DOCS, 'img/og'));
console.log(APLICAR ? '=== APLICANDO CAMBIOS ===' : '=== SIMULACIÓN (no se cambia nada; agregá --aplicar para aplicar) ===');
console.log(`Obras: ${archivosObras.length} | Novedades: ${archivosNovedades.length}`);
console.log(`Se borran: img/obras ${pObras.n} archivos (${pObras.mb} MB) | img/novedades ${pNov.n} (${pNov.mb} MB) | img/og ${pOg.n} (${pOg.mb} MB)`);
console.log(`Se crean: ${maxObras} copias de la imagen de ejemplo para obras y ${maxNovedades} para novedades.`);
console.log(`Texto que pasa a lorem: ${caracteres} caracteres, con el mismo largo cada palabra.`);
console.log(`Se conservan: nombres, categorías, tipo, estado, ubicación, direcciones, títulos de novedades, videos, hero, logo y marcas.`);
muestra.forEach(([n, a, d]) => console.log(`\n  Ejemplo (${n}):\n   antes:   ${a}\n   después: ${d}`));
if (!APLICAR) { console.log('\nNo se modificó ningún archivo.'); process.exit(0); }

/* ------------------------------- Aplicar ------------------------------- */
(async () => {
  let sharp;
  try { sharp = require('sharp'); } catch { console.error('Falta "sharp": corré  npm install  y probá de nuevo.'); process.exit(1); }

  // 1) Imagen de ejemplo (la tuya, o una gris neutra sin texto)
  let buf;
  if (IMAGEN_PROPIA) {
    buf = await sharp(IMAGEN_PROPIA).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  } else {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1067">
      <rect width="1600" height="1067" fill="#d5d9de"/>
      <polygon points="260,820 640,420 900,700 1060,540 1340,820" fill="#b3bac2"/>
      <circle cx="1130" cy="330" r="85" fill="#eef0f2"/></svg>`;
    buf = await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
  }

  // 2) Borrar imágenes viejas y crear las copias de ejemplo
  ['img/obras', 'img/novedades', 'img/og'].forEach(d => fs.rmSync(path.join(DOCS, d), { recursive: true, force: true }));
  [['obras', maxObras], ['novedades', maxNovedades]].forEach(([carpeta, max]) => {
    const dir = path.join(DOCS, 'img', carpeta, 'placeholder');
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < max; i++) fs.writeFileSync(path.join(dir, `${pad(i)}.jpg`), buf);
  });

  // 3) Reescribir el contenido
  cambios.forEach(([f, d]) => escribirJSON(f, d));

  console.log(`\nListo. Imagen de ejemplo: ${(buf.length / 1024).toFixed(0)} KB. Archivos de contenido reescritos: ${cambios.length}.`);
  console.log('Siguiente paso:  node optimizar-imagenes.js   y después   node build.js');
})();
