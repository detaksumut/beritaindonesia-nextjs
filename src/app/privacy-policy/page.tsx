import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default async function PrivacyPolicyPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Privacy Policy">
          <p>
            Kebijakan Privasi ini menjelaskan bagaimana <strong>Berita Indonesia News</strong>{' '}
            (<em>beritaindonesia.news</em>) mengumpulkan, menggunakan, dan melindungi informasi
            pribadi Anda saat mengunjungi situs web kami.
          </p>
          {[
            ['Informasi yang Kami Kumpulkan', 'Kami dapat mengumpulkan informasi berikut:\n• Data teknis: alamat IP, jenis browser, halaman yang dikunjungi, dan waktu kunjungan.\n• Data yang Anda berikan secara sukarela melalui formulir kontak atau kolom komentar (apabila tersedia).'],
            ['Penggunaan Informasi', 'Informasi yang dikumpulkan digunakan untuk:\n• Menganalisis trafik dan meningkatkan kualitas layanan situs.\n• Merespons pertanyaan atau pesan yang Anda kirimkan.\n• Menyajikan iklan yang relevan melalui layanan pihak ketiga (seperti Google AdSense).'],
            ['Cookie', 'Situs kami menggunakan cookie untuk meningkatkan pengalaman pengguna. Cookie adalah file kecil yang disimpan di perangkat Anda. Anda dapat menonaktifkan cookie melalui pengaturan browser, namun beberapa fitur situs mungkin tidak berfungsi optimal.'],
            ['Pihak Ketiga', 'Kami dapat menggunakan layanan pihak ketiga seperti Google Analytics dan Google AdSense. Pihak ketiga ini memiliki kebijakan privasi masing-masing yang terpisah dari kami. Kami tidak bertanggung jawab atas praktik privasi pihak ketiga tersebut.'],
            ['Keamanan Data', 'Kami berkomitmen menjaga keamanan data Anda. Namun, tidak ada metode transmisi internet yang 100% aman, sehingga kami tidak dapat menjamin keamanan mutlak.'],
            ['Perubahan Kebijakan', 'Kami berhak memperbarui Kebijakan Privasi ini sewaktu-waktu. Perubahan akan diberitahukan melalui halaman ini. Penggunaan berkelanjutan atas situs kami setelah perubahan dianggap sebagai persetujuan Anda.'],
            ['Hubungi Kami', 'Jika Anda memiliki pertanyaan tentang Kebijakan Privasi ini, silakan hubungi kami melalui:\nEmail: redaksi@beritaindonesia.news'],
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
