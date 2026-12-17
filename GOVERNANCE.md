# Gobernanza

## Estado actual: un solo mantenedor

Puente lo mantiene una sola persona: **Cristian Daniel Gutiérrez S.**
([@cdgutierrez6](https://github.com/cdgutierrez6)). Lo declaramos abiertamente: un proyecto
que apoya a personas en emergencias debe ser claro sobre quién responde por él y qué pasa si
esa persona deja de poder hacerlo.

## Cómo se toman las decisiones

- Las decisiones de alcance las toma la persona mantenedora, después de escuchar a quienes
  contribuyen en issues y PR.
- Las decisiones de arquitectura relevantes se registran como ADR en `docs/adr/`, con
  contexto, opciones, decisión y consecuencias.
- Los principios de [CONTRIBUTING.md](CONTRIBUTING.md) (no hacer daño, cero datos inventados,
  solo añadir) tienen prioridad sobre cualquier función nueva.
- Cualquier cambio que quite o reduzca algo existente se discute primero en un issue.

## Roles

| Rol | Qué puede hacer | Cómo se llega |
|---|---|---|
| Persona usuaria | usar, reportar, sugerir | cualquiera |
| Contribuyente | proponer cambios por PR | cualquiera, siguiendo `CONTRIBUTING.md` |
| Revisor/a | revisar PR y triar issues | invitación, tras contribuciones sostenidas y de calidad |
| Mantenedor/a | fusionar, publicar versiones, gestionar seguridad | invitación de la persona mantenedora actual |

Hoy no hay personas revisoras ni co-mantenedoras. Esta tabla describe el camino, no un hecho.

## Ruta de sucesión

El objetivo es que Puente no dependa de una sola persona:

1. **Invitar a una segunda persona mantenedora** cuando alguien lleve contribuciones
   sostenidas y de confianza (referencia: varios PR relevantes fusionados y revisión de
   código ajeno).
2. **Documentar el acceso de continuidad**: qué cuentas y servicios hacen falta para operar
   el proyecto (repositorio, despliegue, base de datos, dominio), custodiados de forma segura
   y no dentro del repositorio.
3. **Si la persona mantenedora no responde durante 90 días** sin aviso, cualquier persona
   contribuyente puede abrir un issue "Continuidad". Con el aval de al menos dos personas
   contribuyentes con PR fusionados, se puede crear un *fork* comunitario o pedir a GitHub la
   transferencia del repositorio.
4. **Si el proyecto se abandona**, se publica un aviso en el README y se archiva el
   repositorio en modo solo lectura. La licencia AGPL-3.0 permite a cualquiera continuarlo (publicando sus cambios si lo ofrece como servicio).
5. **Si se instala en producción para atender personas reales**, la operación de esa
   instancia se transfiere o se apaga de forma ordenada, y los datos personales se purgan
   según `docs/DEPLOY.md`; la continuidad del código no obliga a conservar datos.

Esta ruta es una intención declarada, no un contrato; se revisará cuando haya más de una
persona mantenedora.

## Cambios a este documento

Se proponen por PR y los acepta la persona mantenedora.
