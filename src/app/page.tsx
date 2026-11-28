import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BreakingNewsTicker from '@/components/BreakingNewsTicker';
import ArticleCard from '@/components/ArticleCard';
import Sidebar from '@/components/Sidebar';
import TradingTerminalWidget from '@/components/TradingTerminalWidget';
import { getCategories, getLatestPosts, getPopularPosts } from '@/lib/queries';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categories, latestPosts, popularPosts] = await Promise.all([
    getCategories(),
    getLatestPosts(24, 0),
    getPopularPosts(6),
  ]);

  const heroPost = latestPosts[0];
  const subHeroPosts = latestPosts.slice(1, 5);
  const feedPosts = latestPosts.slice(5, 19);

  return (
    <>
      <Header categories={categories} />
      <BreakingNewsTicker posts={latestPosts} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-10">
        {latestPosts.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
            <h1 className="text-2xl font-bold text-zinc-900">Belum Ada Berita</h1>
            <p className="text-sm text-zinc-600 mt-2">
              Silakan jalankan migrasi data atau tambahkan berita melalui panel admin.
            </p>
          </div>
        ) : (
          <>
            {/* Headline Section (Gaya Newspaper) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7">
                {heroPost && <ArticleCard post={heroPost} variant="hero" />}
              </div>
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                <div
                  className="col-span-full flex items-center justify-between pb-2 border-b-2"
                  style={{ borderColor: siteConfig.color }}
                >
                  <h2 className="text-xs font-black uppercase tracking-wider text-zinc-900">
                    Sorotan Utama
                  </h2>
                </div>
                {subHeroPosts.map((post) => (
                  <ArticleCard key={post.id} post={post} variant="compact" />
                ))}
              </div>
            </section>

            {/* Platform Trader Live (Grafik & Analisis Pasar) */}
            <TradingTerminalWidget compact />

            {/* Main Content + Sidebar */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6">
                <div
                  className="flex items-center justify-between pb-2 border-b-2"
                  style={{ borderColor: siteConfig.color }}
                >
                  <h2 className="text-base font-black uppercase tracking-wider text-zinc-900">
                    Berita Terbaru
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {feedPosts.map((post) => (
                    <ArticleCard key={post.id} post={post} variant="grid" />
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4">
                <Sidebar popularPosts={popularPosts} categories={categories} />
              </div>
            </section>
          </>
        )}
      </main>

      <Footer categories={categories} />
    </>
  );
}
