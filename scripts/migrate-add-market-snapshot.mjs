/**
 * migrate-add-market-snapshot.mjs
 * Creates mt5_tick_snapshot and mt5_ohlc_snapshot tables in Neon PostgreSQL.
 * Run once: node scripts/migrate-add-market-snapshot.mjs
 */
import { createRequire } from 'module';
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(__dirname, '..', '.env.local') });

const require = createRequire(import.meta.url);
const { neon } = require('@neondatabase/serverless');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('[MIGRATE] ERROR: DATABASE_URL not set in .env.local');
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function migrate() {
  console.log('[MIGRATE] Starting market snapshot migration...');

  // ── mt5_tick_snapshot ─────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS mt5_tick_snapshot (
      id            SERIAL PRIMARY KEY,
      symbol        VARCHAR(20)     NOT NULL,
      bid           NUMERIC(18,5)   NOT NULL,
      ask           NUMERIC(18,5)   NOT NULL,
      spread        NUMERIC(18,5)   GENERATED ALWAYS AS (ask - bid) STORED,
      last_price    NUMERIC(18,5),
      source        VARCHAR(50)     NOT NULL DEFAULT 'MT5_LOCAL_BRIDGE',
      tick_time     TIMESTAMPTZ     NOT NULL,
      received_at   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
      CONSTRAINT uq_tick_symbol UNIQUE (symbol)
    )
  `;
  console.log('[MIGRATE] ✓ mt5_tick_snapshot created (or already exists)');

  // ── mt5_ohlc_snapshot ─────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS mt5_ohlc_snapshot (
      id            SERIAL PRIMARY KEY,
      symbol        VARCHAR(20)     NOT NULL,
      timeframe     VARCHAR(10)     NOT NULL,
      candle_time   TIMESTAMPTZ     NOT NULL,
      open          NUMERIC(18,5)   NOT NULL,
      high          NUMERIC(18,5)   NOT NULL,
      low           NUMERIC(18,5)   NOT NULL,
      close         NUMERIC(18,5)   NOT NULL,
      volume        BIGINT          NOT NULL DEFAULT 0,
      source        VARCHAR(50)     NOT NULL DEFAULT 'MT5_LOCAL_BRIDGE',
      is_simulated  BOOLEAN         NOT NULL DEFAULT FALSE,
      received_at   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
      CONSTRAINT uq_ohlc_symbol_tf_time UNIQUE (symbol, timeframe, candle_time)
    )
  `;
  console.log('[MIGRATE] ✓ mt5_ohlc_snapshot created (or already exists)');

  // ── Indexes ───────────────────────────────────────────────────────────────
  await sql`CREATE INDEX IF NOT EXISTS idx_ohlc_symbol_tf ON mt5_ohlc_snapshot (symbol, timeframe)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_ohlc_candle_time ON mt5_ohlc_snapshot (candle_time DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tick_symbol ON mt5_tick_snapshot (symbol)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tick_updated ON mt5_tick_snapshot (updated_at DESC)`;
  console.log('[MIGRATE] ✓ indexes created');

  // ── Verify ────────────────────────────────────────────────────────────────
  const tables = await sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('mt5_tick_snapshot','mt5_ohlc_snapshot')
    ORDER BY table_name
  `;
  console.log('[MIGRATE] Tables in Neon:', tables.map(r => r.table_name).join(', '));
  console.log('[MIGRATE] ✅ Migration complete.');
}

migrate().catch(err => {
  console.error('[MIGRATE] FAILED:', err.message);
  process.exit(1);
});
