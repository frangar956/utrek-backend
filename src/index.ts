import "dotenv/config"
import express from "express"
import cors from "cors"
import { initDatabase, closeDatabase } from "./db"
import activitiesRouter from "./routes/activities"
import calendarRouter from "./routes/calendar"
import bookingsRouter from "./routes/bookings"
import contactRouter from "./routes/contact"

// ─── Initialize database ─────────────────────────────────────────────────────
initDatabase()

// ─── Express app setup ────────────────────────────────────────────────────────
const app = express()
const PORT = process.env.PORT || 3001
const NODE_ENV = process.env.NODE_ENV || "development"

// CORS configuration — supports multiple allowed origins via comma-separated FRONTEND_URL
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, curl, etc.)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error(`Origen no permitido por CORS: ${origin}`))
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
)

app.use(express.json({ limit: "1mb" }))

// ─── Request logging (production) ─────────────────────────────────────────────
if (NODE_ENV === "production") {
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`)
    next()
  })
}

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/activities", activitiesRouter)
app.use("/api/calendar", calendarRouter)
app.use("/api/bookings", bookingsRouter)
app.use("/api/contact", contactRouter)

// Health check — includes database status
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
  })
})

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" })
})

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(`[ERROR] ${err.message}`)
  if (NODE_ENV !== "production") {
    console.error(err.stack)
  }
  res.status(500).json({
    error: "Error interno del servidor",
    ...(NODE_ENV !== "production" && { detail: err.message }),
  })
})

// ─── Start server ─────────────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log(`\nAdventure backend corriendo en http://localhost:${PORT}`)
  console.log(`Entorno: ${NODE_ENV}`)
  console.log(`CORS origen(es): ${allowedOrigins.join(", ")}`)
  console.log(`\nEndpoints disponibles:`)
  console.log(`  GET  /api/health`)
  console.log(`  GET  /api/activities`)
  console.log(`  GET  /api/activities/:id`)
  console.log(`  GET  /api/calendar`)
  console.log(`  POST /api/bookings`)
  console.log(`  GET  /api/bookings`)
  console.log(`  GET  /api/bookings/:id`)
  console.log(`  POST /api/contact`)
  console.log(`  GET  /api/contact`)
})

// ─── Graceful shutdown ────────────────────────────────────────────────────────
function shutdown(signal: string) {
  console.log(`\n${signal} recibido. Cerrando servidor...`)
  server.close(() => {
    closeDatabase()
    console.log("Base de datos cerrada. Servidor detenido.")
    process.exit(0)
  })
}

process.on("SIGTERM", () => shutdown("SIGTERM"))
process.on("SIGINT", () => shutdown("SIGINT"))

export default app
