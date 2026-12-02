#!/usr/bin/env node
/* =========================================================================
   convertir-textos-fijos.js
   Pasa a lorem ipsum (con la MISMA cantidad de caracteres) los PÁRRAFOS DE CUERPO de
   las páginas fijas: index, nosotros, contacto, obras y novedades.

   Qué cuenta como "párrafo de cuerpo": un <p> sin clase, de 60 caracteres o más,
   que no esté dentro del menú, el pie de página ni un formulario.

   NO se toca: menú, botones, formulario, títulos (h1..h6), pie de página, migas de pan
   ("Inicio / Obras"), rótulos, mensajes del buscador y del mapa, textos del <head>
   (título y descripción para buscadores), datos de contacto, ni los enlaces.
   Los números, las direcciones de email y las URL que aparezcan dentro de un párrafo
   se dejan como están. Las etiquetas (<b>, <a href=...>) tampoco se modifican.

   USO (desde la carpeta del proyecto):
     node convertir-textos-fijos.js              -> SOLO MUESTRA qué haría
     node convertir-textos-fijos.js --aplicar    -> aplica
   Después:  node build.js   y en el navegador Ctrl+F5
   Antes de --aplicar, tené guardado el ZIP original: esto reescribe textos.
   ========================================================================= */
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const DOCS = path.join(RAIZ, 'docs');
const APLICAR = process.argv.includes('--aplicar');
const PAGINAS = ['index', 'nosotros', 'contacto', 'obras', 'novedades'];
const MIN_CARACTERES = 60;
const EXCLUIDOS = new Set(['nav', 'footer', 'form', 'button', 'head', 'noscript', 'select', 'label', 'textarea', 'header']);
const VACIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

if (!fs.existsSync(path.join(RAIZ, 'build.js')) || !fs.existsSync(DOCS)) {
  console.error('Ejecutá este archivo desde la carpeta del proyecto (la que tiene build.js y docs/).'); process.exit(1);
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
  let s = '';
  while (s.length < largo) s += BASE[contador++ % BASE.length];
  return s.slice(0, largo);
};
const LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g;
const conMayusculas = (orig, w) =>
  orig.length > 1 && orig === orig.toUpperCase() ? w.toUpperCase()
    : orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1)
      : w;
// Emails y direcciones web: se dejan tal cual.
const PROTEGIDO = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/[^\s<]+|www\.[^\s<]+)/;
const loremTexto = t => t.split(PROTEGIDO).map((p, i) =>
  i % 2 ? p : p.replace(LETRAS, m => conMayusculas(m, palabra(m.length)))).join('');
// Solo cambia el texto: etiquetas y entidades (&nbsp;) quedan como están.
const lorem = s => s.split(/(<[^>]*>|&[a-zA-Z#0-9]+;)/).map((p, i) => i % 2 ? p : loremTexto(p)).join('');
const textoPlano = s => s.replace(/<[^>]*>/g, '').replace(/&[a-zA-Z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();

/* ------------------------- Recorrer el HTML ------------------------- */
function procesar(html) {
  const re = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g;
  const pila = [];
  let salida = '', ultimo = 0, m;
  const cambios = [];
  while ((m = re.exec(html))) {
    if (!m[3]) continue;                                   // comentario, script o style
    const nombre = m[3].toLowerCase(), cierra = m[2] === '/';
    if (cierra) { const i = pila.lastIndexOf(nombre); if (i > -1) pila.length = i; continue; }
    if (VACIOS.has(nombre) || /\/\s*$/.test(m[4])) continue;
    if (nombre === 'p' && !pila.some(x => EXCLUIDOS.has(x))) {
      const clase = (/\bclass\s*=\s*"([^"]*)"/i.exec(m[4]) || [])[1];
      const fin = html.indexOf('</p>', re.lastIndex);
      if (fin > -1 && (clase === undefined || clase.trim() === '')) {
        const interior = html.slice(re.lastIndex, fin);
        if (textoPlano(interior).length >= MIN_CARACTERES) {
          const nuevo = lorem(interior);
          cambios.push({ antes: textoPlano(interior), despues: textoPlano(nuevo) });
          salida += html.slice(ultimo, re.lastIndex) + nuevo;
          ultimo = fin; re.lastIndex = fin;                // el </p> se procesa en la próxima vuelta
          pila.push('p');
          continue;
        }
      }
    }
    pila.push(nombre);
  }
  return { html: salida + html.slice(ultimo), cambios };
}

/* ------------------------- Ejecutar ------------------------- */
console.log(APLICAR ? '=== APLICANDO CAMBIOS ===' : '=== SIMULACIÓN (no se cambia nada; agregá --aplicar para aplicar) ===');
let totalP = 0, totalC = 0;
const escribir = [];
PAGINAS.forEach(p => {
  const f = path.join(DOCS, `${p}.html`);
  if (!fs.existsSync(f)) { console.log(`  (no está) ${p}.html`); return; }
  const r = procesar(fs.readFileSync(f, 'utf8'));
  const chars = r.cambios.reduce((a, c) => a + c.antes.length, 0);
  totalP += r.cambios.length; totalC += chars;
  console.log(`  ${p}.html: ${r.cambios.length} párrafo${r.cambios.length === 1 ? '' : 's'} (${chars} caracteres)`);
  if (r.cambios[0]) console.log(`      antes:   ${r.cambios[0].antes.slice(0, 85)}\n      después: ${r.cambios[0].despues.slice(0, 85)}`);
  if (r.cambios.length) escribir.push([f, r.html]);
});
console.log(`\nTotal: ${totalP} párrafos, ${totalC} caracteres.`);
if (!APLICAR) { console.log('No se modificó ningún archivo.'); process.exit(0); }
escribir.forEach(([f, s]) => fs.writeFileSync(f, s));
console.log('Listo. Siguiente paso:  node build.js   y en el navegador Ctrl+F5');
