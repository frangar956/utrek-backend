import { DatabaseSync } from "node:sqlite"
import path from "node:path"
import fs from "node:fs"

// ─── Database configuration ──────────────────────────────────────────────────
// Uses Node.js built-in SQLite (node:sqlite) for zero-dependency persistence.
// Requires Node.js >= 22.5.0.
//
// The database file location is configurable via DATABASE_PATH env var.
// Defaults to ./data/utrek.db relative to the working directory.

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "utrek.db")

let db: DatabaseSync | null = null

export function initDatabase(): DatabaseSync {
  // Ensure the data directory exists
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  db = new DatabaseSync(DB_PATH)

  // Create tables if they don't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      activity_id TEXT NOT NULL,
      activity_title TEXT NOT NULL,
      date TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      pickup_address TEXT NOT NULL,
      city TEXT NOT NULL,
      references_text TEXT DEFAULT '',
      is_hotel INTEGER DEFAULT 0,
      hotel_name TEXT DEFAULT '',
      guests INTEGER NOT NULL,
      total REAL NOT NULL,
      currency TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS counters (
      name TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0
    )
  `)

  // Initialize counters if they don't exist.
  // If there are existing records, sync counters to the max existing ID.
  const bookingCount = db.prepare(
    "SELECT COUNT(*) as cnt FROM bookings"
  ).get() as { cnt: number }

  const contactCount = db.prepare(
    "SELECT COUNT(*) as cnt FROM contact_messages"
  ).get() as { cnt: number }

  // Upsert counters — set to max of current value or actual record count
  db.prepare(`
    INSERT INTO counters (name, value) VALUES ('booking', ?)
    ON CONFLICT(name) DO UPDATE SET value = MAX(value, excluded.value)
  `).run(bookingCount.cnt)

  db.prepare(`
    INSERT INTO counters (name, value) VALUES ('contact', ?)
    ON CONFLICT(name) DO UPDATE SET value = MAX(value, excluded.value)
  `).run(contactCount.cnt)

  console.log(`Base de datos inicializada en: ${DB_PATH}`)
  console.log(`  Reservas existentes: ${bookingCount.cnt}`)
  console.log(`  Mensajes existentes: ${contactCount.cnt}`)

  return db
}

export function getDatabase(): DatabaseSync {
  if (!db) {
    throw new Error("Base de datos no inicializada. Llamar a initDatabase() primero.")
  }
  return db
}

export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
  }
}
