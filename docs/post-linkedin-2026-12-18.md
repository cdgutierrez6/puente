# Post de LinkedIn para publicar el 18 de diciembre de 2026

Tres variantes del mismo mensaje (la C es la más completa). Elige una, no publiques varias. Los enlaces van en el **primer
comentario**, no en el cuerpo del post (LinkedIn castiga los enlaces externos en el texto).

Hito que se pide apoyar: **«Entorno de piloto: plan de hosting sin riesgo de pausa y datos
protegidos»** (ver [`2026-12.md`](actualizaciones/2026-12.md) y la sección «Qué logra tu apoyo» de
`/apoyar`).

---

## Variante A: corta

Construí Puente: software abierto para coordinar la ayuda cuando ocurre un desastre en Colombia.

Lo que hay hoy: una demostración técnica con mapa, un formulario de solicitud, un panel para
organizaciones y más de 3.000 pruebas automáticas. Funciona con datos de ejemplo.

Lo que NO hay: ninguna organización lo usa, ningún experto ha revisado los textos de orientación y
ningún abogado ha revisado la privacidad. Es el paso previo a un piloto, no un producto listo para
emergencias.

El siguiente paso concreto es pasar la demo a un plan de hosting que no se pause y dejar el entorno
con los datos protegidos. Si le sirve a su organización, o quiere ayudar a que llegue a un piloto,
puede apoyar el proyecto en GitHub Sponsors o simplemente probar el código y decirme qué no se
entiende.

El código es abierto (AGPL-3.0). Los ingresos y gastos, si los hay, se publican en un libro público.

Enlaces en el primer comentario.

---

## Variante B: personal

Hace unos meses empecé a construir algo que me incomodaba no tener: una forma ordenada de que la
ayuda llegue a quien la necesita después de un sismo o una inundación. En un desastre la ayuda existe,
pero se duplica o se pierde en chats y hojas de cálculo.

Se llama Puente, lo hago desde Colombia y es de código abierto (AGPL-3.0).

Quiero ser claro con lo que es hoy, porque en este tema prefiero decepcionar a tiempo que prometer de
más: es una demostración técnica. Tiene mapa, solicitud de ayuda, un panel para organizaciones, una
pantalla de emergencia y más de 3.000 pruebas automáticas. Todo con datos de ejemplo. No la usa
ninguna organización, los textos de orientación para una persona atrapada son provisionales y todavía
no los ha revisado ningún médico ni rescatista, y no ha pasado por una revisión legal. No reemplaza
al 123.

Lo que sigue es llegar a un piloto con una organización real, y antes de eso hay trabajo que el
dinero solo ayuda a sostener. Lo más inmediato: pasar la demo a un plan de hosting que no se pause y
dejar el entorno con los datos protegidos. Para ese paso abrí un perfil en GitHub Sponsors.

Si trabaja en una organización de ayuda, si es médico, rescatista, abogado o desarrollador y quiere
revisar algo, o si simplemente quiere apoyar, me alegra que me escriba. Todo lo que entra y sale se
anota en un libro público.

Los enlaces van en el primer comentario.

---

## Variante C: completa («todo lo que hay, lo que falta y cómo ayudar»)

Construí Puente: software abierto para coordinar la ayuda cuando ocurre un desastre. Lo hago solo,
desde Colombia.

Quiero contarle todo, incluido lo que falta.

Lo que hay hoy (una demostración técnica, con datos de ejemplo):
• Un mapa de necesidades por zona. Nunca muestra personas: solo zonas con al menos 5 solicitudes.
• Una pantalla de emergencia que primero le muestra el número de emergencias local.
• Un modo para quien está atrapado, con textos provisionales.
• Un panel para organizaciones, donde la conversación con la persona no expone su teléfono.
• Más de 3.000 pruebas automáticas y licencia AGPL-3.0.

Lo que NO hay: ninguna organización lo usa, ningún médico ni rescatista ha revisado los textos de
orientación, ningún abogado ha revisado la privacidad, solo Colombia tiene región y municipio, y los
números de emergencia de otros países aún se están verificando. No reemplaza al 123. Es el paso previo
a un piloto.

