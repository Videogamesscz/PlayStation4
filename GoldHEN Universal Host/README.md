# GoldHEN Universal Host 🎮

Página única (self-contained) que, según la versión de sistema (System Software) de tu PS4, te dice **qué exploit y qué payload de GoldHEN te corresponde**, y te guía para activarlo. Con caché offline: una vez cargada en el navegador de la PS4 con internet, vuelve a funcionar sin conexión.

> Esta herramienta es un **orquestador**, no un exploit. No reimplementa ni incluye el código de ningún exploit de PS4. Cada exploit sigue perteneciendo a su autor original (créditos en `exploits/<versión>/CREDITOS.md` cuando se añada esa versión).

## 🧩 Cómo funciona

1. Abres esta página (ver "Cómo publicarla" más abajo) desde el navegador de tu PS4 o desde un PC.
2. Eliges tu versión de sistema en el desplegable.
3. La página te dice:
   - Si **hay** jailbreak público para esa versión, qué exploit es y cómo se lanza (desde el propio navegador, o desde un segundo dispositivo como PPPwn).
   - Cómo entregar después el payload de GoldHEN (USB, PPPwn, etc.).
   - Si **no hay** jailbreak público conocido para esa versión, te lo dice claramente, sin inventarse nada.
4. Todo lo que se llegue a cargar (página, exploit, payload) queda cacheado para la próxima vez, gracias al Service Worker (`sw.js`).

## 🗂️ Estructura

```
GoldHEN Universal Host/
├── index.html        → página del selector
├── style.css
├── app.js             → lógica del selector y del Service Worker
├── sw.js               → caché offline
├── versions.json       → tabla de versiones → exploit → forma de entrega (EDITAR AQUÍ para añadir/corregir versiones)
├── payloads/            → aquí van los .bin de GoldHEN, uno por versión (ver payloads/README.md)
└── exploits/             → aquí van los loaders de cada exploit, uno por versión (ver exploits/README.md)
```

## ✍️ Cómo añadir una versión o un exploit nuevo

Todo está dirigido por datos: no hace falta tocar `app.js`.

1. Añade o edita la entrada correspondiente en `versions.json`.
2. Si el exploit se lanza desde el navegador de la PS4 (`"method": "browser"`), crea `exploits/<versión>/loader.js` que defina:
   ```js
   window.goldhenExploitRun = function (onSuccess, onError) {
     // tu código del exploit aquí
   };
   ```
3. Si el exploit necesita otro dispositivo (`"method": "network"`, p. ej. PPPwn), añade `exploits/<versión>/README.md` con el comando/guía exactos.
4. Coloca el `.bin` de GoldHEN para esa versión en `payloads/<versión>/goldhen.bin`.

## 🌐 Cómo publicarla (para que la PS4 pueda abrirla)

Este repositorio, como el resto de VIDEOGAMES SCZ, está pensado para descarga. Para que la PS4 pueda **navegar** hasta esta herramienta necesitas servirla como página web, por ejemplo:

- Activando GitHub Pages en este repositorio, sirviendo la carpeta `GoldHEN Universal Host/`, o
- Copiando esta carpeta a tu propio dominio (p. ej. `videogamesscz.com/goldhen`), igual que haces con tus otras herramientas web.

La PS4 necesita HTTP (no HTTPS) en muchos de sus navegadores integrados según la versión; comprueba esto igual que hiciste con `henps3`.

## ⚠️ Aviso legal

Esta herramienta es para facilitar el uso de tu propia consola. Úsala bajo tu responsabilidad y solo en consolas de tu propiedad. No fomenta ni facilita la piratería; el jailbreak es para homebrew y uso personal.
