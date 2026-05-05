import { Router } from "express"
import { z } from "zod"
import { nextContactId, createContactMessage, getAllContactMessages } from "../data/store"

const router = Router()

const ContactSchema = z.object({
  name: z.string().min(1, "Nombre es obligatorio"),
  email: z.string().email("Email inválido"),
  phone: z.string().optional().default(""),
  subject: z.string().min(1, "Asunto es obligatorio"),
  message: z.string().min(10, "El mensaje debe tener al menos 10 caracteres"),
})

// POST /api/contact
router.post("/", async (req, res) => {
  try {
    const parsed = ContactSchema.safeParse(req.body)

    if (!parsed.success) {
      res.status(400).json({
        error: "Datos inválidos",
        details: parsed.error.flatten().fieldErrors,
      })
      return
    }

    const data = parsed.data

    const message = {
      id: await nextContactId(),
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
      createdAt: new Date().toISOString(),
    }

    await createContactMessage(message)

    res.status(201).json({
      message: "Mensaje recibido. Te contactaremos pronto.",
      id: message.id,
    })
  } catch (err) {
    console.error("Error creating contact message:", err)
    res.status(500).json({ error: "Error interno del servidor" })
  }
})

// GET /api/contact (admin - ver mensajes)
router.get("/", async (_req, res) => {
  try {
    const messages = await getAllContactMessages()
    res.json({
      count: messages.length,
      data: messages,
    })
  } catch (err) {
    console.error("Error fetching contact messages:", err)
    res.status(500).json({ error: "Error interno del servidor" })
  }
})

export default router
