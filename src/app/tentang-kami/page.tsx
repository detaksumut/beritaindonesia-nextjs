import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Tentang Kami' };

export default async function TentangKamiPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Tentang Kami">
          <p>
            <strong>Berita Indonesia News</strong> adalah portal media berita daring yang menyajikan
            informasi aktual, akurat, dan berimbang seputar peristiwa nasional, politik, hukum,
            ekonomi, olahraga, budaya, serta isu-isu internasional yang berdampak bagi masyarakat
            Indonesia.
          </p>
          <p>
            Kami hadir dengan komitmen untuk menjadi jendela informasi yang terpercaya bagi seluruh
            lapisan masyarakat. Dengan semangat jurnalisme yang independen dan bertanggung jawab,
            kami berupaya menyajikan berita yang tidak hanya cepat, tetapi juga mendalam dan
            berimbang.
          </p>
          <h2 className="text-lg font-bold text-zinc-900 mt-6 mb-2">Visi</h2>
          <p>
            Menjadi portal berita daring terdepan yang dipercaya masyarakat Indonesia sebagai
            sumber informasi yang akurat, independen, dan bertanggung jawab.
          </p>
          <h2 className="text-lg font-bold text-zinc-900 mt-6 mb-2">Misi</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Menyajikan berita yang cepat, akurat, dan dapat dipertanggungjawabkan.</li>
            <li>Mengedepankan prinsip jurnalisme berimbang dan berpihak pada kepentingan publik.</li>
            <li>Menjadi wadah informasi yang mendidik dan mencerdaskan masyarakat.</li>
            <li>Berkontribusi pada penguatan demokrasi dan kebebasan pers di Indonesia.</li>
          </ul>
          <h2 className="text-lg font-bold text-zinc-900 mt-6 mb-2">Legalitas</h2>
          <p>
            Berita Indonesia News merupakan media daring yang terdaftar dan beroperasi sesuai dengan
            ketentuan peraturan perundang-undangan yang berlaku di Republik Indonesia, termasuk
            Undang-Undang Nomor 40 Tahun 1999 tentang Pers.
          </p>
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
