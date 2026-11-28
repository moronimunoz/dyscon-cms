# A confirmar por el dueño de DyScon

Cosas que NO se pueden ver desde el repositorio y que tiene que revisar una persona con acceso a cada cuenta.
Hasta que se confirmen, figuran como "No confirmado". Tildá cada una cuando la revises.

## Formulario de contacto (Formspree)

- [ ] **Antispam activado del lado de Formspree.** El sitio ya manda el token de Turnstile junto con cada mensaje
  (`docs/js/formulario.js`), y Formspree puede comprobarlo, pero solo si se lo activa: en el panel de Formspree, abrir el
  formulario > *CAPTCHA* > *Adjust settings* > elegir *Cloudflare Turnstile* y pegar la **clave secreta** (secret key) de
  Cloudflare. Esa clave va solo en Formspree, nunca en el repositorio. Estado: **No confirmado**.
- [ ] **A qué mail llegan los mensajes.** Ver en Formspree, en la configuración del formulario, a qué dirección se envían las
  notificaciones, y que sea una que la empresa lea. Estado: **No confirmado**.
- [ ] **De quién es la cuenta de Formspree.** Si es personal, pasarla a la empresa con `CUENTAS-DE-LA-EMPRESA.md`. Estado: **No confirmado**.
- [ ] **Prueba de envío** con cada motivo (consulta, proveedor, trabajo, otro), ya en el dominio final, y revisar también correo no deseado.

## Antispam (Cloudflare Turnstile)

- [ ] **Dominios permitidos.** En Cloudflare > Turnstile > el widget del sitio > *Hostnames*, agregar `dysconsa.com.ar` y
  `www.dysconsa.com.ar` (y la dirección de github.io solo mientras se prueba). Si falta, el widget no aparece y el formulario
  no deja enviar. Estado: **No confirmado**.
- [ ] **De quién es la cuenta de Cloudflare.** Estado: **No confirmado**.

## Estadísticas (Umami)

- [ ] **De quién es la cuenta de Umami** y que el sitio cargado ahí sea `dysconsa.com.ar`. Estado: **No confirmado**.
- [ ] **Que registre visitas** una vez conectado el dominio (ver la visita en tiempo real). Mientras el sitio siga en github.io no mide nada, a propósito.

## Mail de la empresa

- [ ] **Confirmar que existe `dysconsa@dysconsa.com.ar`** (o cuál es el mail oficial). Hoy el mail público del sitio está apagado:
  `correo` está vacío en `config/sitio.json` y el bloque está comentado en `docs/contacto.html`. Estado: **No confirmado**.
