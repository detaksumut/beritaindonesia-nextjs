import { sql } from '@/lib/db';

export interface SmcCandle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MtfSummary {
  tf: string;
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  rsi: number | null;
}

export interface SmcSignalEvent {
  id: string;
  time: number;
  direction: 'BUY' | 'SELL';
  action: 'ACTIVE' | 'REJECT';
  stage: 'ENTRY' | 'WATCH';
  price: number;
  score: number;
  reason: string;
}

export interface VirtualTradeRow {
  id: number;
  signal_key: string;
  symbol: string;
  timeframe: string;
  direction: 'BUY' | 'SELL';
  entry_price: number;
  tp_price: number;
  sl_price: number;
  tp_pips: number;
  sl_pips: number;
  status: 'OPEN' | 'WIN' | 'LOSS';
  exit_price: number | null;
  pnl_pips: number | null;
  pnl_usd: number | null;
  reason: string;
  opened_at: string;
  closed_at: string | null;
}

const PIP_SIZE: Record<string, number> = {
  XAUUSD: 0.1,
  BTCUSD: 1.0,
  EURUSD: 0.0001,
  WTI: 0.01,
  IHSG: 1.0,
};

const TP_PIPS = 20;
const SL_PIPS = 13; // R:R = 1:1.54 (>= 1:1.5)
const USD_PER_PIP_010_LOT = 1.0; // $1 per pip (0.10 lot standard equivalent)

let tableEnsured = false;

async function ensureTable() {
  if (tableEnsured) return;
  await sql`
    CREATE TABLE IF NOT EXISTS smc_virtual_trades (
      id SERIAL PRIMARY KEY,
      signal_key TEXT UNIQUE NOT NULL,
      symbol TEXT NOT NULL,
      timeframe TEXT NOT NULL,
      direction TEXT NOT NULL,
      entry_price DOUBLE PRECISION NOT NULL,
      tp_price DOUBLE PRECISION NOT NULL,
      sl_price DOUBLE PRECISION NOT NULL,
      tp_pips INTEGER NOT NULL DEFAULT 20,
      sl_pips INTEGER NOT NULL DEFAULT 13,
      status TEXT NOT NULL DEFAULT 'OPEN',
      exit_price DOUBLE PRECISION,
      pnl_pips DOUBLE PRECISION,
      pnl_usd DOUBLE PRECISION,
      reason TEXT NOT NULL,
      opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      closed_at TIMESTAMPTZ
    )
  `;
  tableEnsured = true;
}

function calcATR(candles: SmcCandle[], period = 14): number[] {
  const trs: number[] = [];
  for (let i = 0; i < candles.length; i += 1) {
    const c = candles[i];
    if (i === 0) {
      trs.push(c.high - c.low);
    } else {
      const prevClose = candles[i - 1].close;
      trs.push(Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose)));
    }
  }
  const atrs: number[] = new Array(candles.length).fill(0);
  if (candles.length < period) return atrs;
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += trs[i];
  atrs[period - 1] = sum / period;
  for (let i = period; i < candles.length; i += 1) {
    atrs[i] = (atrs[i - 1] * (period - 1) + trs[i]) / period;
  }
  return atrs;
}

