import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

export const dynamic = 'force-dynamic';

const YAHOO_CHART_HOSTS = [
  'https://query1.finance.yahoo.com/v8/finance/chart',
  'https://query2.finance.yahoo.com/v8/finance/chart',
];
const FRED_CSV_URL = 'https://fred.stlouisfed.org/graph/fredgraph.csv';
const PROVIDER_TIMEOUT_MS = 10_000;
const CACHE_TTL_MS = 60_000;

interface InstrumentDef {
  id: string;
  symbol: string;
  label: string;
  unit: 'index' | 'percent' | 'usd_per_bbl' | 'usd_per_oz' | 'idr' | 'fx' | 'usd';
  provider: 'yahoo' | 'fred';
  ticker?: string;
  series?: string;
  changeUnit?: 'pp';
}

const TAB_INSTRUMENTS: Record<string, InstrumentDef[]> = {
  MAKRO: [
    { id: 'dxy', symbol: 'DXY', label: 'US Dollar Index', unit: 'index', provider: 'yahoo', ticker: 'DX-Y.NYB' },
    { id: 'us10y', symbol: 'US10Y', label: 'US 10Y Yield', unit: 'percent', provider: 'yahoo', ticker: '^TNX', changeUnit: 'pp' },
    { id: 'us10y_real', symbol: 'US10Y REAL', label: '10Y Real Yield (TIPS)', unit: 'percent', provider: 'fred', series: 'DFII10', changeUnit: 'pp' },
    { id: 'us02y', symbol: 'US02Y', label: 'US 2Y Yield', unit: 'percent', provider: 'fred', series: 'DGS2', changeUnit: 'pp' },
    { id: 'wti', symbol: 'WTI', label: 'WTI Crude Oil', unit: 'usd_per_bbl', provider: 'yahoo', ticker: 'CL=F' },
  ],
  ASIA: [
    { id: 'ihsg', symbol: 'IHSG', label: 'IDX Composite', unit: 'index', provider: 'yahoo', ticker: '^JKSE' },
    { id: 'nikkei', symbol: 'NIKKEI', label: 'Nikkei 225', unit: 'index', provider: 'yahoo', ticker: '^N225' },
    { id: 'hsi', symbol: 'HSI', label: 'Hang Seng', unit: 'index', provider: 'yahoo', ticker: '^HSI' },
    { id: 'asx200', symbol: 'ASX 200', label: 'S&P/ASX 200', unit: 'index', provider: 'yahoo', ticker: '^AXJO' },
    { id: 'shanghai', symbol: 'SHANGHAI', label: 'SSE Composite', unit: 'index', provider: 'yahoo', ticker: '000001.SS' },
  ],
  US: [
    { id: 'dow', symbol: 'DOW', label: 'Dow Jones', unit: 'index', provider: 'yahoo', ticker: '^DJI' },
    { id: 'sp500', symbol: 'S&P 500', label: 'S&P 500 Index', unit: 'index', provider: 'yahoo', ticker: '^GSPC' },
    { id: 'nasdaq', symbol: 'NASDAQ', label: 'Nasdaq Composite', unit: 'index', provider: 'yahoo', ticker: '^IXIC' },
    { id: 'russell', symbol: 'RUSSELL', label: 'Russell 2000', unit: 'index', provider: 'yahoo', ticker: '^RUT' },
    { id: 'vix', symbol: 'VIX', label: 'Volatility Index', unit: 'index', provider: 'yahoo', ticker: '^VIX' },
  ],
  OIL_GOLD: [
    { id: 'gold', symbol: 'GOLD', label: 'Gold Futures', unit: 'usd_per_oz', provider: 'yahoo', ticker: 'GC=F' },
    { id: 'silver', symbol: 'SILVER', label: 'Silver Futures', unit: 'usd_per_oz', provider: 'yahoo', ticker: 'SI=F' },
    { id: 'wti', symbol: 'WTI', label: 'WTI Crude Oil', unit: 'usd_per_bbl', provider: 'yahoo', ticker: 'CL=F' },
    { id: 'brent', symbol: 'BRENT', label: 'Brent Crude Oil', unit: 'usd_per_bbl', provider: 'yahoo', ticker: 'BZ=F' },
    { id: 'natgas', symbol: 'NAT GAS', label: 'Natural Gas', unit: 'usd', provider: 'yahoo', ticker: 'NG=F' },
  ],
  FX: [
    { id: 'usdidr', symbol: 'USD/IDR', label: 'US Dollar / Rupiah', unit: 'idr', provider: 'yahoo', ticker: 'IDR=X' },
    { id: 'eurusd', symbol: 'EUR/USD', label: 'Euro / US Dollar', unit: 'fx', provider: 'yahoo', ticker: 'EURUSD=X' },
    { id: 'gbpusd', symbol: 'GBP/USD', label: 'Pound / US Dollar', unit: 'fx', provider: 'yahoo', ticker: 'GBPUSD=X' },
    { id: 'usdjpy', symbol: 'USD/JPY', label: 'US Dollar / Yen', unit: 'index', provider: 'yahoo', ticker: 'JPY=X' },
    { id: 'audusd', symbol: 'AUD/USD', label: 'Aussie / US Dollar', unit: 'fx', provider: 'yahoo', ticker: 'AUDUSD=X' },
  ],
  CRYPTO: [
    { id: 'btc', symbol: 'BTC/USD', label: 'Bitcoin', unit: 'usd', provider: 'yahoo', ticker: 'BTC-USD' },
    { id: 'eth', symbol: 'ETH/USD', label: 'Ethereum', unit: 'usd', provider: 'yahoo', ticker: 'ETH-USD' },
    { id: 'sol', symbol: 'SOL/USD', label: 'Solana', unit: 'usd', provider: 'yahoo', ticker: 'SOL-USD' },
    { id: 'xrp', symbol: 'XRP/USD', label: 'Ripple XRP', unit: 'fx', provider: 'yahoo', ticker: 'XRP-USD' },
    { id: 'bnb', symbol: 'BNB/USD', label: 'Binance Coin', unit: 'usd', provider: 'yahoo', ticker: 'BNB-USD' },
  ],
};

