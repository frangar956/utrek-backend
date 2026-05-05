import fs from "fs"
import path from "path"
import { query } from "./connection.js"

export async function runMigrations(): Promise<void> {
  // Create migrations tracking table if it doesn't exist
  await query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  // Read migration files
  const migrationsDir = path.join(process.cwd(), "migrations")
  if (!fs.existsSync(migrationsDir)) {
    console.log("No migrations directory found, skipping migrations")
    return
  }

  const files = fs.readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()

  // Get already applied migrations
  const applied = await query("SELECT name FROM _migrations ORDER BY name")
  const appliedNames = new Set(applied.rows.map((r: { name: string }) => r.name))

  // Apply pending migrations
  for (const file of files) {
    if (appliedNames.has(file)) {
      continue
    }

    console.log(`Applying migration: ${file}`)
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8")

    try {
      await query("BEGIN")
      await query(sql)
      await query("INSERT INTO _migrations (name) VALUES ($1)", [file])
      await query("COMMIT")
      console.log(`Migration applied: ${file}`)
    } catch (err) {
      await query("ROLLBACK")
      console.error(`Migration failed: ${file}`, (err as Error).message)
      throw err
    }
  }

  console.log("All migrations applied")
}
