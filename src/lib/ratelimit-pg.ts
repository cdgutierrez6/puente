import type { LimitadorTasa, ResultadoLimite } from "./ratelimit";

/**
 * Adaptador Postgres del limitador de tasa: contador de ventana fija COMPARTIDO por todas las
 * instancias serverless.
 *
 * Atomicidad: un solo `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`. Postgres serializa los
 * UPSERT de la misma clave bloqueando la fila, así que 50 llamadas concurrentes con máximo 10
 * observan conteos 1..50 sin huecos ni duplicados; no hace falta transacción explícita ni lock
 * aplicativo. El reloj es el de la BD (`now()`): las lambdas no comparten reloj y una con deriva
 * adelantaría o atrasaría las ventanas.
 */

/** Lo único que se necesita de Prisma; permite pasar un cliente real o uno de prueba. */
export interface ClienteRaw {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...valores: unknown[]): Promise<T>;
}

interface FilaLimite {
  conteo: number;
  reinicio_en: Date;
}

export function crearLimitadorPostgres(prisma: ClienteRaw): LimitadorTasa {
  return {
    async consumir(clave, maximo, ventanaMs): Promise<ResultadoLimite> {
      // Parametrizado por completo (tagged template de Prisma → placeholders $n): la clave lleva
      // IP/email controlados por el cliente. LEAST acota el contador para que un flood sostenido
      // no lo desborde; maximo + 1 basta para saber que se superó.
      const filas = await prisma.$queryRaw<FilaLimite[]>`
        INSERT INTO rate_limit (clave, conteo, reinicio_en)
        VALUES (${clave}, 1, now() + (${ventanaMs}::double precision * interval '1 millisecond'))
        ON CONFLICT (clave) DO UPDATE SET
          conteo = CASE
            WHEN rate_limit.reinicio_en <= now() THEN 1
            ELSE LEAST(rate_limit.conteo + 1, ${maximo + 1}::int)
          END,
          reinicio_en = CASE
            WHEN rate_limit.reinicio_en <= now() THEN EXCLUDED.reinicio_en
            ELSE rate_limit.reinicio_en
          END
        RETURNING conteo, reinicio_en`;

      const fila = filas[0];
      if (!fila) throw new Error("rate_limit: el UPSERT no devolvió fila");

      const conteo = Number(fila.conteo);
      return {
        permitido: conteo <= maximo,
        restantes: Math.max(0, maximo - conteo),
        reinicioEn: new Date(fila.reinicio_en).getTime(),
      };
    },
  };
}
