# Cómo contribuir a Puente

Gracias por querer ayudar. Antes de nada: lee el [código de conducta](CODE_OF_CONDUCT.md).
Para vulnerabilidades **no abras un issue**: sigue [SECURITY.md](SECURITY.md).

## Principios que no se negocian

1. **No hacer daño.** Ninguna pantalla promete rescate, tiempos ni "ayuda en camino". El
   número local de emergencia va primero. No hay patrocinio dentro de SOS, solicitud ni
   seguimiento.
2. **Cero datos inventados.** Cifras, testimonios y logos deben ser verificables o estar
   rotulados "ejemplo".
3. **Solo añadir.** No elimines rutas, contratos de API, componentes ni pruebas existentes sin
   abrir antes un issue y acordarlo.
4. **Código que cualquiera entienda.** Nombres que dicen la intención, funciones pequeñas,
   comentarios que explican el *porqué*. Lo frágil se protege con una prueba, no con una nota.
5. **Nunca datos personales reales** en código, pruebas, capturas ni issues.

## Primeros pasos

Requisitos: Node 24 y PostgreSQL (o el `docker-compose.yml` del repo).

```bash
git clone https://github.com/cdgutierrez6/puente.git
cd puente
npm ci
cp .env.example .env.local   # completa los valores; nunca subas este archivo
npm run db:push
npm run db:seed:demo         # datos de ejemplo
npm run dev
```

## Cómo correr las pruebas

```bash
npx vitest run                 # todas las unitarias e integración
npx vitest run src/__tests__   # solo una carpeta
npm run test:unit              # proyecto unit
npm run test:integration       # requiere base de datos
npm run lint
npm run typecheck
npm run e2e                    # Playwright
```

Usa `npx vitest run ...` (no `npm test`, que abre el modo *watch*). Un cambio no está listo si
`lint`, `typecheck` y las pruebas no pasan.

## Flujo de trabajo

1. Busca un issue con la etiqueta **good first issue** o abre uno para proponer tu cambio.
2. Haz un *fork* y crea una rama desde `develop`: `feat/lo-que-haces` o `fix/lo-que-arreglas`.
3. Haz cambios pequeños y enfocados; añade o ajusta pruebas.
4. Abre el PR hacia `develop` y completa la plantilla. Nunca se hace commit directo a `master`.
5. La integración continua debe quedar en verde. Responde a la revisión con calma: es parte
   del proceso.

Mensajes de commit: imperativo y corto, por ejemplo `fix: valida el telefono antes de guardar`.

## Buenas primeras contribuciones

Las tareas aptas para empezar se etiquetan **good first issue** y **help wanted**. Suelen ser:

- Mejoras de redacción en español claro (sin jerga) o traducciones.
- Pruebas que faltan para funciones puras.
- Accesibilidad: foco visible, nombres accesibles, contraste.
- Documentación: guías, ejemplos, correcciones.

Si no hay ninguna abierta cuando llegues, escribe un issue contándonos qué te gustaría hacer.

## Qué esperar

Hay un solo mantenedor (ver [GOVERNANCE.md](GOVERNANCE.md)); la primera respuesta puede tardar
unos días. Tu contribución se publica bajo la licencia [AGPL-3.0](LICENSE) del proyecto.
