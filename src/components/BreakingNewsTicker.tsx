import Link from 'next/link';
import { Zap } from 'lucide-react';
import type { Post } from '@/lib/types';
import { siteConfig } from '@/lib/site';

interface BreakingNewsTickerProps {
  posts: Post[];
}

export default function BreakingNewsTicker({ posts }: BreakingNewsTickerProps) {
  if (!posts.length) return null;

  return (
    <div className="bg-zinc-100 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-3 overflow-hidden">
        <span
          className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white rounded shrink-0"
          style={{ backgroundColor: siteConfig.color }}
        >
          <Zap className="w-3 h-3" />
          Terkini
        </span>
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar whitespace-nowrap text-xs font-medium text-zinc-700">
          {posts.slice(0, 5).map((post) => {
            const catSlug = post.category_slug || 'berita';
            return (
              <Link
                key={post.id}
                href={`/${catSlug}/${post.slug}`}
                className="hover:underline shrink-0"
              >
                {post.title}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
