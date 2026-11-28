import Link from 'next/link';
import { Search, Menu, ShieldCheck } from 'lucide-react';
import type { Category } from '@/lib/types';
import { siteConfig } from '@/lib/site';
import MarketTickerBar from '@/components/MarketTickerBar';

interface HeaderProps {
  categories: Category[];
  activeSlug?: string;
}

export default function Header({ categories, activeSlug }: HeaderProps) {
  const today = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());

  const navCategories = categories.slice(0, 8);

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      {/* Top Bar */}
      <div className="bg-zinc-900 text-zinc-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between">
          <span>{today}</span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-zinc-400">{siteConfig.tagline}</span>
            <Link
              href="/admin"
              className="flex items-center gap-1 hover:text-white transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Redaksi</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Masthead */}
      <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          {/* Logo bulat */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logoBINews.png"
            alt="Logo Berita Indonesia News"
            className="h-14 w-14 object-contain rounded-full shrink-0"
          />
          {/* Teks nama situs */}
          <div className="flex flex-col">
            <span className="text-2xl md:text-3xl font-black tracking-tight uppercase leading-none">
              <span style={{ color: siteConfig.color }}>BERITA INDONESIA</span>{' '}
              <span className="text-zinc-900">NEWS</span>
            </span>
            <span className="text-xs tracking-widest uppercase text-zinc-500 mt-1">
              {siteConfig.tagline}
            </span>
          </div>
        </Link>

        {/* Search Form */}
        <form action="/search" method="GET" className="w-full md:w-80">
          <div className="relative flex items-center">
            <input
              type="search"
              name="q"
              placeholder="Cari berita..."
              className="w-full pl-4 pr-10 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:border-transparent bg-gray-50"
              style={{ '--tw-ring-color': siteConfig.color } as React.CSSProperties}
            />
            <button
              type="submit"
              aria-label="Cari"
              className="absolute right-2.5 text-gray-500 hover:text-gray-800"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Navigation Bar */}
      <nav
        className="text-white sticky top-0 z-30 shadow-sm"
        style={{ backgroundColor: siteConfig.color }}
      >
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center overflow-x-auto no-scrollbar gap-1 py-0.5">
            <Link
              href="/"
              className={`px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                !activeSlug ? 'bg-black/25' : 'hover:bg-black/15'
              }`}
            >
              Beranda
            </Link>
            {navCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.slug}`}
                className={`px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                  activeSlug === cat.slug ? 'bg-black/25' : 'hover:bg-black/15'
                }`}
              >
                {cat.name}
              </Link>
            ))}
            {categories.length === 0 && (
              <span className="px-3 py-2.5 text-xs text-white/75 flex items-center gap-1">
                <Menu className="w-3.5 h-3.5" /> Portal Berita
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Live Market Ticker Bar (Black & Gold) */}
      <MarketTickerBar />
    </header>
  );
}
