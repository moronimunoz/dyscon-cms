# Publicar el sitio en dysconsa.com.ar

El sitio ya está preparado: todo lo que depende de la dirección (canonical, sitemap, robots, vista previa al compartir, datos
para Google) sale de **un solo campo**, `url` en `config/sitio.json`. Mientras no esté cargado, el sitio se ve en la dirección de
GitHub Pages y todo apunta ahí. El día de la publicación se hace esto, en este orden.

## 1. GitHub: cargar el dominio

1. Repositorio > **Settings > Pages**. En *Source* tiene que decir **GitHub Actions** (así se publica hoy).
2. (Recomendado) **Verificar el dominio** en Settings > Pages > *Add a domain*: GitHub pide crear un registro TXT en el DNS.
   Evita que otra persona publique algo en tu dominio.
3. En *Custom domain* escribir `dysconsa.com.ar` y **Save**.
4. No hace falta crear ningún archivo `CNAME`: cuando se publica con Actions, GitHub lo ignora.

## 2. DNS: apuntar el dominio

Se hace en el panel donde esté administrado el DNS de `dysconsa.com.ar` (quien tenga la delegación del dominio en NIC Argentina).
Los valores salen de la documentación oficial de GitHub; conviene volver a mirarla el día que se haga, por si cambian.

| Tipo | Nombre | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA (opcional) | @ | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 |
| CNAME | www | `moronimunoz.github.io` (el usuario u organización dueña del repositorio) |

- No usar registros comodín (`*`).
- Los cambios de DNS pueden tardar hasta 24 horas.
- Con los dos registros cargados (dominio y `www`), GitHub redirige solo de uno al otro.
- Cuando el sitio ya responda en el dominio, tildar **Enforce HTTPS** en Settings > Pages.

## 3. Cambiar la dirección en el sitio (el interruptor)

La dirección **no se edita desde el panel**: está oculta a propósito, porque si se cambia mal rompe el sitio. Se hace en la web
de GitHub:

1. Abrir el archivo `config/sitio.json` y tocar el lápiz (*Edit this file*).
2. Hoy el archivo **no tiene** la línea `url` (el panel borra los campos vacíos al guardar). Agregarla justo arriba de la línea
   `"empresa": {`, con la coma al final:

```json
  "url": "https://dysconsa.com.ar",
  "empresa": {
```

   Sin barra final y sin `www`. Si la línea ya existiera, solo se cambia lo que está entre comillas.
3. Tocar **Commit changes**.

Al guardar, se dispara solo "Generar páginas" (el archivo está dentro de `config/**`): espera 4 minutos y después rehace las
páginas de obras y novedades, el sitemap y el robots con la dirección nueva. En total, unos 5 a 6 minutos.

*No confirmado:* que el panel conserve la línea `url` en los guardados siguientes (la configuración del panel dice que sí). Después
del primer guardado desde el panel con el dominio ya cargado, revisar en `config/sitio.json` que la línea siga ahí.

La analítica ya está limitada a `dysconsa.com.ar` y `www.dysconsa.com.ar` (`CONFIG.dominios` en `docs/js/analitica.js`):
no hay que tocar nada para que empiece a medir ahí.

## 4. Servicios externos (verificar ANTES de anunciar el sitio)

Estos no se arreglan con código; dependen de cuentas de terceros. Cómo pasarlos a cuentas de la empresa: `CUENTAS-DE-LA-EMPRESA.md`.

- [ ] **Cloudflare Turnstile** (antispam del formulario, sitekey `0x4AAAAAAFeVDfWm08bzI2Q-`): en el panel de Cloudflare,
      agregar `dysconsa.com.ar` y `www.dysconsa.com.ar` a los dominios permitidos del widget. Si no está permitido, el
      formulario puede no dejar enviar en el dominio nuevo. *No confirmado cómo está configurado hoy.*
- [ ] **Formspree** (formulario `mbgdvkgq`): confirmar a qué mail llegan los mensajes (*no confirmado*; si está a nombre del
      programador, pasarlo a un mail de la empresa) y que no tenga restricción de dominio que bloquee el nuevo.
- [ ] **Umami**: el *Website ID* cargado en `docs/js/analitica.js` pertenece a la cuenta que lo creó. Confirmar que sea del cliente
      (o crear uno nuevo y reemplazar el ID) y que el dominio del sitio en Umami sea `dysconsa.com.ar`.
- [ ] **Mail de contacto**: hoy no se muestra ningún mail en la página Contacto (el bloque está comentado en `docs/contacto.html`). Si se quiere mostrar uno, descomentarlo y completar `empresa.correo` en `config/sitio.json`; usar una dirección que exista y que alguien lea.

## 5. Verificación después de publicar

- [ ] `https://dysconsa.com.ar` abre con candado, y `https://www.dysconsa.com.ar` redirige.
- [ ] Ver código fuente de inicio y de una obra: el `canonical` dice `dysconsa.com.ar`.
- [ ] `/sitemap.xml` y `/robots.txt` listan `dysconsa.com.ar`, sin `github.io`.
- [ ] Mandar un mensaje de prueba por el formulario (con cada motivo) y confirmar que llega.
- [ ] Compartir el link por WhatsApp y ver que aparece la foto y el título (si no cambia, WhatsApp lo guarda en caché: probar con otro link).
- [ ] Probar en un celular: menú, filtros, mapa, galería de una obra, favoritos.
- [ ] En Umami, entrar al sitio y ver la visita en tiempo real.
- [ ] Alta en **Google Search Console** con el dominio y envío del sitemap.
- [ ] La dirección vieja de `github.io` debería redirigir al dominio (GitHub lo hace con dominios propios); confirmar.

## 6. Volver atrás

Borrar la línea `"url"` de `config/sitio.json` (o dejarla vacía: `"url": ""`), quitar el dominio en Settings > Pages y esperar la corrida de "Generar páginas".

## Pendientes de contenido que conviene resolver antes de anunciar

- Hay 81 obras como borrador (con foto provisoria) y la cifra "obras ejecutadas" de Nosotros dice 120 mientras se ven 48.
- Los textos alternativos de las fotos principales están sin completar (campo "Descripción de la foto" en el panel).
- El catálogo PDF (`docs/pdf/catalogo-obras.pdf`) es un archivo fijo: no se actualiza con las obras nuevas. Cómo reemplazarlo: ver `CATALOGO-PDF.md`.
