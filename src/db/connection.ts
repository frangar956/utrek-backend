import pg from "pg"

const { Pool } = pg

let pool: pg.Pool | null = null

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
      max: parseInt(process.env.DATABASE_POOL_MAX || "10", 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })

    pool.on("error", (err) => {
      console.error("Database pool error:", err.message)
    })
  }
  return pool
}

export async function query(text: string, params?: unknown[]): Promise<pg.QueryResult> {
  const client = getPool()
  const start = Date.now()
  const result = await client.query(text, params)
  const duration = Date.now() - start

  if (process.env.DATABASE_LOG_QUERIES === "true") {
    console.log("DB query", { text: text.substring(0, 80), duration, rows: result.rowCount })
  }

  return result
}

export async function testConnection(): Promise<boolean> {
  try {
    const result = await query("SELECT NOW()")
    console.log("Database connected:", result.rows[0].now)
    return true
  } catch (err) {
    console.error("Database connection failed:", (err as Error).message)
    return false
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}

export function isDatabaseEnabled(): boolean {
  return !!process.env.DATABASE_URL
}
