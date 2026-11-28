/**
 * /api/market-relay/ingest
 * Cloud ingest endpoint: receives MT5 tick + OHLC snapshots pushed from LocalRouterServer.
 *
 * Security:
 *  - Authorization: Bearer <MARKET_RELAY_SECRET>
 *  - Symbol whitelist
 *  - OHLC sanity check
 *  - No credentials or broker data exposed in responses
 */
import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';

const ALLOWED_SYMBOLS = ['XAUUSD', 'BTCUSDT', 'ETHUSDT', 'EURUSD', 'GBPUSD', 'US30', 'USOIL'];
const ALLOWED_TF = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1'];
const MAX_CANDLES_PER_PUSH = 2500;
const MAX_TICKS_PER_PUSH = 20;

function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL not configured');
  return neon(url);
}

function canonicalSymbol(s: string): string | null {
  const up = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return ALLOWED_SYMBOLS.includes(up) ? up : null;
}

function validateCandle(c: Record<string, unknown>): boolean {
  if (!c || typeof c !== 'object') return false;
  const { open, high, low, close } = c as Record<string, number>;
  if (![open, high, low, close].every(v => typeof v === 'number' && Number.isFinite(v) && v > 0)) return false;
  if (high < Math.max(open, close)) return false;
  if (low > Math.min(open, close)) return false;
  return true;
}

export async function POST(req: NextRequest) {
  // ── Auth ────────────────────────────────────────────────────────────────
  const relaySecret = process.env.MARKET_RELAY_SECRET;
  if (!relaySecret) {
    return NextResponse.json({ ok: false, error: 'Relay not configured' }, { status: 503 });
  }
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (token !== relaySecret) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  // ── Parse body ──────────────────────────────────────────────────────────
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const ticks: unknown[] = Array.isArray(body.ticks) ? body.ticks.slice(0, MAX_TICKS_PER_PUSH) : [];
  const candles: unknown[] = Array.isArray(body.candles) ? body.candles.slice(0, MAX_CANDLES_PER_PUSH) : [];
  const pushSeq: string = typeof body.pushSeq === 'string' ? body.pushSeq : new Date().toISOString();

  if (ticks.length === 0 && candles.length === 0) {
    return NextResponse.json({ ok: false, error: 'Empty payload' }, { status: 400 });
  }

  const sql = getDb();
  const now = new Date().toISOString();
  let ticksWritten = 0;
  let candlesWritten = 0;
  let ticksRejected = 0;
  let candlesRejected = 0;

  // ── Upsert ticks ────────────────────────────────────────────────────────
  for (const raw of ticks) {
    const t = raw as Record<string, unknown>;
    const symbol = canonicalSymbol(String(t.symbol || ''));
    if (!symbol) { ticksRejected++; continue; }
    const bid = Number(t.bid);
    const ask = Number(t.ask);
    if (!Number.isFinite(bid) || !Number.isFinite(ask) || ask < bid || bid <= 0) { ticksRejected++; continue; }
    const lastPrice = Number.isFinite(Number(t.last_price)) ? Number(t.last_price) : (bid + ask) / 2;
    const tickTime = typeof t.tick_time === 'string' ? t.tick_time : now;

    try {
      await sql`
        INSERT INTO mt5_tick_snapshot (symbol, bid, ask, last_price, source, tick_time, received_at, updated_at)
        VALUES (${symbol}, ${bid}, ${ask}, ${lastPrice}, ${'MT5_LOCAL_BRIDGE'}, ${tickTime}, ${now}, ${now})
        ON CONFLICT (symbol) DO UPDATE SET
          bid         = EXCLUDED.bid,
          ask         = EXCLUDED.ask,
          last_price  = EXCLUDED.last_price,
          source      = EXCLUDED.source,
          tick_time   = EXCLUDED.tick_time,
          received_at = EXCLUDED.received_at,
          updated_at  = EXCLUDED.updated_at
      `;
      ticksWritten++;
    } catch {
      ticksRejected++;
    }
  }

  // ── Upsert candles ───────────────────────────────────────────────────────
  for (const raw of candles) {
    const c = raw as Record<string, unknown>;
    const symbol = canonicalSymbol(String(c.symbol || ''));
    const tf = String(c.timeframe || '').toUpperCase();
    if (!symbol || !ALLOWED_TF.includes(tf)) { candlesRejected++; continue; }
    if (!validateCandle(c as Record<string, unknown>)) { candlesRejected++; continue; }

    const open = Number(c.open);
    const high = Number(c.high);
    const low = Number(c.low);
    const close = Number(c.close);
    const volume = Number.isFinite(Number(c.volume)) ? Math.round(Number(c.volume)) : 0;
    const isSimulated = Boolean(c.is_simulated);

    // Parse candle_time — accept ISO string or unix epoch (sec or ms)
    let candleTime: string;
    if (typeof c.candle_time === 'string') {
      candleTime = c.candle_time;
    } else {
      const rawTs = Number(c.candle_time || c.timestamp || 0);
      const ms = rawTs < 1e12 ? rawTs * 1000 : rawTs;
      candleTime = new Date(ms).toISOString();
    }

    try {
      await sql`
        INSERT INTO mt5_ohlc_snapshot (symbol, timeframe, candle_time, open, high, low, close, volume, source, is_simulated, received_at)
        VALUES (${symbol}, ${tf}, ${candleTime}, ${open}, ${high}, ${low}, ${close}, ${volume}, ${'MT5_LOCAL_BRIDGE'}, ${isSimulated}, ${now})
        ON CONFLICT (symbol, timeframe, candle_time) DO UPDATE SET
          open        = EXCLUDED.open,
          high        = EXCLUDED.high,
          low         = EXCLUDED.low,
          close       = EXCLUDED.close,
          volume      = EXCLUDED.volume,
          source      = EXCLUDED.source,
          is_simulated = EXCLUDED.is_simulated,
          received_at = EXCLUDED.received_at
      `;
      candlesWritten++;
    } catch {
      candlesRejected++;
    }
  }

  return NextResponse.json({
    ok: true,
    pushSeq,
    ticksWritten,
    candlesWritten,
    ticksRejected,
    candlesRejected,
    receivedAt: now,
  });
}
