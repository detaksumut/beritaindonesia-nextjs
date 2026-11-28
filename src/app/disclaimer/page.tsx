import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Disclaimer' };

export default async function DisclaimerPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Disclaimer">
          <p>
            Dengan mengakses dan menggunakan situs <strong>Berita Indonesia News</strong>{' '}
            (<em>beritaindonesia.news</em>), Anda dianggap telah menyetujui ketentuan penafian
            (disclaimer) berikut ini.
          </p>
          {[
            ['Akurasi Informasi', 'Kami berupaya menyajikan informasi yang akurat dan terkini. Namun, Berita Indonesia News tidak menjamin kelengkapan, keakuratan, atau kekinian dari setiap informasi yang dipublikasikan. Pembaca disarankan untuk melakukan verifikasi mandiri sebelum mengambil keputusan berdasarkan informasi di situs ini.'],
            ['Konten Pihak Ketiga', 'Situs ini dapat memuat tautan ke situs web pihak ketiga. Berita Indonesia News tidak bertanggung jawab atas konten, kebijakan privasi, atau praktik situs web pihak ketiga tersebut. Pemuatan tautan tidak berarti kami mendukung atau merekomendasikan situs yang bersangkutan.'],
            ['Konten Iklan', 'Berita Indonesia News memuat konten iklan dari pihak ketiga. Kami tidak bertanggung jawab atas klaim, keakuratan, atau kualitas produk dan layanan yang diiklankan.'],
            ['Hak Cipta', 'Seluruh konten yang diterbitkan di Berita Indonesia News — termasuk teks, gambar, grafis, dan video — dilindungi hak cipta. Dilarang keras menyalin, mendistribusikan, atau mereproduksi konten tanpa izin tertulis dari kami.'],
            ['Perubahan Konten', 'Kami berhak mengubah, memperbarui, atau menghapus konten kapan saja tanpa pemberitahuan sebelumnya.'],
            ['Batasan Tanggung Jawab', 'Berita Indonesia News tidak bertanggung jawab atas kerugian langsung maupun tidak langsung yang timbul dari penggunaan atau ketidakmampuan menggunakan informasi di situs ini.'],
          ].map(([judul, isi]) => (
            <div key={judul} className="mt-5">
              <h2 className="font-bold text-zinc-900 mb-1">{judul}</h2>
              <p className="whitespace-pre-line">{isi}</p>
            </div>
          ))}
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
