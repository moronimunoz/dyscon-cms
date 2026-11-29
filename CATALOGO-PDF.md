# Catálogo PDF de obras: cómo reemplazarlo

El botón de descarga de `obras.html` entrega el archivo `docs/pdf/catalogo-obras.pdf`.
Es un archivo **fijo**: no se arma solo desde las obras del panel. Si no se reemplaza a mano, se va quedando viejo.

## Cómo está armado hoy

- Se enlaza desde `docs/obras.html` (botón "descarga"). Al bajarlo se llama `Catalogo-de-obras-DyScon.pdf`.
- Fue hecho en Canva: presentación horizontal de 24 páginas (tapa, datos de la empresa, filosofía, staff, separador y fichas de obras). Pesa alrededor de 1,7 MB. (Antes tenía 25: se sacó una hoja el 28/11/2026.)
- Las fichas están de a 6 por página (desde la página 6). No confirmado: en qué página termina ni si la hoja que se sacó era de fichas. Cada una trae: ubicación, tipología, comitente, período y, a veces, superficie.
- El archivo de Canva (el diseño editable) **no está en el repo**. Dónde está guardado: No confirmado.
- Citado en `PUBLICAR-EN-DOMINIO.md` (línea sobre el catálogo fijo).

## Cuándo conviene reemplazarlo

- Cuando se terminan o se agregan obras importantes.
- Cuando cambia el staff, el teléfono, el mail o el horario.
- Una vez por año como mínimo.

## Qué revisar en el contenido antes de exportar

1. Las obras que dicen "en ejecución": ¿siguen en ejecución?
2. El staff (página 4): son nombres de personas y el archivo es de descarga pública. Confirmar con el dueño que está de acuerdo.
3. El mail `dysconsa@dysconsa.com.ar`: figura en el PDF, pero que exista la casilla es No confirmado (ver `A-CONFIRMAR-POR-EL-DUENO.md`).
4. La cantidad de obras: que no contradiga la cifra "Obras ejecutadas" del sitio (`content/empresa/cifras.json`).
5. El título interno del PDF: Canva lo toma de un texto de la presentación y puede quedar raro (hoy figura "Febrero, 2019 - Abril, 2019."). Se ve en la pestaña del navegador al abrir el PDF. Es un detalle menor.

## Pasos para reemplazarlo

1. Exportar desde Canva como **PDF estándar** (no "PDF para imprimir").
2. Ponerle exactamente el nombre `catalogo-obras.pdf`.
3. Copiarlo a `docs/pdf/` pisando el anterior. Si se cambia el nombre, el botón deja de funcionar.
4. En la carpeta del proyecto correr `git status -s`. Tiene que aparecer solo:
   ```
    M docs/pdf/catalogo-obras.pdf
   ```
5. Subirlo:
   ```
   git add docs/pdf/catalogo-obras.pdf
   git commit -m "Catálogo PDF actualizado"
   git push
   ```
6. Esperar unos minutos y probar el botón desde el sitio. Si baja el archivo viejo, recargar con Ctrl+F5 (el navegador guarda copia).

Subir el PDF dispara la publicación del sitio solo, con una espera de 4 minutos antes de armar el sitio. Para publicar sin esperar: pestaña Actions > "Generar páginas" > Run workflow.

## Si el nuevo no gusta

Volver al anterior con `git revert <commit>` (si ya se subió) o `git restore docs/pdf/catalogo-obras.pdf` (si no).

## Pendiente a futuro (no urgente)

Generar el catálogo automáticamente desde `content/obras` evitaría que se desactualice, pero exige decidir diseño, qué obras entran y quién lo mantiene. Hasta que el dueño lo pida, se mantiene a mano con este procedimiento.
