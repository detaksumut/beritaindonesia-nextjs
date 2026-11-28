// Shared layout component for static pages
import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteConfig } from '@/lib/site';

interface StaticPageLayoutProps {
  title: string;
  children: ReactNode;
}

export default function StaticPageLayout({ title, children }: StaticPageLayoutProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm max-w-4xl mx-auto px-6 md:px-10 py-10">
      <div className="pb-4 mb-6 border-b-2" style={{ borderColor: siteConfig.color }}>
        <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-zinc-900">
          {title}
        </h1>
      </div>
      <div className="prose prose-zinc max-w-none text-sm leading-relaxed text-zinc-700 space-y-4">
        {children}
      </div>
      <div className="mt-8 pt-4 border-t border-gray-200">
        <Link href="/" className="text-xs font-medium hover:underline" style={{ color: siteConfig.color }}>
          &larr; Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
