import { ImageResponse } from "next/og";
import { ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import { esModoDemo } from "@/lib/modo";
import { COLOR_MARCA, NOMBRE_SITIO, SLOGAN_SITIO } from "@/lib/sitio";

export const alt = "Puente — coordinación de ayuda ante desastres en Colombia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagen para compartir (WhatsApp, X, etc.): se genera una vez al construir. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#ffffff",
          color: "#0a0a0a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill={COLOR_MARCA} />
            <path d="M14 40Q32 2 50 40" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            <path d="M8 43H56" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>{NOMBRE_SITIO}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            {SLOGAN_SITIO}
          </div>
          <div style={{ fontSize: 34, color: "#4b5563" }}>
            {esModoDemo() ? `${ROTULO_PROYECTO} · No atiende emergencias` : "Coordinación de auxilio ante desastres en Colombia"}
          </div>
        </div>
        <div style={{ height: 14, width: "100%", background: COLOR_MARCA, borderRadius: 7 }} />
      </div>
    ),
    size,
  );
}
