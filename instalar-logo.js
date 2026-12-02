#!/usr/bin/env node
/* =========================================================================
   instalar-logo.js
   Instala el logo de Cumorah en el sitio:

   1) A partir de tu archivo (JPG/PNG con fondo blanco) crea dos PNG transparentes:
        docs/img/logo-rectangular.png         letras NEGRAS  (para fondo claro)
        docs/img/logo-rectangular-blanco.png  letras BLANCAS (para fondo oscuro)
      El ícono amarillo se mantiene en las dos.
   2) Cambia el encabezado de las páginas: logo blanco mientras el menú está sobre la
      portada oscura, y logo negro cuando el menú se vuelve blanco al bajar.
      En el pie de página (fondo oscuro) usa el logo blanco.
   3) Crea los íconos de la pestaña (favicon) a partir de tu ícono:
        docs/img/favicon/newicon.(png|svg|jpg|webp)  si existe; si no, usa el ícono del logo.
      Genera favicon-96x96.png, apple-touch-icon.png, web-app-manifest-*.png,
      favicon.svg, docs/favicon.ico y docs/img/logo.png.
   4) Cambia el nombre del logo en los textos alternativos ("Cumorah").

   Los archivos que reemplaza se copian antes a la carpeta  _respaldo-logo/  (podés borrarla después).

   USO (desde la carpeta del proyecto):
     node instalar-logo.js --logo "C:\ruta\mi-logo.jpg"            -> SOLO MUESTRA qué haría
     node instalar-logo.js --logo "C:\ruta\mi-logo.jpg" --aplicar  -> aplica
     (opcional)  --icono "C:\ruta\icono.png"   para indicar el ícono a mano
   Después:  node build.js   y en el navegador Ctrl+F5
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const DOCS = path.join(RAIZ, 'docs');
const IMG = path.join(DOCS, 'img');
const arg = n => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null; };
const APLICAR = process.argv.includes('--aplicar');
const LOGO = arg('--logo');
const ICONO_ARG = arg('--icono');
const MARCA = 'Cumorah';
const ANCHO_LOGO = 900;

if (!fs.existsSync(path.join(RAIZ, 'build.js')) || !fs.existsSync(DOCS)) {
  console.error('Ejecutá este archivo desde la carpeta del proyecto (la que tiene build.js y docs/).'); process.exit(1);
}
if (!LOGO || !fs.existsSync(LOGO)) {
  console.error('Indicá tu logo así:  node instalar-logo.js --logo "C:\\ruta\\mi-logo.jpg"'); process.exit(1);
}
let sharp;
try { sharp = require('sharp'); } catch { console.error('Falta "sharp": corré  npm install  y probá de nuevo.'); process.exit(1); }

/* ---------------- 1) Logo: fondo blanco -> transparente, en dos colores ---------------- */
async function leerLogo() {
  const { data, info } = await sharp(LOGO).flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // Color de acento del ícono: valor mediano de los píxeles bien saturados y claros.
  const R = [], G = [], Bz = [];
  for (let p = 0; p < w * h; p++) {
    const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 100 && r > 200) { R.push(r); G.push(g); Bz.push(b); }
  }
  const mediana = a => a.sort((x, y) => x - y)[a.length >> 1];
  const Y = R.length > 50 ? [mediana(R), mediana(G), mediana(Bz)] : null;   // null: el logo no tiene color de acento
  return { data, w, h, Y };
}
function pintar({ data, w, h, Y }, colorTexto) {
  const out = Buffer.alloc(w * h * 4);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;   // caja del ícono de color
  for (let p = 0; p < w * h; p++) {
    const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    let a, c, color = false;
    if (Y && sat > 14) { a = (255 - b) / Math.max(1, 255 - Y[2]); c = Y; color = true; }
    else { a = 1 - ((r + g + b) / 3) / 255; c = colorTexto; }
    a = Math.max(0, Math.min(1, a));
    if (a < 0.04) a = 0; if (a > 0.96) a = 1;
    out[p * 4] = c[0]; out[p * 4 + 1] = c[1]; out[p * 4 + 2] = c[2]; out[p * 4 + 3] = Math.round(a * 255);
    if (color && a > 0.5) { const x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { img: sharp(out, { raw: { width: w, height: h, channels: 4 } }), caja: x1 >= 0 ? { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 } : null };
}

/* ---------------- 3) Íconos ---------------- */
function buscarIcono() {
  if (ICONO_ARG) return fs.existsSync(ICONO_ARG) ? ICONO_ARG : null;
  for (const e of ['png', 'svg', 'jpg', 'jpeg', 'webp']) {
    const f = path.join(IMG, 'favicon', `newicon.${e}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}
const icoArchivo = pngs => {
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let off = 6 + 16 * pngs.length;
  const ent = pngs.map(p => {
    const e = Buffer.alloc(16); e[0] = p.size >= 256 ? 0 : p.size; e[1] = e[0];
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(p.buf.length, 8); e.writeUInt32LE(off, 12); off += p.buf.length; return e;
  });
  return Buffer.concat([head, ...ent, ...pngs.map(p => p.buf)]);
};

/* ---------------- 2) HTML: encabezado y pie ---------------- */
const IMG_NEGRO = 'img/logo-rectangular.png';
const IMG_BLANCO = 'img/logo-rectangular-blanco.png';
const CSS_MARCADOR = '/* ===== Logo Cumorah: blanco sobre fondo oscuro, negro sobre fondo claro ===== */';
const CSS_LOGO = `
${CSS_MARCADOR}
.header:not(.con-sombra) .logo-sobre-claro,
.header.con-sombra .logo-sobre-oscuro {
  display: none;
}
`;
const PAGINAS = ['index', 'obras', 'novedades', 'nosotros', 'contacto', 'novedad', 'obra', '404'];

function editarHTML(src, W, H) {
  let n = 0;
  const cuenta = (re, fn) => { src = src.replace(re, (...a) => { n++; return fn(...a); }); };
  const attrs = `width="${W}" height="${H}"`;
  // Encabezado (con alt): dos imágenes, una por cada fondo.
  cuenta(/<img\s+src="img\/logo-rectangular\.png"\s+alt="DyScon S\.A\."\s+width="480"\s+height="141"\s*>/g,
    () => `<img class="logo-sobre-oscuro" src="${IMG_BLANCO}" alt="${MARCA}" ${attrs}><img class="logo-sobre-claro" src="${IMG_NEGRO}" alt="" ${attrs}>`);
  // Pie (alt vacío, fondo oscuro): logo blanco.
  cuenta(/<img\s+src="img\/logo-rectangular\.png"\s+alt=""\s+width="480"\s+height="141"\s*>/g,
    () => `<img src="${IMG_BLANCO}" alt="" ${attrs}>`);
  // Página 404 (arma las imágenes con document.write).
  cuenta(/document\.write\('<img src="' \+ RAIZ \+ 'img\/logo-rectangular\.png" alt="DyScon S\.A\." width="480" height="141">'\);/g,
    () => `document.write('<img class="logo-sobre-oscuro" src="' + RAIZ + '${IMG_BLANCO}" alt="${MARCA}" ${attrs}><img class="logo-sobre-claro" src="' + RAIZ + '${IMG_NEGRO}" alt="" ${attrs}>');`);
  cuenta(/document\.write\('<img src="' \+ RAIZ \+ 'img\/logo-rectangular\.png" alt="" width="480" height="141">'\);/g,
    () => `document.write('<img src="' + RAIZ + '${IMG_BLANCO}" alt="" ${attrs}>');`);
  // Nombre en el enlace del logo y en el aviso sin JavaScript.
  cuenta(/aria-label="DyScon S\.A\. - Inicio"/g, () => `aria-label="${MARCA} - Inicio"`);
  cuenta(/<noscript>DyScon S\.A\.<\/noscript>/g, () => `<noscript>${MARCA}</noscript>`);
  return { src, n };
}

(async () => {
  console.log(APLICAR ? '=== APLICANDO CAMBIOS ===' : '=== SIMULACIÓN (no se cambia nada; agregá --aplicar para aplicar) ===');
  const L = await leerLogo();
  const negro = pintar(L, [0, 0, 0]);
  const blanco = pintar(L, [255, 255, 255]);
  const bufNegro = await negro.img.clone().resize({ width: ANCHO_LOGO }).png({ compressionLevel: 9 }).toBuffer();
  const bufBlanco = await blanco.img.clone().resize({ width: ANCHO_LOGO }).png({ compressionLevel: 9 }).toBuffer();
  const meta = await sharp(bufNegro).metadata();
  const W = meta.width, H = meta.height;
  console.log(`Logo: ${L.w}x${L.h} -> ${W}x${H} PNG transparente (negro y blanco). Color de acento: ${L.Y ? `rgb(${L.Y.join(',')})` : 'ninguno'}.`);

  // Ícono
  const fIcono = buscarIcono();
  let iconoBuf, iconoSvg = null, origenIcono;
  if (fIcono) {
    origenIcono = path.relative(RAIZ, fIcono);
    if (fIcono.toLowerCase().endsWith('.svg')) iconoSvg = fs.readFileSync(fIcono);
    iconoBuf = await sharp(fIcono, { density: 300 }).ensureAlpha().png().toBuffer();
  } else if (negro.caja) {
    origenIcono = 'el ícono amarillo del logo';
    iconoBuf = await negro.img.clone().extract(negro.caja).png().toBuffer();
  } else {
    console.error('No encontré un ícono: poné docs/img/favicon/newicon.png o usá --icono.'); process.exit(1);
  }
  try { iconoBuf = await sharp(iconoBuf).trim().png().toBuffer(); } catch { /* sin bordes que recortar */ }
  const cuadrado = async (tam, fondo, relleno) => {
    const lado = Math.round(tam * (1 - relleno * 2));
    const interno = await sharp(iconoBuf).resize(lado, lado, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    return sharp({ create: { width: tam, height: tam, channels: 4, background: fondo } })
      .composite([{ input: interno, gravity: 'center' }]).png({ compressionLevel: 9 }).toBuffer();
  };
  const T = { r: 0, g: 0, b: 0, alpha: 0 }, B = { r: 255, g: 255, b: 255, alpha: 1 };
  console.log(`Íconos: a partir de ${origenIcono}.`);

  // Archivos a escribir
  const archivos = [
    ['img/logo-rectangular.png', bufNegro],
    ['img/logo-rectangular-blanco.png', bufBlanco],
    ['img/favicon/favicon-96x96.png', await cuadrado(96, T, 0.06)],
    ['img/favicon/apple-touch-icon.png', await cuadrado(180, B, 0.14)],
    ['img/favicon/web-app-manifest-192x192.png', await cuadrado(192, B, 0.12)],
    ['img/favicon/web-app-manifest-512x512.png', await cuadrado(512, B, 0.12)],
    ['img/logo.png', await cuadrado(917, T, 0.06)],
    ['favicon.ico', icoArchivo([{ size: 16, buf: await cuadrado(16, T, 0.04) }, { size: 32, buf: await cuadrado(32, T, 0.05) }, { size: 48, buf: await cuadrado(48, T, 0.05) }])]
  ];
  const svg256 = (await cuadrado(256, T, 0.04)).toString('base64');
  archivos.push(['img/favicon/favicon.svg', iconoSvg ||
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256" width="256" height="256"><image width="256" height="256" xlink:href="data:image/png;base64,${svg256}"/></svg>`)]);
  archivos.forEach(([rel, b]) => console.log(`  ${fs.existsSync(path.join(DOCS, rel)) ? 'reemplaza' : 'crea     '} docs/${rel}  (${(b.length / 1024).toFixed(0)} KB)`));

  // HTML
  const htmls = [];
  for (const p of PAGINAS) {
    const f = path.join(DOCS, `${p}.html`);
    if (!fs.existsSync(f)) continue;
    const { src, n } = editarHTML(fs.readFileSync(f, 'utf8'), W, H);
    console.log(`  ${p}.html: ${n} cambio${n === 1 ? '' : 's'}${n ? '' : ' (ya estaba aplicado)'}`);
    if (n) htmls.push([f, src]);
  }
  const fCss = path.join(DOCS, 'css/styles.css');
  const cssViejo = fs.readFileSync(fCss, 'utf8');
  const cssNuevo = cssViejo.includes(CSS_MARCADOR) ? null : cssViejo.replace(/\s*$/, '\n') + CSS_LOGO;
  console.log(`  css/styles.css: ${cssNuevo ? 'se agregan 5 líneas para alternar el logo' : 'ya estaba aplicado'}`);

  if (!APLICAR) { console.log('\nNo se modificó ningún archivo.'); return; }

  // Respaldo y escritura
  const resp = path.join(RAIZ, '_respaldo-logo');
  const guardar = f => {
    if (!fs.existsSync(f)) return;
    const d = path.join(resp, path.relative(DOCS, f));
    if (fs.existsSync(d)) return;                        // no pisar un respaldo anterior
    fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(f, d);
  };
  archivos.forEach(([rel, b]) => { const f = path.join(DOCS, rel); guardar(f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); });
  htmls.forEach(([f, s]) => { guardar(f); fs.writeFileSync(f, s); });
  if (cssNuevo) { guardar(fCss); fs.writeFileSync(fCss, cssNuevo); }
  console.log(`\nListo. Respaldo de lo reemplazado en: _respaldo-logo/`);
  console.log('Siguiente paso:  node build.js   y en el navegador Ctrl+F5');
})();