interface QuoteItem {
  id: string;
  symbol: string;
  label: string;
  unit: InstrumentDef['unit'];
  changeUnit?: 'pp';
  latest: number | null;
  change: number | null;
  changePercent: number | null;
  status: 'LIVE' | 'DELAYED' | 'UNAVAILABLE';
  marketTime: string | null;
  dataSource?: 'MT5_ULTIMATEAI' | 'YAHOO_FINANCE' | 'FRED';
}

// ── Neon: check MT5 tick snapshot for supported symbols ───────────────────
const MT5_SYMBOL_MAP: Record<string, string> = {
  'GC=F': 'XAUUSD',  // Gold futures → MT5 XAUUSD
  'CL=F': 'USOIL',   // WTI crude → MT5 USOIL
  'BTC-USD': 'BTCUSDT',
  'ETH-USD': 'ETHUSDT',
  'EURUSD=X': 'EURUSD',
  'GBPUSD=X': 'GBPUSD',
};
const MT5_STALE_THRESHOLD_MS = 15 * 60 * 1000;

async function fetchMt5Tick(tickerYahoo: string): Promise<{ bid: number; ask: number; updatedAt: string } | null> {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return null;
  const mt5Symbol = MT5_SYMBOL_MAP[tickerYahoo];
  if (!mt5Symbol) return null;
  try {
    const sql = neon(dbUrl);
    const [row] = await sql`
      SELECT bid, ask, updated_at FROM mt5_tick_snapshot
      WHERE symbol = ${mt5Symbol} LIMIT 1
    `;
    if (!row) return null;
    const age = Date.now() - new Date(row.updated_at as string).getTime();
    if (age > MT5_STALE_THRESHOLD_MS) return null;
    return { bid: Number(row.bid), ask: Number(row.ask), updatedAt: row.updated_at as string };
  } catch {
    return null;
  }
}

const tabCache = new Map<string, { expiresAt: number; payload: { ok: true; tab: string; generatedAt: string; instruments: QuoteItem[] } }>();

