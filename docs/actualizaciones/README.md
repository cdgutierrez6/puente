# Actualizaciones mensuales

Una nota por mes que cuenta, sin adornos, qué pasó con Puente y con el dinero. Existe para que quien
apoya (o piensa apoyar) pueda comprobar qué se hizo, qué falta y qué salió mal.

## Reglas

1. **Una nota por mes, incluso sin novedades.** Si no hubo avance, se escribe una línea que lo diga.
   El silencio se lee como abandono; una nota honesta de una línea no.
2. **Nombre del archivo:** `AAAA-MM.md` (por ejemplo `2027-01.md`). Se publica en los primeros días
   del mes siguiente, sobre lo ocurrido en el mes anterior. Es una costumbre, no una promesa de fecha.
3. **Solo hechos comprobables.** Cada cosa hecha lleva un enlace al cambio o al archivo en GitHub.
   Una cifra sin comprobante no se anota. Una cifra de costo lleva su fuente y la fecha en que se
   consultó.
4. **Lo que no existe se dice.** Toda nota incluye «Qué todavía no existe», para que nadie suponga
   organizaciones aliadas, revisión de expertos, revisión legal o uso con personas reales.
5. **Sin plazos ni recompensas.** No se anuncian fechas de entrega ni beneficios para patrocinadores.
6. **Las cuentas salen del libro.** Los ingresos y gastos se copian de [`data/fondos.csv`](../../data/fondos.csv);
   no se escriben de memoria. Todo gasto lleva comprobante.
7. **Esto no es una donación a damnificados.** Se repite en «Cómo ayudar».

## Cómo se publica

1. Copiar la plantilla de abajo a `docs/actualizaciones/AAAA-MM.md`.
2. Rellenarla con lo ocurrido; borrar lo que no aplique solo si la sección no tuvo contenido y
   dejar la línea «Nada que reportar» en lugar de quitar la sección.
3. Agregar los movimientos del mes a `data/fondos.csv` antes de escribir «Cuentas del mes».
4. Enlazarla desde el README del repo y, si hace falta, desde la página `/apoyar`.

## Plantilla

```markdown
# Actualización de <mes> <año>

> Una nota por mes, también cuando no hay novedades. Si no hubo avance, se escribe una línea que lo
> diga. No se anotan cifras sin comprobante ni plazos.

## Qué se hizo
- <cosa terminada, con enlace al cambio o al archivo en GitHub>
- Si no hubo nada: «Este mes no hubo avances visibles.»

## En qué se está trabajando
- <cosa en curso> (qué falta, sin fecha)

## Qué todavía no existe
- <cosa que alguien podría suponer que existe y no existe: organizaciones aliadas, revisión de
  expertos, revisión legal, uso con personas reales>

## Cuentas del mes
- Ingresos registrados en el libro de fondos: <monto en USD o «ninguno»> (<enlace a data/fondos.csv>)
- Gastos registrados: <monto en USD o «ninguno»>, cada uno con su comprobante
- Saldo según el libro: <monto en USD>
- Costo mensual estimado de infraestructura: <monto de la meta y fecha de la última consulta de fuentes>
- Lo que no pudimos verificar este mes: <lista, o «nada nuevo»>

## Lo que salió mal o no se logró
- <qué pasó, por qué y qué se hará distinto>. Si no hubo: «Nada que reportar.»

## Qué sigue
- <siguiente paso concreto, sin fecha de entrega>

## Cómo ayudar
- Apoyar en GitHub Sponsors: <enlace>
- Sin dinero: estrella al código, probar la demostración y contarnos qué no se entiende, traducir con
  revisión, presentarnos a una organización de ayuda.
- Esto no es una donación a damnificados.
```

## Notas de mantenimiento

- Si se prefiere otra cadencia (cada dos meses o por hito), se cambia aquí y en la página `/apoyar`
  a la vez; no se cambia en silencio.
- Los resultados de pruebas se cuentan corriendo `npx vitest run --project unit` el día de la nota,
  no copiando la cifra del mes anterior.
