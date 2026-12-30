"use client";

import { useEffect } from "react";
import "./instalacion"; // escucha `beforeinstallprompt` desde el primer momento: solo se dispara una vez

/**
 * Registra el service worker (pantalla sin conexión). Solo en producción: en desarrollo estorbaría.
 * `updateViaCache: "none"` y `update()` al volver a la app: la instalada puede pasar días abierta.
 */
export function RegistrarApp() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let registro: ServiceWorkerRegistration | undefined;
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((r) => (registro = r))
      .catch((e) => console.warn("Sin pantalla sin conexión: no se pudo registrar el service worker.", e));
    const revisar = () => {
      if (document.visibilityState === "visible") registro?.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", revisar);
    return () => document.removeEventListener("visibilitychange", revisar);
  }, []);
  return null;
}
