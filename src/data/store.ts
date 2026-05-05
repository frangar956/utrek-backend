import type { Booking, ContactMessage } from "../types.js"
import { query, isDatabaseEnabled } from "../db/connection.js"

// In-memory stores (fallback when DATABASE_URL is not configured)
export const bookings: Booking[] = []
export const contactMessages: ContactMessage[] = []

let bookingCounter = 0
let contactCounter = 0

export async function nextBookingId(): Promise<string> {
  if (isDatabaseEnabled()) {
    const result = await query("SELECT nextval('booking_id_seq') AS id")
    return `BK-${String(result.rows[0].id).padStart(4, "0")}`
  }
  return `BK-${String(++bookingCounter).padStart(4, "0")}`
}

export async function nextContactId(): Promise<string> {
  if (isDatabaseEnabled()) {
    const result = await query("SELECT nextval('contact_id_seq') AS id")
    return `CT-${String(result.rows[0].id).padStart(4, "0")}`
  }
  return `CT-${String(++contactCounter).padStart(4, "0")}`
}

// --- Booking operations ---

export async function createBooking(booking: Booking): Promise<void> {
  if (isDatabaseEnabled()) {
    await query(
      `INSERT INTO bookings (id, activity_id, activity_title, date, first_name, last_name, email, phone, pickup_address, city, references_text, is_hotel, hotel_name, guests, total, currency, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        booking.id, booking.activityId, booking.activityTitle, booking.date,
        booking.firstName, booking.lastName, booking.email, booking.phone,
        booking.pickupAddress, booking.city, booking.references,
        booking.isHotel, booking.hotelName, booking.guests,
        booking.total, booking.currency, booking.status, booking.createdAt,
      ]
    )
  } else {
    bookings.push(booking)
  }
}

export async function getAllBookings(): Promise<Booking[]> {
  if (isDatabaseEnabled()) {
    const result = await query(
      `SELECT id, activity_id AS "activityId", activity_title AS "activityTitle",
              date::text, first_name AS "firstName", last_name AS "lastName",
              email, phone, pickup_address AS "pickupAddress", city,
              references_text AS "references", is_hotel AS "isHotel",
              hotel_name AS "hotelName", guests, total::numeric, currency,
              status, created_at AS "createdAt"
       FROM bookings ORDER BY created_at DESC`
    )
    return result.rows
  }
  return bookings
}

export async function getBookingById(id: string): Promise<Booking | undefined> {
  if (isDatabaseEnabled()) {
    const result = await query(
      `SELECT id, activity_id AS "activityId", activity_title AS "activityTitle",
              date::text, first_name AS "firstName", last_name AS "lastName",
              email, phone, pickup_address AS "pickupAddress", city,
              references_text AS "references", is_hotel AS "isHotel",
              hotel_name AS "hotelName", guests, total::numeric, currency,
              status, created_at AS "createdAt"
       FROM bookings WHERE id = $1`,
      [id]
    )
    return result.rows[0] ?? undefined
  }
  return bookings.find((b) => b.id === id)
}

// --- Contact message operations ---

export async function createContactMessage(message: ContactMessage): Promise<void> {
  if (isDatabaseEnabled()) {
    await query(
      `INSERT INTO contact_messages (id, name, email, phone, subject, message, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [message.id, message.name, message.email, message.phone, message.subject, message.message, message.createdAt]
    )
  } else {
    contactMessages.push(message)
  }
}

export async function getAllContactMessages(): Promise<ContactMessage[]> {
  if (isDatabaseEnabled()) {
    const result = await query(
      "SELECT id, name, email, phone, subject, message, created_at AS \"createdAt\" FROM contact_messages ORDER BY created_at DESC"
    )
    return result.rows
  }
  return contactMessages
}
