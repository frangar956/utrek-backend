import { getDatabase } from "../db.js"
import type { Booking, ContactMessage } from "../types.js"

// ─── ID generators ────────────────────────────────────────────────────────────

export function nextBookingId(): string {
  const db = getDatabase()
  db.prepare("UPDATE counters SET value = value + 1 WHERE name = 'booking'").run()
  const row = db.prepare("SELECT value FROM counters WHERE name = 'booking'").get() as { value: number }
  return `BK-${String(row.value).padStart(4, "0")}`
}

export function nextContactId(): string {
  const db = getDatabase()
  db.prepare("UPDATE counters SET value = value + 1 WHERE name = 'contact'").run()
  const row = db.prepare("SELECT value FROM counters WHERE name = 'contact'").get() as { value: number }
  return `CT-${String(row.value).padStart(4, "0")}`
}

// ─── Bookings ─────────────────────────────────────────────────────────────────

export function addBooking(booking: Booking): void {
  const db = getDatabase()
  db.prepare(`
    INSERT INTO bookings (
      id, activity_id, activity_title, date, first_name, last_name,
      email, phone, pickup_address, city, references_text,
      is_hotel, hotel_name, guests, total, currency, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    booking.id,
    booking.activityId,
    booking.activityTitle,
    booking.date,
    booking.firstName,
    booking.lastName,
    booking.email,
    booking.phone,
    booking.pickupAddress,
    booking.city,
    booking.references,
    booking.isHotel ? 1 : 0,
    booking.hotelName,
    booking.guests,
    booking.total,
    booking.currency,
    booking.status,
    booking.createdAt,
  )
}

export function getAllBookings(): Booking[] {
  const db = getDatabase()
  const rows = db.prepare("SELECT * FROM bookings ORDER BY created_at DESC").all() as Record<string, unknown>[]
  return rows.map(mapRowToBooking)
}

export function getBookingById(id: string): Booking | undefined {
  const db = getDatabase()
  const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Record<string, unknown> | undefined
  return row ? mapRowToBooking(row) : undefined
}

/**
 * Returns the total number of guests booked for a given activity
 * across all confirmed bookings. Used to calculate effective remaining capacity.
 */
export function getTotalBookedGuests(activityId: string): number {
  const db = getDatabase()
  const row = db.prepare(
    "SELECT COALESCE(SUM(guests), 0) as total FROM bookings WHERE activity_id = ? AND status = 'confirmed'"
  ).get(activityId) as { total: number }
  return row.total
}

function mapRowToBooking(row: Record<string, unknown>): Booking {
  return {
    id: row.id as string,
    activityId: row.activity_id as string,
    activityTitle: row.activity_title as string,
    date: row.date as string,
    firstName: row.first_name as string,
    lastName: row.last_name as string,
    email: row.email as string,
    phone: row.phone as string,
    pickupAddress: row.pickup_address as string,
    city: row.city as string,
    references: (row.references_text as string) || "",
    isHotel: Boolean(row.is_hotel),
    hotelName: (row.hotel_name as string) || "",
    guests: row.guests as number,
    total: row.total as number,
    currency: row.currency as string,
    status: row.status as "confirmed" | "pending",
    createdAt: row.created_at as string,
  }
}

// ─── Contact Messages ─────────────────────────────────────────────────────────

export function addContactMessage(message: ContactMessage): void {
  const db = getDatabase()
  db.prepare(`
    INSERT INTO contact_messages (id, name, email, phone, subject, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    message.id,
    message.name,
    message.email,
    message.phone,
    message.subject,
    message.message,
    message.createdAt,
  )
}

export function getAllContactMessages(): ContactMessage[] {
  const db = getDatabase()
  const rows = db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all() as Record<string, unknown>[]
  return rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    phone: (row.phone as string) || "",
    subject: row.subject as string,
    message: row.message as string,
    createdAt: row.created_at as string,
  }))
}