async function fetchYahooQuote(def: InstrumentDef): Promise<QuoteItem> {
  const ticker = def.ticker!;
  const encoded = encodeURIComponent(ticker);

  // ── Try MT5 primary first ──────────────────────────────────────────────
  const mt5Tick = await fetchMt5Tick(ticker);
  if (mt5Tick) {
    const midPrice = (mt5Tick.bid + mt5Tick.ask) / 2;
    return {
      id: def.id,
      symbol: def.symbol,
      label: def.label,
      unit: def.unit,
      changeUnit: def.changeUnit,
      latest: midPrice,
      change: null,
      changePercent: null,
      status: 'LIVE',
      marketTime: mt5Tick.updatedAt,
      dataSource: 'MT5_ULTIMATEAI',
    };
  }

  // ── Fallback: Yahoo Finance ────────────────────────────────────────────
  for (const host of YAHOO_CHART_HOSTS) {
    const url = `${host}/${encoded}?interval=1d&range=5d`;
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 BeritaIndonesiaNews-MarketTicker/1.0',
        },
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const data = await res.json();
      const result = data?.chart?.result?.[0];
      if (!result) continue;

      const meta = result.meta || {};
      const closes: number[] = (result.indicators?.quote?.[0]?.close || [])
        .map((v: unknown) => Number(v))
        .filter((v: number) => Number.isFinite(v) && v > 0);

      const latest = Number.isFinite(Number(meta.regularMarketPrice)) && Number(meta.regularMarketPrice) > 0
        ? Number(meta.regularMarketPrice)
        : closes.length > 0
          ? closes[closes.length - 1]
          : null;

      const prevClose = Number.isFinite(Number(meta.chartPreviousClose)) && Number(meta.chartPreviousClose) > 0
        ? Number(meta.chartPreviousClose)
        : Number.isFinite(Number(meta.previousClose)) && Number(meta.previousClose) > 0
          ? Number(meta.previousClose)
          : closes.length >= 2
            ? closes[closes.length - 2]
            : null;

      // Prefer meta.previousClose when available over chartPreviousClose
      const baseline = Number.isFinite(Number(meta.previousClose)) && Number(meta.previousClose) > 0
        ? Number(meta.previousClose)
        : closes.length >= 2
          ? closes[closes.length - 2]
          : prevClose;

      if (latest === null) continue;

      const change = baseline !== null ? latest - baseline : null;
      const changePercent = baseline !== null && baseline !== 0 && change !== null
        ? (change / baseline) * 100
        : null;

      const marketState = String(meta.marketState || '').toUpperCase();
      const marketTimeMs = meta.regularMarketTime ? Number(meta.regularMarketTime) * 1000 : null;
      const isFresh = marketTimeMs ? (Date.now() - marketTimeMs) < 15 * 60 * 1000 : false;
      const status: QuoteItem['status'] = marketState === 'REGULAR' && isFresh ? 'LIVE' : 'DELAYED';

      return {
        id: def.id,
        symbol: def.symbol,
        label: def.label,
        unit: def.unit,
        changeUnit: def.changeUnit,
        latest,
        change,
        changePercent,
        status,
        marketTime: marketTimeMs ? new Date(marketTimeMs).toISOString() : null,
        dataSource: 'YAHOO_FINANCE' as const,
      };
    } catch {
      // Try next host
    }
  }

  return {
    id: def.id,
    symbol: def.symbol,
    label: def.label,
    unit: def.unit,
    changeUnit: def.changeUnit,
    latest: null,
    change: null,
    changePercent: null,
    status: 'UNAVAILABLE',
    marketTime: null,
    dataSource: 'YAHOO_FINANCE' as const,
  };
}

async function fetchFredQuote(def: InstrumentDef): Promise<QuoteItem> {
  const series = def.series!;
  const url = `${FRED_CSV_URL}?id=${encodeURIComponent(series)}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'text/csv,text/plain',
        'User-Agent': 'Mozilla/5.0 BeritaIndonesiaNews-MarketTicker/1.0',
      },
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`FRED HTTP ${res.status}`);
    const csv = await res.text();
    const lines = csv.trim().split(/\r?\n/);
    const points: { date: string; value: number }[] = [];

    for (let i = 1; i < lines.length; i += 1) {
      const [dateStr, valStr] = lines[i].split(',');
      const val = Number(valStr);
      if (dateStr && Number.isFinite(val)) {
        points.push({ date: dateStr, value: val });
      }
    }

    if (points.length === 0) throw new Error('No FRED points');
    const last = points[points.length - 1];
    const prev = points.length >= 2 ? points[points.length - 2] : null;
    const change = prev ? last.value - prev.value : null;

    return {
      id: def.id,
      symbol: def.symbol,
      label: def.label,
      unit: def.unit,
      changeUnit: def.changeUnit,
      latest: last.value,
      change,
      changePercent: null,
      status: 'DELAYED',
      marketTime: new Date(`${last.date}T00:00:00Z`).toISOString(),
    };
  } catch {
    return {
      id: def.id,
      symbol: def.symbol,
      label: def.label,
      unit: def.unit,
      changeUnit: def.changeUnit,
      latest: null,
      change: null,
      changePercent: null,
      status: 'UNAVAILABLE',
      marketTime: null,
    };
  }
}

export async function GET(req: NextRequest) {
  const rawTab = (req.nextUrl.searchParams.get('tab') || 'MAKRO').toUpperCase();
  const tab = TAB_INSTRUMENTS[rawTab] ? rawTab : 'MAKRO';

  const cached = tabCache.get(tab);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload);
  }

  const defs = TAB_INSTRUMENTS[tab];
  const instruments = await Promise.all(
    defs.map((def) => (def.provider === 'fred' ? fetchFredQuote(def) : fetchYahooQuote(def)))
  );

  const payload = {
    ok: true as const,
    tab,
    generatedAt: new Date().toISOString(),
    instruments,
  };

  tabCache.set(tab, { expiresAt: Date.now() + CACHE_TTL_MS, payload });

  return NextResponse.json(payload);
}
