import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = { title: 'Kontak' };

export default async function KontakPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Kontak">
          <p>
            Kami selalu terbuka untuk menerima masukan, koreksi berita, pertanyaan, maupun
            usulan kerjasama dari Anda. Silakan hubungi kami melalui saluran berikut:
          </p>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-bold text-zinc-900 mb-2 text-sm uppercase tracking-wider">
                📧 Email
              </h3>
              <p className="text-sm">
                <span className="font-medium">Redaksi:</span>{' '}
                <a href="mailto:redaksi@beritaindonesia.news" className="underline" style={{ color: siteConfig.color }}>
                  redaksi@beritaindonesia.news
                </a>
              </p>
              <p className="text-sm mt-1">
                <span className="font-medium">Iklan & Kerjasama:</span>{' '}
                <a href="mailto:iklan@beritaindonesia.news" className="underline" style={{ color: siteConfig.color }}>
                  iklan@beritaindonesia.news
                </a>
              </p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-bold text-zinc-900 mb-2 text-sm uppercase tracking-wider">
                🌐 Media Sosial
              </h3>
              <p className="text-sm">Ikuti kami di media sosial untuk mendapatkan update berita terkini.</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {['Facebook', 'Twitter/X', 'Instagram', 'YouTube'].map((s) => (
                  <span key={s} className="text-xs px-2.5 py-1 bg-white border border-gray-300 rounded-full text-zinc-600">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-5">
            <h2 className="font-bold text-zinc-900 mb-2">Hak Jawab & Koreksi Berita</h2>
            <p>
              Apabila Anda menemukan ketidakakuratan dalam berita kami atau ingin menggunakan hak
              jawab, silakan kirim email ke{' '}
              <a href="mailto:redaksi@beritaindonesia.news" className="underline" style={{ color: siteConfig.color }}>
                redaksi@beritaindonesia.news
              </a>{' '}
              dengan mencantumkan:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
              <li>Judul berita yang dimaksud</li>
              <li>URL/tautan berita</li>
              <li>Penjelasan lengkap mengenai koreksi atau hak jawab yang diinginkan</li>
              <li>Identitas Anda (nama dan nomor telepon yang bisa dihubungi)</li>
            </ul>
          </div>
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
