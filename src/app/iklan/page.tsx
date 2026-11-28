import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = { title: 'Pasang Iklan' };

export default async function IklanPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Pasang Iklan">
          <p>
            <strong>Berita Indonesia News</strong> membuka kesempatan kerja sama pemasangan iklan
            bagi perusahaan, instansi pemerintah, maupun perorangan yang ingin menjangkau pembaca
            setia portal berita kami.
          </p>
          <h2 className="font-bold text-zinc-900 mt-5 mb-2">Mengapa Beriklan di Berita Indonesia News?</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Pembaca aktif dari seluruh wilayah Indonesia</li>
            <li>Konten berita yang relevan dan tepercaya</li>
            <li>Format iklan yang fleksibel sesuai kebutuhan</li>
            <li>Harga yang kompetitif dan terjangkau</li>
          </ul>
          <h2 className="font-bold text-zinc-900 mt-5 mb-2">Format Iklan yang Tersedia</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <thead className="bg-gray-100 text-xs uppercase text-zinc-600">
                <tr>
                  <th className="px-4 py-2 text-left">Format</th>
                  <th className="px-4 py-2 text-left">Posisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  ['Banner Header', 'Atas halaman utama (970×90 px)'],
                  ['Banner Sidebar', 'Samping konten artikel (300×250 px)'],
                  ['Banner In-Article', 'Di tengah artikel (728×90 px)'],
                  ['Advertorial / Konten Sponsor', 'Artikel berbayar berlabel "Iklan"'],
                  ['Banner Footer', 'Bawah halaman (970×90 px)'],
                ].map(([format, posisi]) => (
                  <tr key={format} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-medium text-zinc-700">{format}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{posisi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2 className="font-bold text-zinc-900 mt-5 mb-2">Hubungi Tim Iklan Kami</h2>
          <p>
            Untuk informasi tarif dan kerja sama, silakan hubungi kami melalui:<br />
            📧 Email: <a href="mailto:iklan@beritaindonesia.news" className="underline" style={{ color: siteConfig.color }}>iklan@beritaindonesia.news</a><br />
            📧 Redaksi: <a href="mailto:redaksi@beritaindonesia.news" className="underline" style={{ color: siteConfig.color }}>redaksi@beritaindonesia.news</a>
          </p>
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
