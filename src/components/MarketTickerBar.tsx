'use client';

import { useCallback, useEffect, useState } from 'react';

interface QuoteItem {
  id: string;
  symbol: string;
  label: string;
  unit: 'index' | 'percent' | 'usd_per_bbl' | 'usd_per_oz' | 'idr' | 'fx' | 'usd';
  changeUnit?: 'pp';
  latest: number | null;
  change: number | null;
  changePercent: number | null;
  status: 'LIVE' | 'DELAYED' | 'UNAVAILABLE';
  marketTime: string | null;
}

const TABS = [
  { id: 'MAKRO', label: 'MAKRO' },
  { id: 'ASIA', label: 'ASIA' },
  { id: 'US', label: 'US' },
  { id: 'OIL_GOLD', label: 'OIL & GOLD' },
  { id: 'FX', label: 'FX' },
  { id: 'CRYPTO', label: 'CRYPTO' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function formatPrice(item: QuoteItem): string {
  if (item.latest === null || !Number.isFinite(item.latest)) return '—';
  if (item.unit === 'percent') return `${item.latest.toFixed(3)}%`;
  if (item.unit === 'usd_per_bbl' || item.unit === 'usd_per_oz' || item.unit === 'usd') {
    if (item.latest >= 1000) {
      return `$${item.latest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `$${item.latest.toFixed(2)}`;
  }
  if (item.unit === 'idr') {
    return `Rp${Math.round(item.latest).toLocaleString('id-ID')}`;
  }
  if (item.unit === 'fx') return item.latest.toFixed(4);
  return item.latest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatChange(item: QuoteItem): string {
  if (item.change === null || !Number.isFinite(item.change)) return '—';
  const sign = item.change > 0 ? '+' : '';
  if (item.changeUnit === 'pp') {
    return `${sign}${item.change.toFixed(3)} pp`;
  }
  const absStr =
    item.unit === 'fx'
      ? `${sign}${item.change.toFixed(4)}`
      : item.unit === 'idr'
        ? `${sign}${Math.round(item.change).toLocaleString('id-ID')}`
        : `${sign}${item.change.toFixed(2)}`;

  if (item.changePercent !== null && Number.isFinite(item.changePercent)) {
    const pctSign = item.changePercent > 0 ? '+' : '';
    return `${absStr} (${pctSign}${item.changePercent.toFixed(2)}%)`;
  }
  return absStr;
}

function formatWibTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '—';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export default function MarketTickerBar() {
  const [activeTab, setActiveTab] = useState<TabId>('MAKRO');
  const [instruments, setInstruments] = useState<QuoteItem[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadTab = useCallback(async (tab: TabId, signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/market-ticker?tab=${encodeURIComponent(tab)}`, {
        signal,
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.instruments)) {
        setInstruments(data.instruments);
        setGeneratedAt(data.generatedAt || null);
      }
    } catch {
      // Ignore abort or transient network error
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTab(activeTab, controller.signal);
    const interval = setInterval(() => {
      loadTab(activeTab);
    }, 60_000);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [activeTab, loadTab]);

  const hasLive = instruments.some((i) => i.status === 'LIVE');

  return (
    <div className="bg-black border-b border-amber-500/40 text-amber-400">
      <div className="max-w-7xl mx-auto px-4 py-2.5">
        {/* Top Row: LIVE badge + Category Tabs + WIB Timestamp */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-500/20 pb-2 mb-2.5">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider shrink-0">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  hasLive ? 'bg-emerald-600 animate-pulse' : 'bg-black animate-pulse'
                }`}
              />
              LIVE
            </span>

            <div className="flex items-center gap-1">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase whitespace-nowrap transition-colors border-b-2 ${
                      isActive
                        ? 'border-amber-400 text-amber-300'
                        : 'border-transparent text-zinc-400 hover:text-amber-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="hidden sm:inline text-[10px] font-mono text-amber-400/75 shrink-0">
            Update {formatWibTime(generatedAt)} WIB
          </span>
        </div>

        {/* Bottom Row: 5 Horizontal Market Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {instruments.length === 0 && loading
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-zinc-950 border border-amber-500/20 rounded px-3 py-2 animate-pulse"
                >
                  <div className="h-3 w-16 bg-zinc-800 rounded mb-2" />
                  <div className="h-4 w-24 bg-zinc-800 rounded" />
                </div>
              ))
            : instruments.map((item) => {
                const isUp = item.change !== null && item.change > 0;
                const isDown = item.change !== null && item.change < 0;
                const accentBorder = isUp
                  ? 'border-l-emerald-400'
                  : isDown
                    ? 'border-l-rose-400'
                    : 'border-l-amber-400';
                const changeTextColor = isUp
                  ? 'text-emerald-400'
                  : isDown
                    ? 'text-rose-400'
                    : 'text-zinc-400';
                const dotColor =
                  item.status === 'LIVE'
                    ? 'bg-emerald-400'
                    : item.status === 'DELAYED'
                      ? 'bg-amber-400'
                      : 'bg-zinc-600';

                return (
                  <div
                    key={item.id}
                    className={`bg-zinc-950 border border-amber-500/25 border-l-2 ${accentBorder} rounded px-3 py-2 hover:border-amber-400/60 transition-colors`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-black tracking-wide text-amber-400 truncate">
                          {item.symbol}
                        </span>
                        <span
                          title={item.status}
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
                        />
                      </div>
                      <span className="text-sm font-extrabold font-mono text-white shrink-0">
                        {formatPrice(item)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[10px] text-zinc-400 truncate">
                        {item.label}
                      </span>
                      <span className={`text-[10px] font-bold font-mono shrink-0 ${changeTextColor}`}>
                        {isUp ? '▲ ' : isDown ? '▼ ' : ''}
                        {formatChange(item)}
                      </span>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
