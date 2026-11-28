# Pasar las cuentas externas a la empresa

El sitio usa tres servicios de terceros. Hoy están creados con una **cuenta personal** del programador. Mientras sea así,
los mensajes del formulario llegan a su mail y las estadísticas están en su cuenta. Antes de entregar el sitio al cliente,
lo correcto es que las tres cuentas queden a nombre de la empresa, con **su** mail.

No hay que tocar nada del diseño: en cada caso se crea la cuenta nueva y se **cambia un valor** en un archivo. Los tres
valores (dirección del formulario, clave pública de Turnstile e ID de Umami) son públicos por diseño: pueden estar en el
repositorio sin problema. **Nunca** pegues en el repositorio una *secret key* ni una contraseña.

> En esta guía no figura ningún mail ni teléfono real porque el repositorio es público. Usá el mail de la empresa que
> corresponda al crear cada cuenta.

## Orden recomendado

1. Crear las tres cuentas nuevas (no cambia nada del sitio todavía).
2. Cambiar los tres valores en un solo commit.
3. Esperar la corrida de "Generar páginas" (Actions, 2 a 4 minutos) y probar.
4. Recién ahí, dar de baja o dejar de usar las cuentas personales.

## 1. Formulario de contacto (Formspree)

- **Dónde está hoy:** `docs/contacto.html`, en la etiqueta del formulario: `data-endpoint="https://formspree.io/f/XXXXXXXX"`.
- **Qué hacer:**
  1. Crear una cuenta en Formspree con el mail de la empresa.
  2. Crear un formulario nuevo y copiar su dirección (`https://formspree.io/f/...`).
  3. En la configuración del formulario, dejar como destino de las notificaciones el mail de la empresa (el que va a leer
     las consultas).
  4. En `docs/contacto.html`, reemplazar el valor de `data-endpoint` por la dirección nueva.
- **Prueba:** una vez publicado, mandar un mensaje de prueba **con cada motivo** (consulta, proveedor, trabajo, otro) y
  confirmar que llega al mail de la empresa. Revisar también la carpeta de correo no deseado.

## 2. Antispam del formulario (Cloudflare Turnstile)

- **Dónde está hoy:** `docs/contacto.html`, en `data-sitekey="..."` del bloque `cf-turnstile`.
- **Qué hacer:**
  1. Crear una cuenta en Cloudflare con el mail de la empresa y entrar a la sección **Turnstile**.
  2. Crear un widget nuevo. En *hostnames* (dominios permitidos) cargar **`dysconsa.com.ar`** y **`www.dysconsa.com.ar`**.
     Mientras se hacen pruebas en la dirección de GitHub, agregar también esa (`<usuario>.github.io`) y sacarla al final.
  3. Copiar la **clave pública** (*site key*) y reemplazarla en `data-sitekey` de `docs/contacto.html`.
  4. La **clave secreta** (*secret key*) no va en el repositorio.
- **Importante, sin confirmar:** hoy el sitio solo exige que el widget termine de verificar en el navegador
  (`docs/js/formulario.js`). **No está confirmado** que Formspree compruebe ese token del lado del servidor; si no lo
  hace, el widget frena a las personas pero no a un programa que le escriba directo a Formspree. Se revisa en la fase de
  seguridad; mientras tanto, activar en Formspree sus propias protecciones contra spam.
- **Prueba:** el formulario no deja enviar si el widget no se muestra o falla. Probar en el dominio final.

## 3. Estadísticas (Umami)

- **Dónde está hoy:** `docs/js/analitica.js`, en `umami: { id: '...' }` ("Website ID").
- **Qué hacer:**
  1. Crear una cuenta en Umami con el mail de la empresa.
  2. Agregar un sitio nuevo con el dominio `dysconsa.com.ar` y copiar su **Website ID**.
  3. Reemplazar el `id` en `docs/js/analitica.js`.
- **Qué se pierde:** las estadísticas guardadas en la cuenta personal quedan allá; la cuenta nueva empieza de cero.
  Como la analítica solo mide en `dysconsa.com.ar` y `www.dysconsa.com.ar`, hoy (con el sitio en la dirección de GitHub)
  todavía no se está registrando nada.
- **Prueba:** entrar al sitio ya en el dominio final y ver la visita en tiempo real en el panel de Umami. Tocar un
  teléfono o el botón de WhatsApp (si ya está activo) y ver el evento.

## Otras cosas que dependen de una cuenta personal

- **El repositorio de GitHub** está en la cuenta personal del programador. Si más adelante se pasa a una cuenta de la
  empresa, hay que actualizar el registro DNS `www` (apunta a `<usuario>.github.io`) y volver a cargar el dominio en
  *Settings > Pages*. Los pasos están en `PUBLICAR-EN-DOMINIO.md`.
- **El panel de edición (Pages CMS)** inicia sesión con GitHub: para que el dueño edite, hace falta que tenga su propia
  cuenta de GitHub con permiso en el repositorio (no confirmado cómo está dado hoy ese acceso).

## Checklist final

- [ ] Formspree: cuenta de la empresa, destino de notificaciones correcto, `data-endpoint` cambiado y probado.
- [ ] Turnstile: cuenta de la empresa, dominios permitidos cargados, `data-sitekey` cambiado y probado.
- [ ] Umami: cuenta de la empresa, ID cambiado y visita de prueba registrada.
- [ ] Mensaje de prueba por cada motivo recibido en el mail de la empresa.
- [ ] Cuentas personales dadas de baja (solo después de verificar todo lo anterior).