export function evaluateSmcSignals(candles: SmcCandle[], mtf: MtfSummary[]) {
  if (candles.length < 20) {
    return {
      status: 'WAIT' as const,
      message: 'Data candle belum cukup untuk evaluasi SMC v2.',
      recentSignals: [] as SmcSignalEvent[],
    };
  }

  const atrs = calcATR(candles, 14);
  const d1 = mtf.find((m) => m.tf === 'D1')?.trend || 'SIDEWAYS';
  const h4 = mtf.find((m) => m.tf === 'H4')?.trend || 'SIDEWAYS';
  const h1 = mtf.find((m) => m.tf === 'H1')?.trend || 'SIDEWAYS';
  const m15 = mtf.find((m) => m.tf === 'M15')?.trend || 'SIDEWAYS';
  const mtfSummaryText = `D1 ${d1} · H4 ${h4} · H1 ${h1} · M15 ${m15}`;

  const events: SmcSignalEvent[] = [];
  const startIdx = Math.max(15, candles.length - 36);

  for (let i = startIdx; i < candles.length; i += 1) {
    const c = candles[i];
    const atr = atrs[i] || (c.high - c.low) || 1;
    const lookback = candles.slice(Math.max(0, i - 10), i);
    const prevHigh = Math.max(...lookback.map((x) => x.high));
    const prevLow = Math.min(...lookback.map((x) => x.low));

    const body = Math.abs(c.close - c.open);
    const upperWick = c.high - Math.max(c.open, c.close);
    const lowerWick = Math.min(c.open, c.close) - c.low;
    const dispAtr = body / atr;

    // Bullish sweep: sweeps below prevLow and closes back above prevLow
    const bullSweep = c.low < prevLow && c.close > prevLow && lowerWick / atr >= 0.35;
    // Bearish sweep: sweeps above prevHigh and closes back below prevHigh
    const bearSweep = c.high > prevHigh && c.close < prevHigh && upperWick / atr >= 0.35;

    if (bullSweep) {
      const wickAtr = (lowerWick / atr).toFixed(2);
      const dispStr = dispAtr.toFixed(2);
      const hasDisp = dispAtr >= 0.65 && c.close > c.open;
      const gatePass = d1 !== 'BEARISH' && (h4 === 'BULLISH' || h1 === 'BULLISH');

      if (hasDisp && gatePass) {
        events.push({
          id: `${c.time}-BUY`,
          time: c.time,
          direction: 'BUY',
          action: 'ACTIVE',
          stage: 'ENTRY',
          price: c.close,
          score: Math.min(95, Math.round(65 + dispAtr * 15)),
          reason: `SMC aktif (${mtfSummaryText}) · wick ${wickAtr} ATR · displacement ${dispStr} ATR`,
        });
      } else {
        events.push({
          id: `${c.time}-BUY`,
          time: c.time,
          direction: 'BUY',
          action: 'REJECT',
          stage: 'WATCH',
          price: c.close,
          score: Math.round(50 + dispAtr * 12),
          reason: !gatePass
            ? `ditahan gate tren: butuh D1-H4 BULLISH (${mtfSummaryText}) · wick ${wickAtr} ATR · displacement ${dispStr} ATR`
            : `sweep terdeteksi namun displacement lemah (${dispStr} ATR) · wick ${wickAtr} ATR`,
        });
      }
    } else if (bearSweep) {
      const wickAtr = (upperWick / atr).toFixed(2);
      const dispStr = dispAtr.toFixed(2);
      const hasDisp = dispAtr >= 0.65 && c.close < c.open;
      const gatePass = d1 !== 'BULLISH' && (h4 === 'BEARISH' || h1 === 'BEARISH');

      if (hasDisp && gatePass) {
        events.push({
          id: `${c.time}-SELL`,
          time: c.time,
          direction: 'SELL',
          action: 'ACTIVE',
          stage: 'ENTRY',
          price: c.close,
          score: Math.min(95, Math.round(65 + dispAtr * 15)),
          reason: `SMC aktif (${mtfSummaryText}) · wick ${wickAtr} ATR · displacement ${dispStr} ATR`,
        });
      } else {
        events.push({
          id: `${c.time}-SELL`,
          time: c.time,
          direction: 'SELL',
          action: 'REJECT',
          stage: 'WATCH',
          price: c.close,
          score: Math.round(50 + dispAtr * 12),
          reason: !gatePass
            ? `ditahan gate tren: butuh D1-H4 BEARISH (${mtfSummaryText}) · zona SUPPLY`
            : `sweep terdeteksi namun displacement lemah (${dispStr} ATR) · wick ${wickAtr} ATR`,
        });
      }
    }
  }

  const latestEvent = events[events.length - 1];
  const isLatestBarActive =
    latestEvent &&
    latestEvent.action === 'ACTIVE' &&
    latestEvent.time >= candles[candles.length - 2].time;

  const status = isLatestBarActive ? latestEvent.direction : ('WAIT' as const);
  const message = isLatestBarActive
    ? `${latestEvent.direction} aktif — Target TP ${TP_PIPS} pips`
    : latestEvent
      ? 'Sweep belum diikuti displacement terkonfirmasi'
      : 'Menunggu liquidity sweep pada zona S&D';

  return {
    status,
    message,
    recentSignals: events.slice(-4).reverse(),
  };
}

