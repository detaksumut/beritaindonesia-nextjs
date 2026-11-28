import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Calendar, Eye, User, ChevronRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArticleCard from '@/components/ArticleCard';
import Sidebar from '@/components/Sidebar';
import {
  getCategories,
  getPopularPosts,
  getPostBySlug,
  getRelatedPosts,
  incrementPostViews,
} from '@/lib/queries';
import { formatTanggal, siteConfig, stripHtml } from '@/lib/site';

export const dynamic = 'force-dynamic';

interface ArticlePageProps {
  params: Promise<{ category: string; slug: string }>;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: 'Berita Tidak Ditemukan' };
  const desc = post.excerpt
    ? stripHtml(post.excerpt).slice(0, 160)
    : stripHtml(post.content).slice(0, 160);

  return {
    title: post.title,
    description: desc,
    openGraph: {
      title: post.title,
      description: desc,
      type: 'article',
      images: post.featured_image ? [post.featured_image] : [],
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const [categories, popularPosts, relatedPosts] = await Promise.all([
    getCategories(),
    getPopularPosts(6),
    getRelatedPosts(post.category_id, post.id, 4),
    incrementPostViews(post.id).catch(() => {}),
  ]);

  const catSlug = post.category_slug || 'berita';
  const catName = post.category_name || 'Berita';

  return (
    <>
      <Header categories={categories} activeSlug={catSlug} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-zinc-500 mb-5 overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-zinc-900">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link href={`/${catSlug}`} className="hover:text-zinc-900 font-medium">
            {catName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-zinc-700 truncate">{post.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8 bg-white border border-gray-200 rounded-lg p-5 md:p-8 shadow-sm">
            <Link
              href={`/${catSlug}`}
              className="inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white rounded mb-3"
              style={{ backgroundColor: siteConfig.color }}
            >
              {catName}
            </Link>

            <h1 className="text-2xl md:text-4xl font-black text-zinc-900 leading-tight font-serif">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 mt-4 pb-5 border-b border-gray-200">
              <span className="flex items-center gap-1.5 font-medium text-zinc-700">
                <User className="w-3.5 h-3.5" />
                {post.author}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {formatTanggal(post.published_at)}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                {post.views + 1} dibaca
              </span>
            </div>

            {post.featured_image && (
              <div className="my-6 rounded-lg overflow-hidden bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.featured_image}
                  alt={post.title}
                  className="w-full max-h-[520px] object-cover"
                />
              </div>
            )}

            <div
              className="article-content"
              dangerouslySetInnerHTML={{ __html: post.content || '' }}
            />

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
              <section className="mt-10 pt-6 border-t-2" style={{ borderColor: siteConfig.color }}>
                <h2 className="text-base font-black uppercase tracking-wider text-zinc-900 mb-4">
                  Berita Terkait
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedPosts.map((rel) => (
                    <ArticleCard key={rel.id} post={rel} variant="grid" />
                  ))}
                </div>
              </section>
            )}
          </article>

          <div className="lg:col-span-4">
            <Sidebar popularPosts={popularPosts} categories={categories} />
          </div>
        </div>
      </main>

      <Footer categories={categories} />
    </>
  );
}
