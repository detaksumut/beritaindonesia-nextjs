import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Redaksi' };

export default async function RedaksiPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Redaksi">
          <p>
            <strong>Berita Indonesia News</strong> dikelola oleh tim redaksi yang berpengalaman di
            bidang jurnalistik dengan komitmen pada independensi, akurasi, dan etika pers.
          </p>

          <h2 className="text-lg font-bold text-zinc-900 mt-6 mb-3">Susunan Redaksi</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
              <tbody className="divide-y divide-gray-100">
                {[
                  ['Pemimpin Umum', 'Redaksi Berita Indonesia News'],
                  ['Pemimpin Redaksi', 'Redaksi Berita Indonesia News'],
                  ['Wakil Pemimpin Redaksi', 'Redaksi Berita Indonesia News'],
                  ['Redaktur Senior', 'Tim Redaksi'],
                  ['Redaktur Pelaksana', 'Tim Redaksi'],
                  ['Reporter', 'Tim Wartawan Berita Indonesia News'],
                  ['Fotografer', 'Tim Dokumentasi'],
                  ['Teknologi & Digital', 'Tim IT & Digital'],
                  ['Pemasaran & Iklan', 'Tim Marketing'],
                ].map(([jabatan, nama]) => (
                  <tr key={jabatan} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-semibold text-zinc-700 w-1/3">{jabatan}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{nama}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="text-lg font-bold text-zinc-900 mt-6 mb-2">Alamat Redaksi</h2>
          <p>
            <strong>Berita Indonesia News</strong><br />
            Email Redaksi: <a href="mailto:redaksi@beritaindonesia.news" className="underline">redaksi@beritaindonesia.news</a><br />
            Email Iklan: <a href="mailto:iklan@beritaindonesia.news" className="underline">iklan@beritaindonesia.news</a>
          </p>

          <p className="mt-4 text-xs text-zinc-500 italic">
            * Untuk pengaduan atau koreksi berita, silakan hubungi kami melalui email redaksi di atas
            dengan mencantumkan judul berita, URL, dan keterangan koreksi yang diperlukan.
          </p>
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
