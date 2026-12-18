# Ancla — Recupera tu atención (100% gratis, sin suscripción)

**Web / App iPhone (GitHub Pages):** [https://patatafrita360-coder.github.io/ancla/](https://patatafrita360-coder.github.io/ancla/)

**Ancla** es un compañero anti-doomscrolling pensado para usar en **PC y iPhone** sin pagar un euro ni depender de cuentas o servidores externos.

Combina:
1. **App Web / PWA (`dist/`)**: Pausas conscientes de respiración antes de abrir redes sociales, temporizador de enfoque con Modo Estricto ("Ancla Firme") y sonidos ambientales offline, registro diario de tiempo de pantalla, rachas, niveles, misiones e insignias.
2. **Extensión real para PC (`extension/`)**: Bloquea o frena en Chrome, Edge o Brave webs como TikTok, Instagram, X, Reddit, Twitch o YouTube Shorts con respiración de 10s, pases de 5 minutos con auto-cierre y bloqueo estricto.

---

## 1. Probar en tu PC ahora mismo

```bash
npm install
npm run dev
```

Para generar la carpeta lista para subir a internet (`dist/`):

```bash
npm run build
```

---

## 2. Publicarla GRATIS en GitHub Pages (ya activa)

La app web ya está publicada en HTTPS en:

- [https://patatafrita360-coder.github.io/ancla/](https://patatafrita360-coder.github.io/ancla/)

Si haces cambios y quieres regenerar `dist/` en local, ejecuta `npm run build` y actualiza la rama `gh-pages` con el contenido de `dist/` (con `base: './'` para que funcione bajo `/ancla/`). También puedes desplegar `dist/` en Netlify Drop, Vercel o Cloudflare Pages.

---

## 3. Instalar en iPhone + freno automático al abrir apps (gratis)

1. Abre esa URL HTTPS en **Safari** en tu iPhone.
2. Toca **Compartir** (cuadrado con flecha) → **Añadir a pantalla de inicio**.
3. Abre **Ancla**, ve a la pestaña **Configurar** y copia los enlaces de tus apps (ej. `https://tu-web/?pausa=TikTok`).
4. En tu iPhone abre la app gratuita de Apple **Atajos (Shortcuts)**:
   - Ve a **Automatización** → **+** → **App**.
   - Elige **TikTok** (o Instagram), marca **Se abre** y **Ejecutar inmediatamente**.
   - Elige **Nueva automatización en blanco** → **Añadir acción** → **Abrir URL** → pega el enlace `.../?pausa=TikTok`.
5. Cada vez que abras esa app por inercia, saltará la pantalla de respiración de Ancla para cortar el piloto automático.

---

## 4. Instalar el bloqueador real en tu PC (Chrome / Edge / Brave)

1. Abre `chrome://extensions` (o `edge://extensions`).
2. Activa arriba a la derecha **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y selecciona la carpeta `extension/` dentro de este proyecto.
4. Haz clic en el icono de **Ancla PC** en la barra del navegador para activar bloques estrictos (15/25/45/60 min) o personalizar las webs vigiladas.
