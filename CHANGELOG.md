# Registro de cambios

Todos los cambios relevantes de Puente se documentan aquí. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[versionado semántico](https://semver.org/lang/es/). Los arreglos de seguridad se marcan con
**Seguridad**.

## [Sin publicar]

### Añadido
- Botón «Instalar Puente en este celular» (en iPhone, los pasos) y página `/en-tu-celular`.
- Pantalla de emergencia cuando una página no carga por falta de internet: número del país elegido,
  ubicación y mensaje preparado. No guarda páginas ni datos; la app sigue necesitando internet.
- Atajo «Estoy atrapado/a» en el icono instalado.
- Modo voz opcional, apagado por defecto (`Permissions-Policy: microphone=(self)`). No marca ni envía.
- Sin país guardado, la pantalla sin conexión ofrece primero el número de Colombia, rotulado, y luego
  el 112 y el 911. En países sin número confirmado, el respaldo no se rotula con el nombre del país.

### Cambiado
- El sitio sin datos reales se presenta como «Proyecto completo, sin datos reales» y avisa que todavía no
  atiende emergencias y que nadie va a responder.
- Con `PUENTE_SOLICITUDES_FICTICIAS=1` (apagado por defecto) y el reinicio diario configurado, se puede
  enviar una solicitud ficticia, abrir su seguimiento y verla en el panel de ejemplo (ADR-0010).
- **Seguridad**: el seguimiento de un caso ficticio dice siempre que nadie va a ir ni a responder; a un caso
  creado por un visitante, la organización de ejemplo solo puede enviarle frases fijas; tope diario de
  solicitudes ficticias; el detector de datos personales reconoce números separados con hasta tres signos.
- La portada dice para qué servirá el proyecto y qué le falta.
- Sin datos reales, la pantalla sin conexión, el bloque de instalar y la descripción al instalar avisan que
  todavía no atiende emergencias; los guiones de video ya no usan «demo».
- El aviso de simulacro sale en el primer pintado (antes llegaba después y empujaba «Pedir ayuda» 44 px).
- Portada de la demo: «Apoyar» pasa a ser el botón principal y «Probar la demo» el secundario; menos
  texto a la vista (detalles plegados) y tres ilustraciones creadas con IA, rotuladas como tales.
- Después: «Pedir ayuda» es la única acción principal de la portada, «Apoyar» pasa a contorno (mismo
  destino) y se añade un enlace a `/apoyar`; las franjas de aviso ocupan menos.

### Corregido
- En el tema oscuro (y en el automático) ya no queda texto claro sobre tarjetas blancas ni texto oscuro sobre el
  fondo negro: las superficies heredadas toman su color del tema. Con «más contraste» del sistema manda el claro.
- En el tema oscuro, la opción resaltada de la lista de municipios y la barra de avance del recorrido de la demo
  se distinguen de su fondo (3:1, WCAG 1.4.11), y los grises de texto heredados cumplen 4,5:1 en todas las
  superficies. En el tema claro no cambia nada de esto (solo la insignia «Informativo» del panel y el trazo de la
  portada pasan a un gris casi negro, sin diferencia apreciable).
- En el panel de organizaciones, el botón «Verificar alta» sube su contraste de 3,6:1 a más de 4,5:1 (en
  todos los temas).
- En el mapa, los enlaces de la atribución (MapLibre y OpenStreetMap) miden al menos 24 px de alto.
- «Volver a tu caso» (`/seguimiento`) está en el menú y en el pie; abrir un caso desde allí conserva el país, y con
  otro país el mapa dice que sus zonas son de Colombia.
- En `/sos/atrapado` la ubicación y el «dónde estás» se comparten entre el mensaje y la letra grande, sin guardarlos.
- La lista de municipios ya no tapa «Siguiente» y los enlaces del formulario escrito quedan alineados.
- En el celular en horizontal (o con poco alto) los avisos se compactan, el aviso de demo deja de ir pegado
  arriba (en escritorio sigue fijo) y la barra inferior sigue fija pero más baja, con «Borrar este caso» a un
  lado: ya no tapan los títulos ni el botón de llamar, y el menú ya no se sale.
- Las confirmaciones de `/solicitar?modo=escribir` conservan sus enlaces, el detalle del mapa cabe también a lo
  alto, y en la letra grande sin ubicación se puede reintentar desde el mensaje.
- Enlaces sueltos, «Enviar» del seguimiento y zoom del mapa miden 44 px; el detalle de una zona ya no se
  recorta a 320 px y la alerta roja con dos números pone el texto en su propia fila.
- En el celular en horizontal, el aviso fijo de demostración ya no tapa el inicio del menú abierto
  (el enlace para cambiar de país quedaba inalcanzable).
- Si el aviso de simulacro termina de cargar tarde, el menú abierto se vuelve a ajustar a la pantalla y el
  campo enfocado vuelve a quedar por encima de la barra inferior.
- En el celular, el menú abierto ya no deja ver ni tocar la página por debajo, llega hasta la barra
  inferior, sigue así al desplazar o girar la pantalla y se cierra al salir con el teclado.
- La barra inferior (Ayuda · Mapa · Llamar) también está en `/sos`, `/sos/atrapado` y `/buscar-persona`.
- El seguimiento dice «Cargando el estado de tu caso…» mientras carga, y «Ir al inicio» de la página
  404 ya no se parte en dos líneas.
- **Seguridad**: la guía de sismo de `/recursos` dice que no tiene la firma de un experto (con el número
  local) y `/recursos/sismo` dice lo mismo junto al enlace que lleva a ella. También con `PUENTE_UI=v1`.
- Fuera de Colombia: `/buscar-persona` avisa que su lista es de Colombia, `/sos/atrapado` nombra el país
  elegido, `/para-empresas` pone primero el número local y el asistente conserva el país al abrir el
  caso de ejemplo.
- `/seguimiento` sin código ya no responde 404: permite pegar el enlace o código y, en demo, abrir el
  caso de ejemplo, que también se ofrece al terminar `/solicitar` en la demostración.
- En el celular, un campo o botón enfocado con el teclado ya no queda bajo la barra inferior.
- `/buscar-persona` ofrece el número del país elegido (123 en Colombia) y no 112/911 «sin confirmar».
- `/recursos/sismo` enlaza la página del SGC sobre sismos y no la noticia de tsunamis.
- Los enlaces internos llevan `?pais=` en su dirección (también al abrirlos en otra pestaña) y
  `/solicitar` nombra el país en el aviso rojo cuando no es Colombia.
- En escritorio, el menú se abre junto al botón «Menú» y no en el borde de la ventana.
- El paso 4 de `/demo` lleva al panel de ejemplo y no al inicio de sesión.
- En `/apoyar`, cada monto abre su nivel mensual en GitHub Sponsors.
- El menú ya no se sale de la pantalla del celular; enlaces del pie de 44 px; comandos de la portada
  y enlaces de costos sin desborde ni palabras partidas; el detalle del mapa evita tapar zonas vecinas.
- El pie muestra la versión desplegada (solo donde Vercel informa el commit).
- Con un país extranjero elegido, ninguna pantalla pública manda llamar al 123 como si fuera local:
  las llamadas siguen el país elegido y el texto escrito para Colombia se rotula como tal.
- El país elegido acompaña la navegación interna (en la URL, sin guardar nada en el teléfono).
- Al escribir la solicitud se ofrecen los municipios de todo el país; «Otra cosa» admite detalle y el
  contador de la demo cuenta 4 pasos.

### Añadido
- Números de emergencias de Costa Rica, Ecuador, España y México, con su fuente y sin confirmar aún
  por una persona (se muestran con aviso y respaldo).

### Cambiado
- **Licencia:** de MIT a AGPL-3.0-only. Quien ofrezca una versión modificada como servicio por
  red debe publicar el código de sus cambios. Las versiones hasta el commit `bee5c34`
  (17 de diciembre de 2026) se publicaron bajo MIT y esa licencia sigue valiendo para ellas.

### Añadido
- Archivos de comunidad y gobernanza: `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`,
  `GOVERNANCE.md`, `CHANGELOG.md`, plantillas de issues y de pull request, y una prueba que
  falla si falta alguno.

## [0.1.0]

Primera versión de demo (`PUENTE_MODO=demo`), licencia MIT. No hay un despliegue real ni
atención de SOS: consulta `docs/DEUDA.md` para el estado verificado.

[Sin publicar]: https://github.com/cdgutierrez6/puente/compare/v0.1.0...HEAD
