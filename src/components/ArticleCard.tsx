import Link from 'next/link';
import { Calendar, Eye } from 'lucide-react';
import type { Post } from '@/lib/types';
import { formatTanggalSingkat, siteConfig, stripHtml } from '@/lib/site';

interface ArticleCardProps {
  post: Post;
  variant?: 'hero' | 'grid' | 'horizontal' | 'compact';
}

export default function ArticleCard({ post, variant = 'grid' }: ArticleCardProps) {
  const catSlug = post.category_slug || 'berita';
  const catName = post.category_name || 'Berita';
  const href = `/${catSlug}/${post.slug}`;
  const imgSrc = post.featured_image || '/placeholder-news.svg';
  const excerpt = post.excerpt ? stripHtml(post.excerpt) : stripHtml(post.content).slice(0, 140);

  if (variant === 'hero') {
    return (
      <Link
        href={href}
        className="group relative block rounded-lg overflow-hidden bg-zinc-900 aspect-[16/10] shadow-md"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={post.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-5 md:p-7 text-white">
          <span
            className="inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded mb-2.5"
            style={{ backgroundColor: siteConfig.color }}
          >
            {catName}
          </span>
          <h2 className="text-xl md:text-3xl font-extrabold leading-tight group-hover:underline">
            {post.title}
          </h2>
          <div className="flex items-center gap-4 text-xs text-zinc-300 mt-3">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatTanggalSingkat(post.published_at)}
            </span>
            <span>{post.author}</span>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === 'compact') {
    return (
      <Link href={href} className="group flex gap-3 items-start py-2.5 border-b border-gray-100 last:border-0">
        <div className="w-20 h-16 rounded overflow-hidden bg-gray-100 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <div className="min-w-0 flex-1">
          <span
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: siteConfig.color }}
          >
            {catName}
          </span>
          <h3 className="text-sm font-bold text-zinc-900 leading-snug line-clamp-2 group-hover:underline mt-0.5">
            {post.title}
          </h3>
          <span className="text-[11px] text-zinc-500 mt-1 block">
            {formatTanggalSingkat(post.published_at)}
          </span>
        </div>
      </Link>
    );
  }

  if (variant === 'horizontal') {
    return (
      <Link
        href={href}
        className="group flex flex-col sm:flex-row gap-4 bg-white border border-gray-200 rounded-lg overflow-hidden p-3 hover:shadow-md transition-shadow"
      >
        <div className="w-full sm:w-48 aspect-[16/10] sm:aspect-auto sm:h-32 rounded overflow-hidden bg-gray-100 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <div className="flex flex-col justify-between min-w-0 flex-1">
          <div>
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: siteConfig.color }}
            >
              {catName}
            </span>
            <h3 className="text-base font-bold text-zinc-900 leading-snug group-hover:underline mt-1 line-clamp-2">
              {post.title}
            </h3>
            {excerpt && (
              <p className="text-xs text-zinc-600 line-clamp-2 mt-1.5">{excerpt}...</p>
            )}
          </div>
          <div className="flex items-center gap-4 text-[11px] text-zinc-500 mt-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatTanggalSingkat(post.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {post.views}
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // Default: grid
  return (
    <Link
      href={href}
      className="group flex flex-col bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-[16/10] bg-gray-100 overflow-hidden relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={post.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span
          className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white rounded"
          style={{ backgroundColor: siteConfig.color }}
        >
          {catName}
        </span>
      </div>
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="text-base font-bold text-zinc-900 leading-snug line-clamp-2 group-hover:underline">
            {post.title}
          </h3>
          {excerpt && (
            <p className="text-xs text-zinc-600 line-clamp-2 mt-2 leading-relaxed">
              {excerpt}...
            </p>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-3 pt-2.5 border-t border-gray-100">
          <span>{formatTanggalSingkat(post.published_at)}</span>
          <span>{post.author}</span>
        </div>
      </div>
    </Link>
  );
}
