import "dotenv/config"
import express from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import morgan from "morgan"
import activitiesRouter from "./routes/activities"
import calendarRouter from "./routes/calendar"
import bookingsRouter from "./routes/bookings"
import contactRouter from "./routes/contact"
import { isDatabaseEnabled, testConnection, closePool } from "./db/connection"
import { runMigrations } from "./db/migrate"
import { seedDatabase } from "./db/seed"

const app = express()
const PORT = process.env.PORT || 3001

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}))

// Request logging
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"))

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas solicitudes, intente de nuevo más tarde" },
})
app.use("/api/", limiter)

// Stricter rate limit for write endpoints
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas solicitudes, intente de nuevo más tarde" },
})

// CORS
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000").split(",")
app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "Authorization"],
}))

app.use(express.json({ limit: "10kb" }))

// Routes
app.use("/api/activities", activitiesRouter)
app.use("/api/calendar", calendarRouter)
app.use("/api/bookings", writeLimiter, bookingsRouter)
app.use("/api/contact", writeLimiter, contactRouter)

// Health check
app.get("/api/health", async (_req, res) => {
  const health: Record<string, unknown> = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
  }

  if (isDatabaseEnabled()) {
    try {
      await testConnection()
      health.database = "connected"
    } catch {
      health.database = "disconnected"
      health.status = "degraded"
    }
  } else {
    health.database = "not configured (in-memory mode)"
  }

  res.json(health)
})

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" })
})

// Database initialization and server start
async function startServer() {
  // Initialize database if configured
  if (isDatabaseEnabled()) {
    console.log("Database URL configured, initializing...")
    const connected = await testConnection()
    if (connected) {
      await runMigrations()
      if (process.env.DATABASE_SEED === "true") {
        await seedDatabase()
      }
    } else {
      console.warn("Database not available, falling back to in-memory storage")
    }
  } else {
    console.log("No DATABASE_URL configured, using in-memory storage")
  }

  app.listen(PORT, () => {
    console.log(`Adventure backend corriendo en http://localhost:${PORT}`)
    console.log(`Entorno: ${process.env.NODE_ENV || "development"}`)
    console.log(`Endpoints disponibles:`)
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
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully...")
  await closePool()
  process.exit(0)
})

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully...")
  await closePool()
  process.exit(0)
})

startServer().catch((err) => {
  console.error("Failed to start server:", err)
  process.exit(1)
})

export default app
