import type { ReactNode } from "react";
import Link from "@/components/shell-v2/EnlaceConPais";
import {
  AVISO_NO_ES_DONAR_A_DAMNIFICADOS,
  DESTINOS_PREVISTOS,
  FORMAS_SIN_DINERO,
  LO_QUE_TU_DINERO_NO_HACE,
  MONTOS_SPONSORS_USD,
  URL_LIBRO_EN_GITHUB,
  URL_REPOSITORIO,
  URL_SPONSORS,
  formatearUsd,
  ingresosDelMes,
  resumirLibro,
  ultimaFechaDelLibro,
  urlNivelSponsors,
  type Movimiento,
} from "@/content/apoyo";
import {
  COSTO_ESTIMADO_MENSUAL_CENTAVOS,
  HITOS,
  LINEAS_DE_COSTO,
  TEXTOS_RENDICION,
  pieDeCuentas,
} from "@/content/apoyo-hitos";
import { URL_ISSUES } from "@/content/enlaces-proyecto";
import { ALIARSE } from "@/content/participar";
import { URL_CONTRIBUIR } from "./contribuir";
import { HitosApoyo } from "./HitosApoyo";
import { TablaCostos } from "./TablaCostos";

interface Props {
  libro: readonly Movimiento[];
  /** Costo mensual real en centavos; `null` = no se conoce y no se dibuja meta. */
  metaCostoMensualCentavos: number | null;
  /** Precio del tier para organizaciones; `null` = por definir. */
  precioOrganizacionUsd: number | null;
  /** Mes en curso ("AAAA-MM"), inyectado para que la vista sea una función pura y testeable. */
  mesActual: string;
}

const ENLACE_EXTERNO = "font-semibold underline underline-offset-2";

/**
 * Sección plegada: la página era muy larga en celular. Es <details> nativo (sin JavaScript): el
 * contenido sigue en el HTML, se puede buscar y nada se quita.
 */
