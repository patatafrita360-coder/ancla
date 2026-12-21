# Ancla — Recupera tu atención (100% gratis, sin suscripción)

**Ancla** está adaptada para cortar tus 3 focos reales de scroll sin pagar un euro ni depender de cuentas:
1. **X en Chrome (PC)** — extensión real con pausa de 10 s, pase corto de **3 minutos con auto-cierre** y botón **"Bloquear hasta mañana (07:00)"**.
2. **X en Safari (iPhone)** — bloqueo o límite diario real para `x.com` / `twitter.com` con Tiempo de uso de iOS (sin bloquear el resto de Safari).
3. **Instagram Reels (iPhone)** — pausa de 10 s con Ancla + truco de **blanco y negro automático** al abrir Instagram usando Atajos de Apple.

---

## 1. X en Chrome (PC) — Empieza aquí (1 minuto)

1. Abre Chrome y ve a `chrome://extensions`.
2. Activa arriba a la derecha **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y selecciona la carpeta `extension/` de este proyecto (`C:\Users\Jaime\.gemini\antigravity\scratch\ancla\extension`).
4. Fija el icono de **Ancla PC** en la barra del navegador.

Al entrar en `x.com`, `twitter.com` o `instagram.com/reels`:
- Te salta una respiración obligatoria de **10 segundos**.
- Puedes cerrar la pestaña, darle a **"Bloquear hasta mañana (07:00)"** o coger un pase de **3 minutos** (al acabar te vuelve a echar automáticamente).
- Desde el icono del popup puedes activar bloques estrictos de **15 / 30 / 60 min / 2 h** o bloquear hasta mañana.

---

## 2. X en Safari (iPhone) — Bloqueo real gratis

- **Opción A (límite diario, ej. 15 min/día):**
  `Ajustes → Tiempo de uso → Límites de uso de apps → Añadir límite → Sitios web → x.com` (y `twitter.com`).
- **Opción B (bloqueo total en Safari, modo nuclear gratis):**
  `Ajustes → Tiempo de uso → Restricciones de contenido y privacidad → App Store, contenido, web y juegos → Contenido web → Limitar sitios web para adultos → Nunca permitir → Añadir sitio web → x.com` (y `twitter.com`).

Así bloqueas **solo X** y Safari sigue funcionando normal para todo lo demás.

---

## 3. Instagram Reels (iPhone) — Doble truco gratis con Atajos

1. **Reels en blanco y negro automático (sin poner todo el móvil gris):**
   - Abre la app **Atajos** → **Automatización** → **+** → **App** → elige **Instagram**.
   - Marca **Se abre** y **Ejecutar inmediatamente** → añade la acción **Definir filtros de color → Activar**.
   - Crea otra automatización para **Instagram** → **Se cierra** → **Ejecutar inmediatamente** → **Definir filtros de color → Desactivar**.
2. **Pausa consciente de 10 s antes de abrir Instagram:**
   - Sube la carpeta `dist/` gratis a [https://app.netlify.com/drop](https://app.netlify.com/drop) para tener una URL HTTPS.
   - Ábrela en Safari → **Compartir → Añadir a pantalla de inicio**.
   - Copia en la pestaña **Configurar** el enlace `https://tu-web/?pausa=Instagram%20Reels`.
   - En **Atajos → Automatización → + → App → Instagram → Se abre → Ejecutar inmediatamente**, añade la acción **Abrir URL** con ese enlace.

---

## 4. Desarrollo y compilación local

```bash
npm install
npm run dev     # Probar en PC
npm run build   # Generar carpeta dist/ para subir a internet
```
