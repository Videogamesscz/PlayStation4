# GoldHEN Universal Host 🎮

Página única (self-contained), con tema Matrix (lluvia de código verde y marco neón), que según la versión de sistema (System Software) de tu PS4 te dice **qué exploit de entrada y qué exploit de Kernel te corresponde**, y te guía para activarlo. Con caché offline: una vez cargada en el navegador de la PS4 con internet, vuelve a funcionar sin conexión.

> Esta herramienta es un **orquestador**, no un exploit. No reimplementa ni incluye el código de ningún exploit de PS4. Cada exploit sigue perteneciendo a su autor original (créditos en `exploits/<id-del-rango>/CREDITOS.md` cuando se añada ese rango).

## 🧩 Cómo funciona

1. Abres esta página (ver "Cómo publicarla" más abajo) desde el navegador de tu PS4 o desde un PC.
2. Pulsas el **botón** del rango de versiones de tu sistema (las versiones que comparten el mismo exploit funcional aparecen unificadas en un solo botón, p. ej. "11.02–12.52", en vez de uno por subversión).
3. Si ese rango necesita saber tu subversión exacta para elegir el payload correcto, escribes tu versión en el campo de texto que aparece.
4. La página te dice:
   - Si **hay** jailbreak público para ese rango: qué exploit de entrada (Userland) y qué exploit de Kernel son, y cómo se lanza (desde el propio navegador, o desde un segundo dispositivo como PPPwn).
   - Si **no hay** jailbreak público conocido para esa versión, te lo dice claramente, sin inventarse nada.
5. **La entrega del payload es automática.** No hay que copiar nada a un USB: el propio `loader.js` del exploit, tras lograr ejecución de código, descarga el binario de GoldHEN correspondiente y lo ejecuta en memoria él solo.
6. Todo lo que se llegue a cargar (página, exploit, payload) queda cacheado para la próxima vez, gracias al Service Worker (`sw.js`).

## 🗂️ Estructura

```
GoldHEN Universal Host/
├── index.html        → página del selector (grid de botones + panel de resultado)
├── style.css           → tema Matrix (lluvia de código, neón, mascota zombi)
├── app.js               → lógica del selector, lanzador de exploit y Service Worker
├── sw.js                  → caché offline
├── versions.json          → tabla de rangos de firmware → exploit de entrada/Kernel → entrega (EDITAR AQUÍ para añadir/corregir versiones)
├── payloads/               → aquí van los .bin de GoldHEN, uno por SUBVERSIÓN EXACTA (ver payloads/README.md)
└── exploits/                → aquí van los loaders de cada exploit, uno por RANGO (ver exploits/README.md)
```

## ✍️ Cómo añadir una versión o un exploit nuevo

Todo está dirigido por datos: no hace falta tocar `app.js` para añadir rangos.

1. Añade o edita el rango correspondiente en `versions.json`. Cada rango tiene: `id`, `fwFrom`/`fwTo` (iguales si es una sola versión), `entryExploit` (Userland), `kernelExploit`, `method` (`"browser"` o `"network"`), `status` (`"jailbreakable"` o `"no-exploit"`), `delivery` (normalmente `"auto"`) y `recommendation`.
2. Si el exploit se lanza desde el navegador de la PS4 (`"method": "browser"`), crea `exploits/<id-del-rango>/loader.js` que defina:
   ```js
   window.goldhenExploitRun = function (payloadUrl, onSuccess, onError) {
     // 1. Ejecuta el exploit de entrada + el de Kernel.
     // 2. Con ejecución de código ya conseguida, haz fetch(payloadUrl)
     //    y carga ese binario de GoldHEN en memoria tú mismo.
     //    payloadUrl ya viene resuelto (ej. "payloads/11.50/goldhen.bin")
     //    según la subversión exacta que escribió el usuario.
     // 3. Llama a onSuccess() solo cuando GoldHEN ya esté activo,
     //    o a onError(mensaje) si algo falla en cualquiera de los pasos.
   };
   ```
   La entrega es responsabilidad del propio loader: la página **no** pide al usuario ningún paso manual (ni USB, ni copiar nada) para los rangos con `"delivery": "auto"`.
3. Si el exploit necesita otro dispositivo (`"method": "network"`, p. ej. PPPwn), añade `exploits/<id-del-rango>/README.md` con el comando/guía exactos. La entrega del payload, una vez dentro, sigue siendo automática por el mismo mecanismo.
4. Coloca el `.bin` de GoldHEN de cada subversión en `payloads/<subversión-exacta>/goldhen.bin`.

## 🌐 Cómo publicarla (para que la PS4 pueda abrirla)

Este repositorio, como el resto de VIDEOGAMES SCZ, está pensado para descarga. Para que la PS4 pueda **navegar** hasta esta herramienta necesitas servirla como página web, por ejemplo:

- Activando GitHub Pages en este repositorio, sirviendo la carpeta `GoldHEN Universal Host/`, o
- Copiando esta carpeta a tu propio dominio (p. ej. `videogamesscz.com/henps4`), igual que haces con tus otras herramientas web.

La PS4 necesita HTTP (no HTTPS) en muchos de sus navegadores integrados según la versión; comprueba esto igual que hiciste con `henps3`.

## ⚠️ Aviso legal

Esta herramienta es para facilitar el uso de tu propia consola. Úsala bajo tu responsabilidad y solo en consolas de tu propiedad. No fomenta ni facilita la piratería; el jailbreak es para homebrew y uso personal.
