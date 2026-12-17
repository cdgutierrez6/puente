import Link from "next/link";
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
  type Movimiento,
} from "@/content/apoyo";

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
 * Vista de /apoyar. Reglas de la pantalla (con tests): un solo enlace de dinero (GitHub
 * Sponsors), sin formularios ni recursos de terceros (la CSP los bloquearía y, además, Puente no
 * debe tocar pagos), y el aviso de "esto no es donar a damnificados" siempre visible arriba.
 */
export function ApoyoVista({ libro, metaCostoMensualCentavos, precioOrganizacionUsd, mesActual }: Props) {
  const resumen = resumirLibro(libro);
  const ingresosMes = ingresosDelMes(libro, mesActual);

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

      <section aria-labelledby="titulo-destino" className="mt-10">
        <h2 id="titulo-destino" className="text-2xl font-bold">En qué se usaría el dinero</h2>
        <p className="mt-2 text-gray-800">Estos son los destinos previstos, en orden de importancia:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-800">
          {DESTINOS_PREVISTOS.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-montos" className="mt-10">
        <h2 id="titulo-montos" className="text-2xl font-bold">Cómo apoyar</h2>
        <p className="mt-2 text-gray-800">
          El apoyo se hace en GitHub Sponsors, una plataforma externa. Aquí no pedimos ni guardamos datos
          de pago.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {MONTOS_SPONSORS_USD.map((monto) => (
            <li key={monto} className="rounded-xl border border-gray-300 bg-white p-4 text-center">
              <span className="text-2xl font-bold">{monto} USD</span>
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
          <a
            href={URL_SPONSORS}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center rounded-lg bg-gray-900 px-5 font-semibold text-white"
          >
            Apoyar en GitHub Sponsors (abre otra página)
          </a>
        </p>
      </section>

      <section aria-labelledby="titulo-meta" className="mt-10">
        <h2 id="titulo-meta" className="text-2xl font-bold">Meta</h2>
        {metaCostoMensualCentavos === null ? (
          <p className="mt-2 text-gray-800">
            Todavía no publicamos una meta porque aún no tenemos el costo mensual real de mantener la
            demostración. No ponemos cifras que no podamos comprobar.
          </p>
        ) : (
          <div className="mt-2 text-gray-800">
            <p>
              Costo mensual de mantener la demostración y las verificaciones: {formatearUsd(metaCostoMensualCentavos)}. Este mes
              se han registrado {formatearUsd(ingresosMes)} en el libro de fondos.
            </p>
            <meter
              className="mt-3 h-3 w-full"
              min={0}
              max={metaCostoMensualCentavos}
              value={Math.min(ingresosMes, metaCostoMensualCentavos)}
              aria-label="Ingresos del mes frente al costo mensual"
            />
          </div>
        )}
      </section>

      <section aria-labelledby="titulo-no-hace" className="mt-10">
        <h2 id="titulo-no-hace" className="text-2xl font-bold">Lo que tu dinero no hace</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-gray-800">
          {LO_QUE_TU_DINERO_NO_HACE.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-gobierno" className="mt-10">
        <h2 id="titulo-gobierno" className="text-2xl font-bold">Quién decide y qué no sabemos</h2>
        <p className="mt-2 text-gray-800">
          Hoy decide en qué se gasta la persona que lleva el proyecto (cdgutierrez6 en GitHub). No hay una entidad legal.
          No sabemos si tu aporte se puede descontar de impuestos: consúltalo con tu contador. Si tu
          empresa necesita factura, todavía no tenemos cómo darla.
        </p>
      </section>

      <section aria-labelledby="titulo-sin-dinero" className="mt-10">
        <h2 id="titulo-sin-dinero" className="text-2xl font-bold">Si prefieres no dar dinero</h2>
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
      </section>

      <section id="libro-de-fondos" aria-labelledby="titulo-libro" className="mt-10">
        <h2 id="titulo-libro" className="text-2xl font-bold">Libro de fondos</h2>
        <p className="mt-2 text-gray-800">
          Cada ingreso y cada gasto se anota en un archivo público. Esta tabla sale de ese archivo, así
          que puedes comprobarla.{" "}
          <a href={URL_LIBRO_EN_GITHUB} target="_blank" rel="noopener noreferrer" className={ENLACE_EXTERNO}>
            Ver el archivo (abre otra página)
          </a>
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
      </section>
    </main>
  );
}
