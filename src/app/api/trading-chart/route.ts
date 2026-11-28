import { NextRequest, NextResponse } from 'next/server';
import { evaluateSmcSignals, syncSmcVirtualLedger } from '@/lib/smcLedger';

export const dynamic = 'force-dynamic';

const YAHOO_HOSTS = [
  'https://query1.finance.yahoo.com/v8/finance/chart',
  'https://query2.finance.yahoo.com/v8/finance/chart',
];
const TIMEOUT_MS = 10_000;
const CACHE_TTL_MS = 60_000;

interface SymbolConfig {
  id: string;
  label: string;
  yahooTicker: string;
  decimals: number;
  unitPrefix: string;
}

const SYMBOLS: Record<string, SymbolConfig> = {
  XAUUSD: { id: 'XAUUSD', label: 'Gold / XAUUSD', yahooTicker: 'GC=F', decimals: 2, unitPrefix: '$' },
  BTCUSD: { id: 'BTCUSD', label: 'Bitcoin / USD', yahooTicker: 'BTC-USD', decimals: 2, unitPrefix: '$' },
  EURUSD: { id: 'EURUSD', label: 'Euro / US Dollar', yahooTicker: 'EURUSD=X', decimals: 4, unitPrefix: '' },
  WTI: { id: 'WTI', label: 'WTI Crude Oil', yahooTicker: 'CL=F', decimals: 2, unitPrefix: '$' },
  IHSG: { id: 'IHSG', label: 'IDX Composite', yahooTicker: '^JKSE', decimals: 2, unitPrefix: '' },
};

const TF_CONFIG: Record<string, { interval: string; range: string; aggHours?: number }> = {
  M5: { interval: '5m', range: '5d' },
  M15: { interval: '15m', range: '5d' },
  H1: { interval: '60m', range: '1mo' },
  H4: { interval: '60m', range: '3mo', aggHours: 4 },
  D1: { interval: '1d', range: '1y' },
};

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface LinePoint {
  time: number;
  value: number;
}