Para llegar a un piloto necesito ayuda, y hay una forma para cada quien:
• 10 segundos: una estrella al código y compartir este post.
• 10 minutos: probar la demo y contarme qué no se entiende.
• Con su oficio: médico, rescatista, abogado o desarrollador, revisando un texto o un pedazo de código.
• Si coordina ayuda en una organización: probarlo o proponer un piloto.
• Con dinero: desde 3 USD al mes en GitHub Sponsors. Se usaría para mantener la demo en línea y para
  revisiones de seguridad y legales. Es apoyo al software, no una donación a damnificados.

Todo lo que entre o salga queda anotado en un libro público.

Los enlaces van en el primer comentario.

---

## Primer comentario (igual para todas las variantes)

```
Código y estado real: https://github.com/cdgutierrez6/puente
Demo (datos de ejemplo): https://puente-ayuda.vercel.app
Qué logra el apoyo, con costos y fuentes: https://puente-ayuda.vercel.app/apoyar
Apoyar en GitHub Sponsors: https://github.com/sponsors/cdgutierrez6
Actualización de diciembre: https://github.com/cdgutierrez6/puente/blob/HEAD/docs/actualizaciones/2026-12.md
Cómo contribuir: https://github.com/cdgutierrez6/puente/blob/HEAD/CONTRIBUTING.md
Tareas para empezar (hay 6 abiertas): https://github.com/cdgutierrez6/puente/issues
Contar un problema o proponer una mejora: https://github.com/cdgutierrez6/puente/issues/new/choose
Esto no es una donación a damnificados.
```

---

## Qué debe revisar Cristian antes de publicar

1. **La demo en vivo.** Abrir <https://puente-ayuda.vercel.app> y confirmar que carga y que es la
   versión 2. Por regla propia no se dice «en línea» sin comprobarlo. Si está caída, se quita la línea
   del comentario.
2. **La página `/apoyar`.** El primer comentario la enlaza como «con costos y fuentes»: eso solo es
   cierto si la sección «Qué logra tu apoyo» ya está desplegada. Si no, borrar esa línea.
3. **Publicación de la demo y de `/apoyar`.** No difundir el post hasta fusionar a `develop` y
   `master` y desplegar, para que los enlaces de evidencia de `/apoyar` no den 404.
3b. **Cifras de costo de `/apoyar`.** Están rotuladas «Estimado» porque nadie abrió las páginas de los
   proveedores. Antes de promover el apoyo, abrir cada fuente y confirmar (ver el comentario de
   `src/content/apoyo-hitos.ts`).
3c. **El perfil de Sponsors.** Confirmar que el enlace abre, que está publicado y que los montos son
   3, 10 y 25 USD.
4. **La cifra «más de 3.000 pruebas».** Salió de correr `npx vitest run --project unit` el 17-dic:
   3.142 pasaron y 1 quedó omitida. Si hay cambios antes de publicar, volver a correrlo.
5. **Cadencia de notas.** Se quitó de la variante B la frase «cada mes publico una nota». Si quiere
   comprometerse con una cadencia, es decisión suya; no se agrega por defecto.
6. **«Prefiero decepcionar a tiempo que prometer de más».** Es un tono personal: ajustarlo a su voz o
   quitarlo.
7. **Lo que NO está en el post y no debe agregarse sin decidirlo:** recompensas o menciones para
   patrocinadores, factura o deducción de impuestos, fechas de entrega, nombres de organizaciones
   o logos, testimonios, la cifra de la meta mensual (aún sin aprobar para publicar) y la palabra
   «lista» aplicada a emergencias.
8. **Plan de hosting.** El plan actual puede ser de uso no comercial y no se verificó si recibir
   patrocinios cuenta como comercial. Considerar pasar a un plan de pago o preguntar a soporte
   *antes* de empujar tráfico al enlace de Sponsors.
9. **Responder bien a los comentarios.** Quien pida soporte privado, prioridad, facturas o plazos:
   la respuesta es que el apoyo no compra eso. Tenerla lista antes de publicar.
10. **Sin imágenes de víctimas ni de desastres** en el post. Si quiere imagen, una captura del mapa
    de la demo con la etiqueta «datos de ejemplo» visible.
