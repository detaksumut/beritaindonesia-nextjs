-- ============================================================
-- Neon PostgreSQL Schema: Portal Berita
-- Reusable untuk: beritaindonesia.news, rakyatbersuara.*, mimbarrakyat.online, msri.site
-- ============================================================

CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  description TEXT,
  parent_id   INT REFERENCES categories(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id             SERIAL PRIMARY KEY,
  wp_id          INT,
  title          TEXT NOT NULL,
  slug           TEXT UNIQUE NOT NULL,
  content        TEXT,
  excerpt        TEXT,
  featured_image TEXT,
  author         TEXT DEFAULT 'Redaksi',
  status         TEXT DEFAULT 'published',
  published_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW(),
  category_id    INT REFERENCES categories(id),
  views          INT DEFAULT 0,
  tags           TEXT[]
);

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name          TEXT,
  role          TEXT DEFAULT 'editor',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_status        ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_published_at  ON posts(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_id   ON posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_slug          ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_categories_slug     ON categories(slug);
