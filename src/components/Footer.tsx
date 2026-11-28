import Link from 'next/link';
import type { Category } from '@/lib/types';
import { siteConfig } from '@/lib/site';

interface FooterProps {
  categories: Category[];
}

export default function Footer({ categories }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-zinc-950 text-zinc-300 mt-12 border-t-4" style={{ borderColor: siteConfig.color }}>
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          {/* Logo + nama situs */}
          <div className="flex items-center gap-3 mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logoBINews.png"
              alt="Logo Berita Indonesia News"
              className="h-12 w-12 object-contain rounded-full shrink-0"
            />
            <div className="flex flex-col">
              <span className="text-lg font-black uppercase tracking-tight leading-none">
                <span style={{ color: siteConfig.color }}>BERITA INDONESIA</span>{' '}
                <span className="text-white">NEWS</span>
              </span>
              <p className="text-xs uppercase tracking-widest text-zinc-400 mt-0.5">
                {siteConfig.tagline}
              </p>
            </div>
          </div>
          <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
            {siteConfig.footerNote}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
            Kategori Berita
          </h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {categories.slice(0, 10).map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.slug}`}
                className="text-zinc-400 hover:text-white transition-colors truncate"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
            Navigasi
          </h4>
          <ul className="space-y-2 text-sm text-zinc-400">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
            </li>
            <li>
              <Link href="/search" className="hover:text-white transition-colors">
                Pencarian Berita
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white transition-colors">
                Panel Redaksi
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-800 bg-black/40">
        {/* Menu bawah footer */}
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-400 border-b border-zinc-800">
          {[
            { label: 'Tentang Kami', href: '/tentang-kami' },
            { label: 'Redaksi', href: '/redaksi' },
            { label: 'Pedoman Media Siber', href: '/pedoman-media-siber' },
            { label: 'Privacy Policy', href: '/privacy-policy' },
            { label: 'Disclaimer', href: '/disclaimer' },
            { label: 'Iklan', href: '/iklan' },
            { label: 'Kontak', href: '/kontak' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </div>
        {/* Copyright */}
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
          <span>
            &copy; {year} {siteConfig.name}. Seluruh hak cipta dilindungi.
          </span>
          <span>Powered by Next.js &amp; Neon</span>
        </div>
      </div>
    </footer>
  );
}