export async function syncSmcVirtualLedger(
  symbol: string,
  tf: string,
  candles: SmcCandle[],
  recentSignals: SmcSignalEvent[]
) {
  await ensureTable();
  const pip = PIP_SIZE[symbol] ?? 0.1;

  // 1. Insert any ACTIVE SMC signals from recentSignals (deduplicated by signal_key)
  const activeSignals = recentSignals.filter((s) => s.action === 'ACTIVE');
  for (const sig of activeSignals) {
    const signalKey = `${symbol}:${tf}:${sig.time}:${sig.direction}`;
    const tpDelta = TP_PIPS * pip;
    const slDelta = SL_PIPS * pip;
    const tpPrice = sig.direction === 'BUY' ? sig.price + tpDelta : sig.price - tpDelta;
    const slPrice = sig.direction === 'BUY' ? sig.price - slDelta : sig.price + slDelta;
    const openedAt = new Date(sig.time * 1000).toISOString();

    await sql`
      INSERT INTO smc_virtual_trades (
        signal_key, symbol, timeframe, direction,
        entry_price, tp_price, sl_price, tp_pips, sl_pips,
        status, reason, opened_at
      ) VALUES (
        ${signalKey}, ${symbol}, ${tf}, ${sig.direction},
        ${sig.price}, ${tpPrice}, ${slPrice}, ${TP_PIPS}, ${SL_PIPS},
        'OPEN', ${sig.reason}, ${openedAt}
      )
      ON CONFLICT (signal_key) DO NOTHING
    `;
  }

  // 2. Evaluate OPEN trades for this symbol against subsequent candles
  const openRows = (await sql`
    SELECT id, direction, entry_price, tp_price, sl_price, opened_at
    FROM smc_virtual_trades
    WHERE symbol = ${symbol} AND status = 'OPEN'
  `) as Array<{
    id: number;
    direction: 'BUY' | 'SELL';
    entry_price: number;
    tp_price: number;
    sl_price: number;
    opened_at: string;
  }>;

  for (const row of openRows) {
    const openedSec = Math.floor(new Date(row.opened_at).getTime() / 1000);
    const laterCandles = candles.filter((c) => c.time > openedSec);
    for (const c of laterCandles) {
      let outcome: 'WIN' | 'LOSS' | null = null;
      let exitPrice: number | null = null;

      if (row.direction === 'BUY') {
        if (c.low <= row.sl_price) {
          outcome = 'LOSS';
          exitPrice = row.sl_price;
        } else if (c.high >= row.tp_price) {
          outcome = 'WIN';
          exitPrice = row.tp_price;
        }
      } else {
        if (c.high >= row.sl_price) {
          outcome = 'LOSS';
          exitPrice = row.sl_price;
        } else if (c.low <= row.tp_price) {
          outcome = 'WIN';
          exitPrice = row.tp_price;
        }
      }

      if (outcome && exitPrice !== null) {
        const pnlPips = outcome === 'WIN' ? TP_PIPS : -SL_PIPS;
        const pnlUsd = pnlPips * USD_PER_PIP_010_LOT;
        const closedAt = new Date(c.time * 1000).toISOString();
        await sql`
          UPDATE smc_virtual_trades
          SET status = ${outcome},
              exit_price = ${exitPrice},
              pnl_pips = ${pnlPips},
              pnl_usd = ${pnlUsd},
              closed_at = ${closedAt}
          WHERE id = ${row.id}
        `;
        break;
      }
    }
  }

  // 3. Query all trades (latest 50) and compute Virtual Ledger stats
  const trades = (await sql`
    SELECT id, signal_key, symbol, timeframe, direction,
           entry_price, tp_price, sl_price, tp_pips, sl_pips,
           status, exit_price, pnl_pips, pnl_usd, reason, opened_at, closed_at
    FROM smc_virtual_trades
    ORDER BY opened_at DESC
    LIMIT 50
  `) as VirtualTradeRow[];

  const closed = trades.filter((t) => t.status === 'WIN' || t.status === 'LOSS');
  const openCount = trades.filter((t) => t.status === 'OPEN').length;
  const wins = closed.filter((t) => t.status === 'WIN');
  const losses = closed.filter((t) => t.status === 'LOSS');

  const grossProfit = wins.reduce((acc, t) => acc + (t.pnl_usd ?? 0), 0);
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + (t.pnl_usd ?? 0), 0));
  const netProfitUsd = grossProfit - grossLoss;
  const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : null;
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : null;
  const avgWinUsd = wins.length > 0 ? grossProfit / wins.length : null;
  const avgLossUsd = losses.length > 0 ? -(grossLoss / losses.length) : null;

  // Compute max drawdown from closed trades in chronological order
  let peak = 0;
  let equity = 0;
  let maxDrawdownUsd = 0;
  for (const t of [...closed].reverse()) {
    equity += t.pnl_usd ?? 0;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdownUsd) maxDrawdownUsd = dd;
  }

  const buyClosed = closed.filter((t) => t.direction === 'BUY');
  const sellClosed = closed.filter((t) => t.direction === 'SELL');
  const buyNet = buyClosed.reduce((a, t) => a + (t.pnl_usd ?? 0), 0);
  const sellNet = sellClosed.reduce((a, t) => a + (t.pnl_usd ?? 0), 0);
  const buyWr = buyClosed.length
    ? (buyClosed.filter((t) => t.status === 'WIN').length / buyClosed.length) * 100
    : null;
  const sellWr = sellClosed.length
    ? (sellClosed.filter((t) => t.status === 'WIN').length / sellClosed.length) * 100
    : null;

  return {
    summary: {
      totalTrades: closed.length,
      wins: wins.length,
      losses: losses.length,
      openCount,
      winRate,
      profitFactor,
      netProfitUsd,
      avgWinUsd,
      avgLossUsd,
      maxDrawdownUsd,
      avgRR: '1:1.54',
      tpPips: TP_PIPS,
      slPips: SL_PIPS,
      buyStats: { count: buyClosed.length, winRate: buyWr, netUsd: buyNet },
      sellStats: { count: sellClosed.length, winRate: sellWr, netUsd: sellNet },
    },
    trades,
  };
}
