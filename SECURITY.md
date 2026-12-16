# Política de seguridad

Puente maneja datos de personas en situación de emergencia. Una vulnerabilidad aquí puede
exponer a alguien que ya está en riesgo, así que tomamos los reportes en serio y los tratamos
en privado.

## Cómo reportar una vulnerabilidad

**No abras un issue público ni publiques el detalle en redes.**

Usa el reporte privado de GitHub:
<https://github.com/cdgutierrez6/puente/security/advisories/new>
(pestaña **Security** del repositorio, botón **Report a vulnerability**).

Incluye, si puedes: qué encontraste, pasos para reproducirlo, qué datos o funciones quedan
expuestos y la versión o rama donde lo viste. **No incluyas datos personales reales**: usa
datos de ejemplo.

> Este canal es solo para reportes de seguridad del software. **No es una línea de
> emergencias** y no se monitorea como tal. Si tú o alguien está en peligro, llama primero al
> número local de emergencias (en Colombia, 123).

## Qué está dentro del alcance

- El código de este repositorio (`src/`, `prisma/`, `scripts/`, flujos de `.github/`).
- La configuración de despliegue que el repositorio publica (`vercel.json`, cabeceras, CSP).
- Cualquier camino que exponga datos personales, permita saltarse la autenticación o la
  autorización, o permita escribir datos sin permiso.

## Qué queda fuera

- Resultados de escáneres automáticos sin una explotación demostrable.
- Ataques de denegación de servicio por volumen y pruebas de ingeniería social o físicas.
- Vulnerabilidades en servicios de terceros (Vercel, Neon, GitHub, etc.): repórtalas a su
  proveedor.
- Instancias desplegadas por terceros: contacta a quien las opera.

## Qué puedes esperar de nosotros

Puente tiene **un solo mantenedor** (ver `GOVERNANCE.md`) y no tiene equipo de guardia. Estos
plazos son objetivos honestos, no garantías contractuales:

| Etapa | Objetivo |
|---|---|
| Acuse de recibo | hasta 5 días hábiles |
| Primera valoración (¿es válido? ¿qué severidad?) | hasta 14 días |
| Corrección de una falla grave (datos personales, autenticación) | lo antes posible; objetivo de 30 días |
| Divulgación coordinada | después de publicar la corrección, de común acuerdo contigo |

Si el plazo se va a incumplir, te lo diremos en el mismo reporte.

## Reglas de buena fe

- Prueba solo con tus propias cuentas y datos de ejemplo; no accedas a datos de otras personas
  más allá de lo mínimo para demostrar el problema.
- No degrades el servicio ni conserves datos que encuentres; avísanos y bórralos.
- Si actúas de buena fe y dentro de estas reglas, no emprenderemos acciones legales contra ti
  y, si quieres, te damos crédito público al divulgar.

Por ahora no hay programa de recompensas económicas.

## Versiones con soporte

Solo se corrige la rama principal (`master`) y la última versión publicada. El proyecto está
en fase de demo (`PUENTE_MODO=demo`): consulta `docs/DEUDA.md` para el estado real de la
seguridad antes de usarlo con datos reales.
