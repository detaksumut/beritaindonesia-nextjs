import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ArticleCard from '@/components/ArticleCard';
import Sidebar from '@/components/Sidebar';
import { getCategories, getPopularPosts, searchPosts } from '@/lib/queries';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pencarian Berita',
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (q || '').trim();

  const [categories, popularPosts, results] = await Promise.all([
    getCategories(),
    getPopularPosts(6),
    query ? searchPosts(query) : Promise.resolve([]),
  ]);

  return (
    <>
      <Header categories={categories} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <div className="mb-6 pb-3 border-b-2" style={{ borderColor: siteConfig.color }}>
          <h1 className="text-2xl font-black uppercase tracking-tight text-zinc-900">
            Pencarian Berita
          </h1>
          {query && (
            <p className="text-sm text-zinc-600 mt-1">
              Menampilkan {results.length} hasil untuk kata kunci:{' '}
              <span className="font-bold text-zinc-900">&ldquo;{query}&rdquo;</span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {!query ? (
              <p className="text-sm text-zinc-500 bg-white border border-gray-200 rounded-lg p-8 text-center">
                Masukkan kata kunci pada kolom pencarian di atas.
              </p>
            ) : results.length === 0 ? (
              <p className="text-sm text-zinc-500 bg-white border border-gray-200 rounded-lg p-8 text-center">
                Tidak ada berita yang cocok dengan &ldquo;{query}&rdquo;.
              </p>
            ) : (
              results.map((post) => (
                <ArticleCard key={post.id} post={post} variant="horizontal" />
              ))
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
