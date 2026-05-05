import { query } from "./connection.js"
import { ACTIVITIES } from "../data/activities.js"
import { CALENDAR_EVENTS } from "../data/calendar.js"
import { TREKKING_DETAILS } from "../data/trekkings.js"

export async function seedDatabase(): Promise<void> {
  console.log("Seeding database...")

  // Seed activities
  const activityCount = await query("SELECT COUNT(*) FROM activities")
  if (parseInt(activityCount.rows[0].count) === 0) {
    for (const a of ACTIVITIES) {
      await query(
        `INSERT INTO activities (id, title, cover_image, price_from, currency, difficulty, duration, category, capacity_remaining, rating, reviews_count, popular, location, calendario_slug, availability_dates, gallery_images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO NOTHING`,
        [
          a.id, a.title, a.cover_image, a.price_from, a.currency, a.difficulty,
          a.duration, a.category, a.capacity_remaining, a.rating ?? null,
          a.reviews_count ?? 0, a.popular ?? false, a.location,
          a.calendarioSlug ?? null,
          JSON.stringify(a.availability_dates),
          JSON.stringify(a.galleryImages ?? []),
        ]
      )
    }
    console.log(`Seeded ${ACTIVITIES.length} activities`)
  }

  // Seed trekking details
  const trekkingCount = await query("SELECT COUNT(*) FROM trekking_details")
  if (parseInt(trekkingCount.rows[0].count) === 0) {
    for (const [slug, t] of Object.entries(TREKKING_DETAILS)) {
      await query(
        `INSERT INTO trekking_details (slug, title, location, difficulty, image, duration, group_size, price, type, description, long_description, itinerary, included, not_included, requirements, dates)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (slug) DO NOTHING`,
        [
          slug, t.title, t.location, t.difficulty, t.image, t.duration,
          t.groupSize, t.price, t.type, t.description, t.longDescription,
          JSON.stringify(t.itinerary), JSON.stringify(t.included),
          JSON.stringify(t.notIncluded), JSON.stringify(t.requirements),
          JSON.stringify(t.dates),
        ]
      )
    }
    console.log(`Seeded ${Object.keys(TREKKING_DETAILS).length} trekking details`)
  }

  // Seed calendar events
  const calendarCount = await query("SELECT COUNT(*) FROM calendar_events")
  if (parseInt(calendarCount.rows[0].count) === 0) {
    for (const e of CALENDAR_EVENTS) {
      await query(
        `INSERT INTO calendar_events (id, title, date, month, year, difficulty, location, duration, group_size, price, spots_left)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id, date) DO NOTHING`,
        [
          e.id, e.title, e.date, e.month, e.year, e.difficulty,
          e.location, e.duration, e.groupSize, e.price, e.spotsLeft,
        ]
      )
    }
    console.log(`Seeded ${CALENDAR_EVENTS.length} calendar events`)
  }

  console.log("Database seeding complete")
}
