# ADR-0009 — App instalable: pantalla sin conexión sin caché y modo voz opcional

Estado: **Propuesto** · Fecha: 2026-12-28 · Origen: pedido del dueño e informe 05 (`docs/investigacion-2026-12/`)

## Contexto
La app ya era instalable pero sin red mostraba el error del navegador. Las páginas llevan nonce por
petición y muestran datos de casos: cachearlas es arriesgado y un número de emergencia viejo es daño.

## Opciones
- **A. Serwist con precache del shell.** Offline más amplio; añade dependencia, guarda HTML con nonce y
  exige disciplina de versiones.
- **B. Service worker propio sin Cache Storage**, con una pantalla de emergencia incrustada en el script.
- **C. Sin service worker.**

## Decisión
**B.** `/sw.js` se genera (`src/app/sw.js/route.ts`) desde el registro de emergencias. Solo actúa si una
navegación falla por red. No guarda páginas ni datos. La versión es la huella del contenido.

- El país solo se guarda cuando la persona lo elige. Sin él, la pantalla no asume ninguno en silencio:
  ofrece primero «Si estás en Colombia: llamar al …» (el número local va primero) y después los de
  respaldo. **Pendiente de que el dueño lo confirme.** Un país sin número confirmado nunca se nombra junto a un número.
- Modo voz apagado por defecto; escucha una frase; no marca ni envía. `Permissions-Policy: microphone=(self)`.

## Consecuencias
- (+) No puede quedarse sirviendo una versión vieja de la app ni filtrar datos guardados.
- (−) Sin internet NO funciona la app: solo la pantalla de emergencia.
- (−) Con red muy lenta (sin fallo) no salta: se ve la carga del navegador.
- (−) Para retirar el service worker hay que publicar en `/sw.js` uno que se dé de baja; borrar la ruta no basta.
- (−) Sin probar en teléfonos reales: instalación, atajo, pantalla sin conexión y voz.

## Cómo retirar el service worker
Publicar en `/sw.js`, en lugar del actual, uno que se dé de baja (y dejarlo publicado semanas):

```js
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.registration.unregister()));
```

## Disparador de revisión
Que se necesite enviar solicitudes sin conexión (cola) o usar guías sin red: ahí se reevalúa A.
