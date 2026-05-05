-- ============================================================================
-- Initial database schema for UshuaiaTrek backend
-- ============================================================================

-- Activities catalog
CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(100) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  cover_image VARCHAR(500) NOT NULL,
  price_from NUMERIC(10,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  difficulty VARCHAR(50) NOT NULL,
  duration VARCHAR(50) NOT NULL,
  category VARCHAR(100) NOT NULL,
  capacity_remaining INTEGER NOT NULL DEFAULT 0,
  rating NUMERIC(3,2),
  reviews_count INTEGER DEFAULT 0,
  popular BOOLEAN DEFAULT FALSE,
  location VARCHAR(255) NOT NULL DEFAULT 'Ushuaia',
  calendario_slug VARCHAR(255),
  availability_dates JSONB NOT NULL DEFAULT '[]',
  gallery_images JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trekking details (extended info per activity)
CREATE TABLE IF NOT EXISTS trekking_details (
  slug VARCHAR(100) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  difficulty VARCHAR(50) NOT NULL,
  image VARCHAR(500) NOT NULL,
  duration VARCHAR(50) NOT NULL,
  group_size VARCHAR(50) NOT NULL,
  price VARCHAR(50) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('Trekking', 'Campamento', 'Montañismo')),
  description TEXT NOT NULL,
  long_description TEXT NOT NULL,
  itinerary JSONB NOT NULL DEFAULT '[]',
  included JSONB NOT NULL DEFAULT '[]',
  not_included JSONB NOT NULL DEFAULT '[]',
  requirements JSONB NOT NULL DEFAULT '[]',
  dates JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Calendar events
CREATE TABLE IF NOT EXISTS calendar_events (
  id VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  month VARCHAR(50) NOT NULL,
  year INTEGER NOT NULL,
  difficulty VARCHAR(50) NOT NULL,
  location VARCHAR(255) NOT NULL DEFAULT 'Ushuaia, Tierra del Fuego',
  duration VARCHAR(50) NOT NULL,
  group_size VARCHAR(50) NOT NULL,
  price VARCHAR(50) NOT NULL,
  spots_left INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, date)
);

-- Bookings (critical for persistence)
CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(20) PRIMARY KEY,
  activity_id VARCHAR(100) NOT NULL,
  activity_title VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  pickup_address VARCHAR(500) NOT NULL,
  city VARCHAR(100) NOT NULL,
  references_text TEXT DEFAULT '',
  is_hotel BOOLEAN DEFAULT FALSE,
  hotel_name VARCHAR(255) DEFAULT '',
  guests INTEGER NOT NULL CHECK (guests >= 1),
  total NUMERIC(10,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'pending', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contact messages (critical for persistence)
CREATE TABLE IF NOT EXISTS contact_messages (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) DEFAULT '',
  subject VARCHAR(500) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings (email);
CREATE INDEX IF NOT EXISTS idx_bookings_activity ON bookings (activity_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_email ON contact_messages (email);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_events_date ON calendar_events (date);
CREATE INDEX IF NOT EXISTS idx_calendar_events_month_year ON calendar_events (month, year);
CREATE INDEX IF NOT EXISTS idx_activities_category ON activities (category);
CREATE INDEX IF NOT EXISTS idx_activities_difficulty ON activities (difficulty);
CREATE INDEX IF NOT EXISTS idx_activities_popular ON activities (popular) WHERE popular = TRUE;

-- Sequence for booking IDs
CREATE SEQUENCE IF NOT EXISTS booking_id_seq START WITH 1;
CREATE SEQUENCE IF NOT EXISTS contact_id_seq START WITH 1;
