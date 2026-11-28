'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import { Maximize2, RefreshCw, Activity } from 'lucide-react';

interface Candle {
  time: number;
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

interface MtfItem {
  tf: string;
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  rsi: number | null;
}

interface SmcSignalEvent {
  id: string;
  time: number;
  direction: 'BUY' | 'SELL';
  action: 'ACTIVE' | 'REJECT';
  stage: 'ENTRY' | 'WATCH';
  price: number;
  score: number;
  reason: string;
}

interface VirtualTradeRow {
  id: number;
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

interface LedgerData {
  summary: {
    totalTrades: number;
    wins: number;
    losses: number;
    openCount: number;
    winRate: number | null;
    profitFactor: number | null;
    netProfitUsd: number;
    avgWinUsd: number | null;
    avgLossUsd: number | null;
    maxDrawdownUsd: number;
    avgRR: string;
    tpPips: number;
    slPips: number;
    buyStats: { count: number; winRate: number | null; netUsd: number };
    sellStats: { count: number; winRate: number | null; netUsd: number };
  };
  trades: VirtualTradeRow[];
}

interface ChartPayload {
  ok: boolean;
  symbol: string;
  label: string;
  decimals: number;
  unitPrefix: string;
  tf: string;
  status: 'LIVE' | 'DELAYED';
  dataSource?: 'MT5_ULTIMATEAI' | 'YAHOO_FINANCE';
  dataReceivedAt?: string | null;
  latest: number;
  change: number | null;
  changePercent: number | null;
  candles: Candle[];
  ema20: LinePoint[];
  ema50: LinePoint[];
  ema200: LinePoint[];
  rsi: number | null;
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  zones: { resistance: number | null; support: number | null };
  mtf: MtfItem[];
  smc?: {
    status: 'BUY' | 'SELL' | 'WAIT';
    message: string;
    recentSignals: SmcSignalEvent[];
  };
  ledger?: LedgerData | null;
  generatedAt: string;
}

const SYMBOLS = ['XAUUSD', 'BTCUSD', 'EURUSD', 'WTI', 'IHSG'] as const;
const TIMEFRAMES = ['M5', 'M15', 'H1', 'H4', 'D1'] as const;

interface TradingTerminalWidgetProps {
  compact?: boolean;
}

export default function TradingTerminalWidget({ compact = false }: TradingTerminalWidgetProps) {
  const [symbol, setSymbol] = useState<(typeof SYMBOLS)[number]>('XAUUSD');
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>('M15');
  const [chartMode, setChartMode] = useState<'candles' | 'line'>('candles');
  const [showZones, setShowZones] = useState<boolean>(true);
  const [data, setData] = useState<ChartPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [dirFilter, setDirFilter] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'WIN' | 'LOSS'>('ALL');

  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<IChartApi | null>(null);

  const loadData = useCallback(async (sym: string, timeframe: string, signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/trading-chart?symbol=${encodeURIComponent(sym)}&tf=${encodeURIComponent(timeframe)}`, {
        signal,
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setError(json?.error || 'Gagal memuat chart.');
        return;
      }
      setData(json);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setError('Koneksi data pasar terganggu.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(symbol, tf, controller.signal);
    const timer = setInterval(() => loadData(symbol, tf), 60_000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [symbol, tf, loadData]);

  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || !data || !data.candles.length) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.remove();
      chartInstanceRef.current = null;
    }

    const height = compact ? 390 : 540;
    const chart = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#060d18' },
        textColor: '#94a3b8',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.08)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.08)' },
      },
      crosshair: {
        vertLine: { color: 'rgba(251, 191, 36, 0.4)', width: 1, style: LineStyle.Dashed },
        horzLine: { color: 'rgba(251, 191, 36, 0.4)', width: 1, style: LineStyle.Dashed },
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.08)',
      },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.08)',
        timeVisible: tf !== 'D1',
        secondsVisible: false,
      },
    });
    chartInstanceRef.current = chart;

    const mainSeries =
      chartMode === 'candles'
        ? chart.addSeries(CandlestickSeries, {
            upColor: '#10b981',
            downColor: '#ef4444',
            borderUpColor: '#10b981',
            borderDownColor: '#ef4444',
            wickUpColor: '#10b981',
            wickDownColor: '#ef4444',
          })
        : chart.addSeries(LineSeries, {
            color: '#fbbf24',
            lineWidth: 2,
          });

    if (chartMode === 'candles') {
      mainSeries.setData(
        data.candles.map((c) => ({
          time: c.time as UTCTimestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );
    } else {
      mainSeries.setData(
        data.candles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.close,
        }))
      );
    }

    if (showZones) {
      if (data.zones.resistance !== null) {
        mainSeries.createPriceLine({
          price: data.zones.resistance,
          color: '#ef4444',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'SUPPLY / RES',
        });
      }
      if (data.zones.support !== null) {
        mainSeries.createPriceLine({
          price: data.zones.support,
          color: '#10b981',
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'DEMAND / SUP',
        });
      }
    }

    if (data.ema20.length) {
      const ema20Series = chart.addSeries(LineSeries, {
        color: '#38bdf8',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ema20Series.setData(data.ema20.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    }

    if (data.ema50.length) {
      const ema50Series = chart.addSeries(LineSeries, {
        color: '#fbbf24',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ema50Series.setData(data.ema50.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    }

    if (data.ema200.length) {
      const ema200Series = chart.addSeries(LineSeries, {
        color: '#a855f7',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      ema200Series.setData(data.ema200.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    }

    const volSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });
    volSeries.setData(
      data.candles.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(16, 185, 129, 0.32)' : 'rgba(239, 68, 68, 0.32)',
      }))
    );

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (container && chartInstanceRef.current) {
        chartInstanceRef.current.applyOptions({ width: container.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartInstanceRef.current = null;
    };
  }, [data, chartMode, showZones, compact, tf]);

  const fmt = (val: number | null | undefined) => {
    if (val === null || val === undefined || !Number.isFinite(val) || !data) return '—';
    return `${data.unitPrefix}${val.toLocaleString('en-US', {
      minimumFractionDigits: data.decimals,
      maximumFractionDigits: data.decimals,
    })}`;
  };

  const isUp = (data?.change ?? 0) >= 0;
  const trendBadge = (t: 'BULLISH' | 'BEARISH' | 'SIDEWAYS') =>
    t === 'BULLISH'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : t === 'BEARISH'
        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
        : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const bullishCount = data?.mtf.filter((m) => m.trend === 'BULLISH').length ?? 0;
  const bearishCount = data?.mtf.filter((m) => m.trend === 'BEARISH').length ?? 0;

  return (
    <section className="rounded-xl overflow-hidden border border-amber-500/30 bg-[#060d18] text-slate-200 shadow-lg">
      {/* Top Toolbar */}
      <div className="bg-[#091221] border-b border-slate-800 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-black tracking-wider uppercase text-amber-400">
              Platform Trader
            </span>
          </div>

          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value as (typeof SYMBOLS)[number])}
            className="bg-slate-900 border border-slate-700 text-cyan-300 font-black text-xs rounded px-2.5 py-1 focus:outline-none focus:border-amber-400"
          >
            {SYMBOLS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {data && (
            <div className="flex items-baseline gap-2">
              <span className="text-base sm:text-lg font-black font-mono text-white">
                {fmt(data.latest)}
              </span>
              {data.change !== null && data.changePercent !== null && (
                <span className={`text-xs font-bold font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isUp ? '+' : ''}
                  {data.change.toFixed(data.decimals)} ({isUp ? '+' : ''}
                  {data.changePercent.toFixed(2)}%)
                </span>
              )}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  data.status === 'LIVE'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {data.status}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center bg-slate-900 rounded p-0.5 border border-slate-800">
            {TIMEFRAMES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTf(item)}
                className={`px-2 py-1 text-[11px] font-bold rounded transition-colors ${
                  tf === item
                    ? 'bg-amber-400 text-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setChartMode((m) => (m === 'candles' ? 'line' : 'candles'))}
            className="px-2.5 py-1 text-[11px] font-bold rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400"
          >
            {chartMode === 'candles' ? 'Candles' : 'Line'}
          </button>

          <button
            type="button"
            onClick={() => setShowZones((z) => !z)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded border transition-colors ${
              showZones
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            S&D
          </button>

          <button
            type="button"
            onClick={() => loadData(symbol, tf)}
            title="Refresh"
            className="p-1.5 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:text-amber-400"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {compact && (
            <Link
              href="/platform-trader"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded bg-amber-400 text-black hover:bg-amber-300 transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">Layar Penuh</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Content: Chart + Technical Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Chart */}
        <div className="lg:col-span-9 border-b lg:border-b-0 lg:border-r border-slate-800 relative">
          <div className="px-3 py-1.5 bg-[#070f1d] border-b border-slate-800/80 flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <span className="font-bold text-slate-300">
              {data?.label || symbol} · {tf}
            </span>
            <span className="text-sky-400">EMA 20</span>
            <span className="text-amber-400">EMA 50</span>
            <span className="text-purple-400">EMA 200</span>
            {data?.zones.resistance && (
              <span className="text-rose-400">Res: {fmt(data.zones.resistance)}</span>
            )}
            {data?.zones.support && (
              <span className="text-emerald-400">Sup: {fmt(data.zones.support)}</span>
            )}
          </div>

          {error ? (
            <div className="h-[390px] flex items-center justify-center text-sm text-rose-400 p-6">
              {error}
            </div>
          ) : (
            <div ref={chartContainerRef} className="w-full" />
          )}
        </div>

        {/* Right: SMC v2, Sinyal Terakhir & Analisis Multi-Timeframe */}
        <div className="lg:col-span-3 bg-[#08101e] p-3 space-y-3 max-h-[580px] overflow-y-auto no-scrollbar">
          {/* Card 1: SMC v2 Status */}
          <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-white">
                SMC v2 - {symbol}
              </span>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                  data?.smc?.status === 'BUY'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : data?.smc?.status === 'SELL'
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {data?.smc?.status || 'WAIT'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
              {data?.smc?.message || 'Memindai struktur pasar...'}
            </p>
            <div className="text-[10px] text-slate-500 mt-1.5 font-mono">
              Data: {data?.status === 'LIVE' ? 'FRESH' : 'DELAYED'} · TP {data?.ledger?.summary.tpPips ?? 20} pips
            </div>
          </div>

          {/* Card 2: Sinyal Terakhir */}
          <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-black text-white">
                Sinyal Terakhir - {symbol}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                {tf} · {data?.smc?.recentSignals.length ?? 0} sinyal
              </span>
            </div>
            <div className="space-y-2">
              {(data?.smc?.recentSignals || []).length === 0 ? (
                <div className="text-[11px] text-slate-500 py-2 text-center border border-dashed border-slate-800 rounded">
                  Belum ada sweep SMC terdeteksi pada window ini.
                </div>
              ) : (
                (data?.smc?.recentSignals || []).map((sig) => {
                  const timeStr = new Date(sig.time * 1000).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Jakarta',
                  });
                  return (
                    <div
                      key={sig.id}
                      className={`bg-[#070f1c] border border-slate-800/90 border-l-2 ${
                        sig.action === 'ACTIVE'
                          ? sig.direction === 'BUY'
                            ? 'border-l-emerald-400'
                            : 'border-l-rose-400'
                          : 'border-l-amber-400'
                      } rounded p-2`}
                    >
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono text-slate-400">{timeStr}</span>
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                              sig.direction === 'BUY'
                                ? 'bg-emerald-500 text-black'
                                : 'bg-rose-500 text-white'
                            }`}
                          >
                            {sig.direction}
                          </span>
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                              sig.action === 'ACTIVE'
                                ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-rose-500/80 text-white'
                            }`}
                          >
                            {sig.action}
                          </span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-black">
                            {sig.stage}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-white">
                          <span>{fmt(sig.price)}</span>
                          <span className="text-amber-400 text-[10px]">{sig.score}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1.5 leading-snug">
                        {sig.reason}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Card 3: Analisis Multi-Timeframe */}
          <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Analisis Multi-Timeframe
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-400">
                {bullishCount >= bearishCount ? `${bullishCount}/5 BULL` : `${bearishCount}/5 BEAR`}
              </span>
            </div>
            <div className="space-y-1.5">
              {(data?.mtf || []).map((item) => (
                <button
                  key={item.tf}
                  type="button"
                  onClick={() => setTf(item.tf as (typeof TIMEFRAMES)[number])}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border text-left transition-colors ${
                    tf === item.tf
                      ? 'bg-slate-800/90 border-amber-400/50'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black font-mono text-amber-400 w-7">
                      {item.tf}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${trendBadge(item.trend)}`}>
                      {item.trend}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-300">
                    RSI {item.rsi !== null ? item.rsi.toFixed(1) : '—'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Virtual Ledger Performance & Automated SMC Trade Table (Target TP 20 Pips) */}
      {(() => {
        const ledger = data?.ledger;
        const sum = ledger?.summary;
        const filteredTrades = (ledger?.trades || []).filter((t) => {
          if (dirFilter !== 'ALL' && t.direction !== dirFilter) return false;
          if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
          return true;
        });

        const fmtUsd = (val: number | null | undefined) => {
          if (val === null || val === undefined || !Number.isFinite(val)) return 'N/A';
          const sign = val < 0 ? '-' : val > 0 ? '+' : '';
          return `${sign}$${Math.abs(val).toFixed(2)}`;
        };

        return (
          <div className="bg-[#070f1c] border-t border-slate-800 p-4 space-y-3">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-black tracking-wide uppercase text-white">
                  JINI TRADE PERFORMANCE (VIRTUAL LEDGER - Asia/Jakarta)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Transaksi otomatis tercatat setiap sinyal SMC aktif ·{' '}
                  <span className="text-amber-400 font-semibold">
                    Target TP hanya {sum?.tpPips ?? 20} pips · SL {sum?.slPips ?? 13} pips (R:R {sum?.avgRR ?? '1:1.54'})
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {(['ALL', 'BUY', 'SELL'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDirFilter(d)}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      dirFilter === d
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {d === 'ALL' ? 'Semua' : d}
                  </button>
                ))}
                <span className="text-slate-700">|</span>
                {(['ALL', 'OPEN', 'WIN', 'LOSS'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      statusFilter === st
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* 8 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">WIN RATE</div>
                <div className="text-sm font-black font-mono text-white mt-0.5">
                  {sum?.winRate !== null && sum?.winRate !== undefined ? `${sum.winRate.toFixed(1)}%` : 'N/A'}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">PROFIT FACTOR</div>
                <div className="text-sm font-black font-mono text-sky-400 mt-0.5">
                  {sum?.profitFactor !== null && sum?.profitFactor !== undefined ? sum.profitFactor.toFixed(2) : 'N/A'}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">TOTAL TRADE</div>
                <div className="text-sm font-black font-mono text-white mt-0.5">
                  {sum?.totalTrades ?? 0}
                </div>
                <div className="text-[9px] text-slate-400 font-mono">
                  W:{sum?.wins ?? 0} · L:{sum?.losses ?? 0}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">NET PROFIT</div>
                <div
                  className={`text-sm font-black font-mono mt-0.5 ${
                    (sum?.netProfitUsd ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {sum ? fmtUsd(sum.netProfitUsd) : '$0.00'}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">AVERAGE WIN</div>
                <div className="text-sm font-black font-mono text-emerald-400 mt-0.5">
                  {fmtUsd(sum?.avgWinUsd)}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">AVERAGE LOSS</div>
                <div className="text-sm font-black font-mono text-rose-400 mt-0.5">
                  {fmtUsd(sum?.avgLossUsd)}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">MAX DRAWDOWN</div>
                <div className="text-sm font-black font-mono text-amber-400 mt-0.5">
                  ${(sum?.maxDrawdownUsd ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="bg-[#0b1526] border border-slate-800 rounded-lg p-2.5">
                <div className="text-[9px] font-bold uppercase text-slate-400">AVG R:R</div>
                <div className="text-sm font-black font-mono text-purple-400 mt-0.5">
                  {sum?.avgRR ?? '1:1.54'}
                </div>
              </div>
            </div>

            {/* BUY / SELL + Open Positions Bar */}
            <div className="bg-[#0b1526] border border-slate-800 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  <strong className="text-emerald-400">BUY:</strong> {sum?.buyStats.count ?? 0} trade · WR{' '}
                  {sum?.buyStats.winRate !== null && sum?.buyStats.winRate !== undefined
                    ? `${sum.buyStats.winRate.toFixed(0)}%`
                    : 'N/A'}{' '}
                  · Net {fmtUsd(sum?.buyStats.netUsd ?? 0)}
                </span>
                <span>
                  <strong className="text-rose-400">SELL:</strong> {sum?.sellStats.count ?? 0} trade · WR{' '}
                  {sum?.sellStats.winRate !== null && sum?.sellStats.winRate !== undefined
                    ? `${sum.sellStats.winRate.toFixed(0)}%`
                    : 'N/A'}{' '}
                  · Net {fmtUsd(sum?.sellStats.netUsd ?? 0)}
                </span>
              </div>
              <span className="text-slate-400">
                Posisi Terbuka: <strong className="text-amber-400">{sum?.openCount ?? 0}</strong>
              </span>
            </div>

            {/* Trade Table */}
            <div className="overflow-x-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[#0b1526] text-slate-400 uppercase font-bold border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-2">Waktu (WIB)</th>
                    <th className="px-3 py-2">Pair / TF</th>
                    <th className="px-3 py-2">Arah</th>
                    <th className="px-3 py-2 text-right">Entry</th>
                    <th className="px-3 py-2 text-right">TP (20 Pips)</th>
                    <th className="px-3 py-2 text-right">SL (13 Pips)</th>
                    <th className="px-3 py-2 text-center">Status</th>
                    <th className="px-3 py-2 text-right">PnL</th>
                    <th className="px-3 py-2">Alasan SMC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-[#060d18]">
                  {filteredTrades.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-6 text-center text-slate-500">
                        Belum ada transaksi otomatis tercatat. Transaksi akan otomatis masuk saat sinyal SMC aktif.
                      </td>
                    </tr>
                  ) : (
                    filteredTrades.map((t) => {
                      const timeWib = new Date(t.opened_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Asia/Jakarta',
                      });
                      const dec = t.symbol === 'EURUSD' ? 4 : 2;
                      return (
                        <tr key={t.id} className="hover:bg-slate-900/50">
                          <td className="px-3 py-2 font-mono text-slate-300 whitespace-nowrap">{timeWib}</td>
                          <td className="px-3 py-2 font-bold text-amber-400 whitespace-nowrap">
                            {t.symbol} · {t.timeframe}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                t.direction === 'BUY'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-rose-500/20 text-rose-400'
                              }`}
                            >
                              {t.direction}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-white whitespace-nowrap">
                            {t.entry_price.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-emerald-400 whitespace-nowrap">
                            {t.tp_price.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-rose-400 whitespace-nowrap">
                            {t.sl_price.toFixed(dec)}
                          </td>
                          <td className="px-3 py-2 text-center whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                t.status === 'WIN'
                                  ? 'bg-emerald-500 text-black'
                                  : t.status === 'LOSS'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-mono font-bold whitespace-nowrap ${
                              t.pnl_pips === null
                                ? 'text-slate-500'
                                : t.pnl_pips >= 0
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {t.pnl_pips === null
                              ? 'Running'
                              : `${t.pnl_pips > 0 ? '+' : ''}${t.pnl_pips} pips (${fmtUsd(t.pnl_usd)})`}
                          </td>
                          <td className="px-3 py-2 text-slate-400 max-w-xs truncate" title={t.reason}>
                            {t.reason}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Bottom Disclaimer */}
      <div className="bg-[#050a12] border-t border-slate-800 px-4 py-2 text-[10px] text-amber-400/85 flex items-center justify-between gap-2">
        <span>
          BUKAN SARAN KEUANGAN — Data &amp; grafik pasar ditampilkan hanya untuk tujuan informasi dan edukasi.
        </span>
        <span className="hidden sm:inline font-mono text-slate-500">
          {data?.dataSource === 'MT5_ULTIMATEAI'
            ? `Sumber: UltimateAI MT5 · ${data.dataReceivedAt ? new Date(data.dataReceivedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Live'}`
            : 'Sumber: Yahoo Finance Public Feed (Fallback)'}
        </span>
      </div>
    </section>
  );
}
