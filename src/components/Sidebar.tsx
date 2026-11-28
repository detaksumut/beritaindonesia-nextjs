import Link from 'next/link';
import { TrendingUp, Folder } from 'lucide-react';
import type { Category, Post } from '@/lib/types';
import { siteConfig } from '@/lib/site';
import ArticleCard from './ArticleCard';

interface SidebarProps {
  popularPosts: Post[];
  categories: Category[];
}

export default function Sidebar({ popularPosts, categories }: SidebarProps) {
  return (
    <aside className="space-y-8">
      {/* Berita Populer */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div
          className="flex items-center gap-2 pb-2.5 mb-3 border-b-2"
          style={{ borderColor: siteConfig.color }}
        >
          <TrendingUp className="w-4 h-4" style={{ color: siteConfig.color }} />
          <h2 className="text-sm font-black uppercase tracking-wider text-zinc-900">
            Berita Populer
          </h2>
        </div>
        <div>
          {popularPosts.length > 0 ? (
            popularPosts.map((post) => (
              <ArticleCard key={post.id} post={post} variant="compact" />
            ))
          ) : (
            <p className="text-xs text-zinc-500 py-2">Belum ada berita.</p>
          )}
        </div>
      </div>

      {/* Kategori */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div
          className="flex items-center gap-2 pb-2.5 mb-3 border-b-2"
          style={{ borderColor: siteConfig.color }}
        >
          <Folder className="w-4 h-4" style={{ color: siteConfig.color }} />
          <h2 className="text-sm font-black uppercase tracking-wider text-zinc-900">
            Rubrik / Kategori
          </h2>
        </div>
        <ul className="divide-y divide-gray-100 text-sm">
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/${cat.slug}`}
                className="flex items-center justify-between py-2 text-zinc-700 hover:text-black transition-colors"
              >
                <span className="font-medium">{cat.name}</span>
                {typeof cat.post_count === 'number' && (
                  <span className="text-xs bg-gray-100 text-zinc-600 px-2 py-0.5 rounded-full">
                    {cat.post_count}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
