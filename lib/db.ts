import {
  Pool,
  type PoolClient,
  type PoolConfig,
  type QueryResult,
  type QueryResultRow,
} from "pg";

declare global {
  var __morselBitePgPool: Pool | undefined;
}

function buildPoolConfig(): PoolConfig {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const max = Number(process.env.PGPOOL_MAX ?? 5);
    const ssl =
      process.env.PGSSL === "false"
        ? false
        : { rejectUnauthorized: false };

    return {
      connectionString: databaseUrl,
      max,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl,
    };
  }

  const max = Number(process.env.PGPOOL_MAX ?? 10);
  const ssl =
    process.env.PGSSL === "true" ? { rejectUnauthorized: false } : false;

  return {
    host: process.env.PGHOST ?? "localhost",
    port: Number(process.env.PGPORT ?? 5433),
    database: process.env.PGDATABASE ?? "Morselbite",
    user: process.env.PGUSER ?? "postgres",
    password: process.env.PGPASSWORD ?? "",
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl,
  };
}

function getPool(): Pool {
  if (!globalThis.__morselBitePgPool) {
    const newPool = new Pool(buildPoolConfig());

    newPool.on("error", (err) => {
      console.error("[lib/db] Unexpected PostgreSQL idle client error:", err);
    });

    globalThis.__morselBitePgPool = newPool;
  }

  return globalThis.__morselBitePgPool;
}

export const pool: Pool = getPool();

/**
 * Menjalankan parameterized SQL query menggunakan connection pool.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: readonly unknown[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params ? [...params] : undefined);
}

/**
 * Menjalankan beberapa operasi SQL secara atomik dalam satu transaksi PostgreSQL.
 * Berguna untuk checkout order, update status + history, dan pemotongan stok.
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Helper cepat untuk memeriksa konektivitas ke database PostgreSQL lokal.
 */
export async function checkDatabaseConnection(): Promise<{
  ok: boolean;
  database: string;
  serverTime: string;
}> {
  const res = await query<{ database: string; server_time: Date }>(
    "SELECT current_database() AS database, NOW() AS server_time"
  );
  const row = res.rows[0];
  return {
    ok: true,
    database: row.database,
    serverTime: row.server_time.toISOString(),
  };
}
