import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArticleCard from '@/components/ArticleCard';
import Sidebar from '@/components/Sidebar';
import {
  getCategories,
  getCategoryBySlug,
  getPopularPosts,
  getPostsByCategory,
} from '@/lib/queries';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const cat = await getCategoryBySlug(category);
  if (!cat) return { title: 'Kategori Tidak Ditemukan' };
  return {
    title: cat.name,
    description: cat.description || `Berita terkini seputar ${cat.name} di ${siteConfig.name}`,
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { category } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page || '1', 10) || 1);
  const perPage = 14;
  const offset = (currentPage - 1) * perPage;

  const [cat, categories, popularPosts, { posts, total }] = await Promise.all([
    getCategoryBySlug(category),
    getCategories(),
    getPopularPosts(6),
    getPostsByCategory(category, perPage, offset),
  ]);

  if (!cat) {
    notFound();
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <>
      <Header categories={categories} activeSlug={category} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <div className="mb-6 pb-3 border-b-2" style={{ borderColor: siteConfig.color }}>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-zinc-900">
            {cat.name}
          </h1>
          {cat.description && (
            <p className="text-sm text-zinc-600 mt-1">{cat.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {posts.length === 0 ? (
              <p className="text-sm text-zinc-500 bg-white border border-gray-200 rounded-lg p-8 text-center">
                Belum ada berita dalam kategori ini.
              </p>
            ) : (
              posts.map((post) => (
                <ArticleCard key={post.id} post={post} variant="horizontal" />
              ))
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                {currentPage > 1 && (
                  <Link
                    href={`/${category}?page=${currentPage - 1}`}
                    className="px-3.5 py-2 text-xs font-bold bg-white border border-gray-300 rounded hover:bg-gray-100"
                  >
                    &larr; Sebelumnya
                  </Link>
                )}
                <span className="text-xs text-zinc-600 px-3">
                  Halaman {currentPage} dari {totalPages}
                </span>
                {currentPage < totalPages && (
                  <Link
                    href={`/${category}?page=${currentPage + 1}`}
                    className="px-3.5 py-2 text-xs font-bold bg-white border border-gray-300 rounded hover:bg-gray-100"
                  >
                    Berikutnya &rarr;
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <Sidebar popularPosts={popularPosts} categories={categories} />
          </div>
        </div>
      </main>

      <Footer categories={categories} />
    </>
  );
}