function Plegable({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <details className="border-t border-gray-300 py-1">
      <summary className="min-h-12 cursor-pointer py-2">
        <h2 id={id} className="inline text-xl font-bold">{titulo}</h2>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** El mismo botón arriba y en «Cómo apoyar»: un solo destino de dinero, escrito una vez. */
function BotonSponsors() {
  return (
    <a
      href={URL_SPONSORS}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center rounded-lg bg-gray-900 px-5 py-2 font-semibold text-white"
    >
      Apoyar en GitHub Sponsors (abre otra página)
    </a>
  );
}

/**
 * Vista de /apoyar. Reglas de la pantalla (con tests): un solo destino de dinero (GitHub
 * Sponsors), sin formularios ni recursos de terceros (la CSP los bloquearía y, además, Puente no
 * debe tocar pagos), y el aviso de "esto no es donar a damnificados" siempre visible arriba.
 */
export function ApoyoVista({ libro, metaCostoMensualCentavos, precioOrganizacionUsd, mesActual }: Props) {
  const resumen = resumirLibro(libro);
  const ingresosMes = ingresosDelMes(libro, mesActual);
  const ultimaFecha = ultimaFechaDelLibro(libro);

  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Apoyar el proyecto</h1>
      <p className="mt-2 text-gray-800">
        Puente es software libre que una sola persona mantiene. Si te sirve que exista, puedes ayudar a
        que siga funcionando y a que sea más seguro.
      </p>

      <p role="note" className="mt-6 rounded-lg border border-amber-800 bg-amber-50 p-4 font-semibold text-amber-950">
        <span aria-hidden="true">⚠️ </span>
        {AVISO_NO_ES_DONAR_A_DAMNIFICADOS}{" "}
        <Link href="/ayudar" className="underline underline-offset-2">
          Si quieres ayudar a personas afectadas, mira «Cómo ayudar».
        </Link>
      </p>

      {/* Acceso directo arriba: en celular el botón de «Cómo apoyar» queda tras las tarjetas largas.
          Va DESPUÉS del aviso: nadie llega al pago sin haber leído que no es donar a damnificados. */}
      <p className="mt-4">
        <BotonSponsors />
      </p>

      {/* Ancla, no enlace de dinero: lleva a «Cómo apoyar» sin hacer scroll por los hitos. */}
      <p className="mt-4">
        <a href="#titulo-montos" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
          {TEXTOS_RENDICION.verEnlaceApoyar}
        </a>
      </p>

      <section id="que-logra" aria-labelledby="titulo-que-logra" className="mt-10">
        <h2 id="titulo-que-logra" className="text-2xl font-bold">{TEXTOS_RENDICION.tituloSeccion}</h2>
        <p className="mt-2 text-gray-800">{TEXTOS_RENDICION.introSeccion}</p>
        <p role="note" className="mt-4 rounded-lg border border-gray-400 bg-gray-50 p-4 text-gray-900">
          {TEXTOS_RENDICION.avisoHonestidad}
        </p>
        <h3 className="mt-6 text-xl font-bold">{TEXTOS_RENDICION.tituloHitos}</h3>
        <HitosApoyo hitos={HITOS} />
      </section>

      <section aria-labelledby="titulo-destino">
        <Plegable id="titulo-destino" titulo="En qué se usaría el dinero">
        <p className="mt-2 text-gray-800">
          {TEXTOS_RENDICION.destinosIntro}{" "}
          <a href="#que-logra" className="underline underline-offset-2">«{TEXTOS_RENDICION.tituloSeccion}»</a>:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-800">
          {DESTINOS_PREVISTOS.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        </Plegable>
      </section>

      <section aria-labelledby="titulo-montos" className="mt-10">
        <h2 id="titulo-montos" className="text-2xl font-bold">Cómo apoyar</h2>
        <p className="mt-2 text-gray-800">
          El apoyo se hace en GitHub Sponsors, una plataforma externa. Aquí no pedimos ni guardamos datos
          de pago. Cada monto es un aporte mensual y abre ese nivel en GitHub, que pide iniciar sesión.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {MONTOS_SPONSORS_USD.map((monto) => (
            <li key={monto}>
              <a
                href={urlNivelSponsors(monto)}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border-2 border-gray-900 bg-white p-4 text-center"
              >
                <span className="block text-2xl font-bold">{monto} USD</span>
                <span className="block text-sm">al mes</span>
                <span className="text-sm underline underline-offset-2">Ir a GitHub Sponsors (abre otra página)</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-gray-700">
          {precioOrganizacionUsd === null
            ? "Organizaciones y empresas: el nivel para organizaciones todavía no tiene precio definido. Cuando lo tenga, lo verás aquí."
            : `Organizaciones y empresas: nivel desde ${precioOrganizacionUsd} USD.`}{" "}
          También puedes ayudar con servicios en especie (por ejemplo, asesoría de un abogado), siempre que no condicione lo que hace Puente.
        </p>
        <p className="mt-5">
          <BotonSponsors />
        </p>
      </section>

      <section aria-labelledby="titulo-meta">
        <Plegable id="titulo-meta" titulo="Meta y costos">
        {metaCostoMensualCentavos === null ? (
          <p className="mt-2 text-gray-800">{TEXTOS_RENDICION.metaSinPublicar}</p>
        ) : (
          <div className="mt-2 text-gray-800">
            <p>
              Costo mensual estimado de infraestructura: {formatearUsd(metaCostoMensualCentavos)}. Este mes
              se han registrado {formatearUsd(ingresosMes)} en el libro de fondos.
              {ingresosMes === 0 && <> {TEXTOS_RENDICION.sinIngresos}</>}
            </p>
            <meter
              className="mt-3 h-3 w-full"
              min={0}
              max={metaCostoMensualCentavos}
              value={Math.min(ingresosMes, metaCostoMensualCentavos)}
              aria-label="Ingresos del mes frente al costo mensual estimado"
            />
            <p className="mt-2 text-sm text-gray-700">{TEXTOS_RENDICION.metaExplicacion}</p>
          </div>
        )}
        {metaCostoMensualCentavos === null && <p className="mt-2 text-sm text-gray-700">{TEXTOS_RENDICION.metaExplicacion}</p>}
        <TablaCostos
          lineas={LINEAS_DE_COSTO}
          totalCentavos={metaCostoMensualCentavos === null ? null : COSTO_ESTIMADO_MENSUAL_CENTAVOS}
        />
        </Plegable>
      </section>

      <section aria-labelledby="titulo-no-hace" className="mt-10">
        <h2 id="titulo-no-hace" className="text-2xl font-bold">Lo que tu dinero no hace</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-800">
          {LO_QUE_TU_DINERO_NO_HACE.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-gobierno">
        <Plegable id="titulo-gobierno" titulo="Quién decide y qué no sabemos">
        <p className="mt-2 text-gray-800">
          Hoy decide en qué se gasta la persona que lleva el proyecto (cdgutierrez6 en GitHub). No hay una entidad legal.
          No sabemos si tu aporte se puede descontar de impuestos: consúltalo con tu contador. Si tu
          empresa necesita factura, todavía no tenemos cómo darla.
        </p>
        </Plegable>
      </section>

      <section aria-labelledby="titulo-experto">
        <Plegable id="titulo-experto" titulo={TEXTOS_RENDICION.tituloExperto}>
        <p className="mt-2 text-gray-800">{TEXTOS_RENDICION.experto}</p>
        <ul className="mt-2">
          <li>
            <a href={URL_REPOSITORIO} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO + " inline-flex min-h-11 items-center"}>
              {TEXTOS_RENDICION.codigo} (abre otra página)
            </a>
          </li>
          <li>
            <a href={URL_CONTRIBUIR} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO + " inline-flex min-h-11 items-center"}>
              {TEXTOS_RENDICION.contribuir} (abre otra página)
            </a>
          </li>
        </ul>
        </Plegable>
      </section>

      <section aria-labelledby="titulo-aliados">
        <Plegable id="titulo-aliados" titulo="Empresas y contribuciones">
        <p className="mt-2 text-gray-800">{ALIARSE.introduccion}</p>
        <ul className="mt-2">
          <li>
            <Link href="/para-empresas#aliarse" className={ENLACE_EXTERNO + " inline-flex min-h-11 items-center"}>
              {ALIARSE.titulo}
            </Link>
          </li>
          <li>
            <a href={URL_ISSUES} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO + " inline-flex min-h-11 items-center"}>
              Tareas abiertas para contribuir (abre otra página)
            </a>
          </li>
        </ul>
        </Plegable>
      </section>

      <section aria-labelledby="titulo-sin-dinero">
        <Plegable id="titulo-sin-dinero" titulo="Si prefieres no dar dinero">
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-800">
          {FORMAS_SIN_DINERO.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-3">
          <a href={URL_REPOSITORIO} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO}>
            Código del proyecto en GitHub (abre otra página)
          </a>
        </p>
        </Plegable>
      </section>

      <section id="libro-de-fondos" aria-labelledby="titulo-libro">
        <Plegable id="titulo-libro" titulo="Libro de fondos">
        <p className="mt-2 text-gray-800">
          Cada ingreso y cada gasto se anota en un archivo público. Esta tabla sale de ese archivo, así
          que puedes comprobarla.{" "}
          <a href={URL_LIBRO_EN_GITHUB} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO}>
            Ver el archivo (abre otra página)
          </a>
        </p>
        <p className="mt-2 text-sm text-gray-700">
          {ultimaFecha === null ? TEXTOS_RENDICION.sinMovimientos : `Última actualización: ${ultimaFecha}.`}
        </p>
        {libro.length === 0 ? (
          <p className="mt-4 rounded-lg border border-gray-300 bg-gray-50 p-4 text-gray-900">
            Aún sin movimientos. Cuando entre o salga dinero, aparecerá aquí con su fecha y su comprobante.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Movimientos del libro de fondos</caption>
              <thead>
                <tr className="border-b border-gray-400">
                  <th scope="col" className="py-2 pr-3">Fecha</th>
                  <th scope="col" className="py-2 pr-3">Qué fue</th>
                  <th scope="col" className="py-2 pr-3">Origen o destino</th>
                  <th scope="col" className="py-2 pr-3 text-right">Monto</th>
                  <th scope="col" className="py-2">Comprobante</th>
                </tr>
              </thead>
              <tbody>
                {libro.map((m, i) => (
                  <tr key={`${m.fecha}-${i}`} className="border-b border-gray-200">
                    <td className="py-2 pr-3">{m.fecha}</td>
                    <td className="py-2 pr-3">{m.concepto}</td>
                    <td className="py-2 pr-3">{m.fuente}</td>
                    <td className="py-2 pr-3 text-right">
                      {m.tipo === "gasto" ? "−" : "+"}
                      {formatearUsd(m.montoCentavos)}
                    </td>
                    <td className="py-2">{m.comprobante || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm" data-testid="totales-libro">
          <div>
            <dt className="text-gray-700">Ingresos</dt>
            <dd className="font-bold">{formatearUsd(resumen.ingresosCentavos)}</dd>
          </div>
          <div>
            <dt className="text-gray-700">Gastos</dt>
            <dd className="font-bold">{formatearUsd(resumen.gastosCentavos)}</dd>
          </div>
          <div>
            <dt className="text-gray-700">Saldo</dt>
            <dd className="font-bold">{formatearUsd(resumen.saldoCentavos)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-gray-700">{pieDeCuentas()}</p>
        </Plegable>
      </section>
    </main>
  );
}
