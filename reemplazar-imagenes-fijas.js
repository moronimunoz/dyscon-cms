#!/usr/bin/env node
/* =========================================================================
   reemplazar-imagenes-fijas.js
   Reemplaza las FOTOS Y FONDOS de las páginas fijas por una imagen de ejemplo
   con el MISMO nombre y el MISMO tamaño en píxeles (así no hay que tocar ningún
   HTML ni CSS y el diseño no se mueve):

     img/nosotros.jpg                      (fondo de "Nosotros" en el inicio)
     img/nosotros/00.jpg, equipo.jpeg, obra.jpg   (página Nosotros)
     img/contacto/portada.jpg, formulario.jpg, retro.jpg, team.jpg, brown.png
     img/destacado/nodo.jpg                (proyecto destacado del inicio)

   NO se tocan: logos (logo.png, logo-rectangular.png, favicon, logos del proyecto
   destacado), logos de marcas (img/marcas/) ni la imagen del hero (poster.jpg).

   USO (desde la carpeta del proyecto):
     node reemplazar-imagenes-fijas.js                      -> SOLO MUESTRA qué haría
     node reemplazar-imagenes-fijas.js --aplicar            -> reemplaza
     node reemplazar-imagenes-fijas.js --aplicar --imagen mi-foto.jpg   -> usa TU imagen
                                                               (se recorta para que calce)
   Después:  node optimizar-imagenes.js   y   node build.js
   En el navegador: Ctrl+F5 para no ver las imágenes viejas guardadas en caché.
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const IMG = path.join(RAIZ, 'docs/img');
const APLICAR = process.argv.includes('--aplicar');
const iImg = process.argv.indexOf('--imagen');
const IMAGEN_PROPIA = iImg > -1 ? process.argv[iImg + 1] : null;

const ARCHIVOS = [
  'nosotros.jpg',
  'nosotros/00.jpg', 'nosotros/equipo.jpeg', 'nosotros/obra.jpg',
  'contacto/portada.jpg', 'contacto/formulario.jpg', 'contacto/retro.jpg', 'contacto/team.jpg', 'contacto/brown.png',
  'destacado/nodo.jpg'
];
// Versiones livianas que crea el optimizador a partir de las anteriores: se borran para que se rehagan.
const DERIVADAS = ['destacado/nodo-sm.webp', 'destacado/nodo-lg.webp'];

if (!fs.existsSync(path.join(RAIZ, 'build.js')) || !fs.existsSync(IMG)) {
  console.error('Ejecutá este archivo desde la carpeta del proyecto (la que tiene build.js y docs/).');
  process.exit(1);
}
if (IMAGEN_PROPIA && !fs.existsSync(IMAGEN_PROPIA)) {
  console.error(`No encuentro la imagen: ${IMAGEN_PROPIA}`);
  process.exit(1);
}
let sharp;
try { sharp = require('sharp'); } catch { console.error('Falta "sharp": corré  npm install  y probá de nuevo.'); process.exit(1); }

const gris = (w, h) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1600 1067" preserveAspectRatio="xMidYMid slice">
    <rect width="1600" height="1067" fill="#d5d9de"/>
    <polygon points="260,820 640,420 900,700 1060,540 1340,820" fill="#b3bac2"/>
    <circle cx="1130" cy="330" r="85" fill="#eef0f2"/></svg>`);

(async () => {
  console.log(APLICAR ? '=== APLICANDO CAMBIOS ===' : '=== SIMULACIÓN (no se cambia nada; agregá --aplicar para aplicar) ===');
  let hechos = 0, faltan = 0;
  for (const rel of ARCHIVOS) {
    const f = path.join(IMG, rel);
    if (!fs.existsSync(f)) { console.log(`  (no está) img/${rel}`); faltan++; continue; }
    const meta = await sharp(f).metadata();
    const kb = (fs.statSync(f).size / 1024).toFixed(0);
    console.log(`  img/${rel}  ${meta.width}x${meta.height}  ${kb} KB`);
    if (!APLICAR) continue;

    let img = IMAGEN_PROPIA
      ? sharp(IMAGEN_PROPIA).rotate().resize(meta.width, meta.height, { fit: 'cover', position: 'attention' })
      : sharp(gris(meta.width, meta.height));
    const ext = path.extname(f).toLowerCase();
    img = ext === '.png' ? img.png({ compressionLevel: 9 }) : img.jpeg({ quality: 80, mozjpeg: true });
    fs.writeFileSync(f, await img.toBuffer());
    hechos++;
  }
  if (APLICAR) {
    DERIVADAS.forEach(d => fs.rmSync(path.join(IMG, d), { force: true }));
    console.log(`\nListo. Imágenes reemplazadas: ${hechos}${faltan ? ` | no encontradas: ${faltan}` : ''}.`);
    console.log('Siguiente paso:  node optimizar-imagenes.js   y después   node build.js   (y Ctrl+F5 en el navegador)');
  } else {
    console.log(`\nSe reemplazarían ${ARCHIVOS.length - faltan} imágenes, conservando nombre y tamaño. No se modificó ningún archivo.`);
  }
})();