function aggregateCandles(candles: Candle[], hours: number): Candle[] {
  const bucketSec = hours * 3600;
  const map = new Map<number, Candle>();
  for (const c of candles) {
    const b = Math.floor(c.time / bucketSec) * bucketSec;
    const cur = map.get(b);
    if (!cur) {
      map.set(b, { ...c, time: b });
    } else {
      cur.high = Math.max(cur.high, c.high);
      cur.low = Math.min(cur.low, c.low);
      cur.close = c.close;
      cur.volume += c.volume;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

function calcEMA(candles: Candle[], period: number): LinePoint[] {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += candles[i].close;
  let ema = sum / period;
  const out: LinePoint[] = [{ time: candles[period - 1].time, value: ema }];
  for (let i = period; i < candles.length; i += 1) {
    ema = candles[i].close * k + ema * (1 - k);
    out.push({ time: candles[i].time, value: ema });
  }
  return out;
}

function calcRSI(candles: Candle[], period = 14): number | null {
  if (candles.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i += 1) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < candles.length; i += 1) {
    const diff = candles[i].close - candles[i - 1].close;
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function analyzeTrend(candles: Candle[], ema20: LinePoint[], ema50: LinePoint[], rsi: number | null): 'BULLISH' | 'BEARISH' | 'SIDEWAYS' {
  if (candles.length < 2) return 'SIDEWAYS';
  const lastClose = candles[candles.length - 1].close;
  const lastE20 = ema20.length ? ema20[ema20.length - 1].value : lastClose;
  const lastE50 = ema50.length ? ema50[ema50.length - 1].value : lastClose;

  if (lastClose > lastE20 && lastE20 > lastE50 && (rsi === null || rsi >= 48)) return 'BULLISH';
  if (lastClose < lastE20 && lastE20 < lastE50 && (rsi === null || rsi <= 52)) return 'BEARISH';
  return 'SIDEWAYS';
}

function findZones(candles: Candle[]) {
  const recent = candles.slice(-60);
  if (recent.length < 10) return { resistance: null, support: null };
  const last = recent[recent.length - 1].close;
  const highs = recent.map((c) => c.high).filter((h) => h > last);
  const lows = recent.map((c) => c.low).filter((l) => l < last);

  const resistance = highs.length ? Math.max(...recent.map((c) => c.high)) : null;
  const support = lows.length ? Math.min(...recent.map((c) => c.low)) : null;
  return { resistance, support };
}

async function fetchCandles(yahooTicker: string, tfKey: string) {
  const cfg = TF_CONFIG[tfKey] || TF_CONFIG.M15;
  const encoded = encodeURIComponent(yahooTicker);

  for (const host of YAHOO_HOSTS) {
    const url = `${host}/${encoded}?interval=${cfg.interval}&range=${cfg.range}`;
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 BeritaIndonesiaNews-TradingPlatform/1.0',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result) continue;

      const timestamps: number[] = result.timestamp || [];
      const quote = result.indicators?.quote?.[0] || {};
      let candles: Candle[] = [];

      for (let i = 0; i < timestamps.length; i += 1) {
        const open = Number(quote.open?.[i]);
        const high = Number(quote.high?.[i]);
        const low = Number(quote.low?.[i]);
        const close = Number(quote.close?.[i]);
        const volume = Number(quote.volume?.[i] || 0);
        if (![open, high, low, close].every(Number.isFinite)) continue;
        if (open <= 0 || high <= 0 || low <= 0 || close <= 0) continue;
        if (high < Math.max(open, close) || low > Math.min(open, close)) continue;
        candles.push({
          time: timestamps[i],
          open,
          high,
          low,
          close,
          volume: Number.isFinite(volume) ? volume : 0,
        });
      }

      candles.sort((a, b) => a.time - b.time);
      // Deduplicate by timestamp
      const dedup = new Map<number, Candle>();
      for (const c of candles) dedup.set(c.time, c);
      candles = Array.from(dedup.values());

      if (cfg.aggHours) {
        candles = aggregateCandles(candles, cfg.aggHours);
      }

      const meta = result.meta || {};
      const regularPrice = Number.isFinite(Number(meta.regularMarketPrice)) && Number(meta.regularMarketPrice) > 0
        ? Number(meta.regularMarketPrice)
        : candles.length
          ? candles[candles.length - 1].close
          : null;
      const prevClose = Number.isFinite(Number(meta.previousClose)) && Number(meta.previousClose) > 0
        ? Number(meta.previousClose)
        : Number.isFinite(Number(meta.chartPreviousClose)) && Number(meta.chartPreviousClose) > 0
          ? Number(meta.chartPreviousClose)
          : candles.length >= 2
            ? candles[0].open
            : null;
      const marketState = String(meta.marketState || '').toUpperCase();
      const marketTimeMs = meta.regularMarketTime ? Number(meta.regularMarketTime) * 1000 : null;
      const status = marketState === 'REGULAR' && marketTimeMs && Date.now() - marketTimeMs < 15 * 60 * 1000
        ? 'LIVE'
        : 'DELAYED';

      return { candles, regularPrice, prevClose, status };
    } catch {
      // try next host
    }
  }
  return null;
}

const cache = new Map<string, { expiresAt: number; payload: unknown }>();

export async function GET(req: NextRequest) {
  const rawSym = (req.nextUrl.searchParams.get('symbol') || 'XAUUSD').toUpperCase();
  const rawTf = (req.nextUrl.searchParams.get('tf') || 'M15').toUpperCase();
  const sym = SYMBOLS[rawSym] || SYMBOLS.XAUUSD;
  const tf = TF_CONFIG[rawTf] ? rawTf : 'M15';

  const cacheKey = `${sym.id}:${tf}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return NextResponse.json(hit.payload);
  }

  const mtfKeys = ['D1', 'H4', 'H1', 'M15', 'M5'] as const;
  const mainPromise = fetchCandles(sym.yahooTicker, tf);
  const mtfPromises = mtfKeys.map((k) => (k === tf ? mainPromise : fetchCandles(sym.yahooTicker, k)));

  const [mainData, ...mtfResults] = await Promise.all([mainPromise, ...mtfPromises]);

  if (!mainData || mainData.candles.length === 0) {
    return NextResponse.json(
      { ok: false, error: `Data pasar untuk ${sym.id} belum tersedia.` },
      { status: 503 }
    );
  }

  const candles = mainData.candles.slice(-180);
  const ema20 = calcEMA(candles, 20);
  const ema50 = calcEMA(candles, 50);
  const ema200 = calcEMA(candles, 200);
  const rsi = calcRSI(candles, 14);
  const trend = analyzeTrend(candles, ema20, ema50, rsi);
  const zones = findZones(candles);

  const latest = mainData.regularPrice ?? candles[candles.length - 1].close;
  const prev = mainData.prevClose;
  const change = prev !== null ? latest - prev : null;
  const changePercent = prev !== null && prev !== 0 && change !== null ? (change / prev) * 100 : null;

  const mtf = mtfKeys.map((k, idx) => {
    const res = mtfResults[idx];
    if (!res || res.candles.length === 0) {
      return { tf: k, trend: 'SIDEWAYS' as const, rsi: null };
    }
    const c = res.candles.slice(-120);
    const e20 = calcEMA(c, 20);
    const e50 = calcEMA(c, 50);
    const r = calcRSI(c, 14);
    const t = analyzeTrend(c, e20, e50, r);
    return { tf: k, trend: t, rsi: r !== null ? Number(r.toFixed(1)) : null };
  });

  const smc = evaluateSmcSignals(candles, mtf);
  let ledger = null;
  try {
    ledger = await syncSmcVirtualLedger(sym.id, tf, candles, smc.recentSignals);
  } catch (err) {
    console.error('SMC Virtual Ledger sync error:', err);
  }

  const payload = {
    ok: true,
    symbol: sym.id,
    label: sym.label,
    decimals: sym.decimals,
    unitPrefix: sym.unitPrefix,
    tf,
    status: mainData.status,
    latest,
    change,
    changePercent,
    candles,
    ema20,
    ema50,
    ema200,
    rsi: rsi !== null ? Number(rsi.toFixed(1)) : null,
    trend,
    zones,
    mtf,
    smc,
    ledger,
    generatedAt: new Date().toISOString(),
  };

  cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
  return NextResponse.json(payload);
}
