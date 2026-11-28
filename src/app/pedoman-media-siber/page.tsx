import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StaticPageLayout from '@/components/StaticPageLayout';
import { getCategories } from '@/lib/queries';

export const metadata: Metadata = { title: 'Pedoman Media Siber' };

export default async function PedomanMediaSiberPage() {
  const categories = await getCategories();
  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <StaticPageLayout title="Pedoman Media Siber">
          <p className="text-xs text-zinc-500 italic">
            Dewan Pers, 3 Februari 2012 — Pedoman ini berlaku untuk seluruh media siber di Indonesia.
          </p>
          <p>
            Kemerdekaan berpendapat, kemerdekaan berekspresi, dan kemerdekaan pers adalah hak asasi
            manusia yang dilindungi Pancasila, Undang-Undang Dasar 1945, dan Deklarasi Universal Hak
            Asasi Manusia PBB.
          </p>
          {[
            ['1. Ruang Lingkup', 'Media siber adalah segala bentuk media yang menggunakan wahana internet dan melaksanakan kegiatan jurnalisme, serta memenuhi persyaratan Undang-Undang Pers dan Standar Perusahaan Pers yang ditetapkan Dewan Pers.'],
            ['2. Verifikasi dan Keberimbangan Berita', 'a. Pada prinsipnya setiap berita harus melalui verifikasi.\nb. Berita yang dapat merugikan pihak lain memerlukan verifikasi pada berita yang sama untuk memenuhi prinsip akurasi dan keberimbangan.\nc. Ketentuan dalam butir (a) di atas dikecualikan, dengan syarat: berita benar-benar mengandung kepentingan publik yang bersifat mendesak; sumber berita yang pertama adalah sumber yang jelas identitasnya, kredibel dan kompeten; subyek berita yang harus dikonfirmasi tidak diketahui keberadaannya atau tidak dapat diwawancarai; media memberikan penjelasan kepada pembaca bahwa berita tersebut masih memerlukan verifikasi lebih lanjut yang diupayakan dalam waktu secepatnya.\nd. Setelah memuat berita sesuai butir (c), media wajib meneruskan upaya verifikasi, dan setelah verifikasi didapatkan, hasil verifikasi dicantumkan pada berita pembaruan dengan tautan pada berita yang belum terverifikasi.'],
            ['3. Isi Buatan Pengguna (User Generated Content)', 'a. Media siber wajib mencantumkan syarat dan ketentuan mengenai Isi Buatan Pengguna yang tidak bertentangan dengan Undang-Undang No. 40 tahun 1999 tentang Pers dan Kode Etik Jurnalistik.\nb. Media siber mewajibkan setiap pengguna untuk melakukan registrasi keanggotaan dan melakukan proses login terlebih dahulu untuk dapat mempublikasikan semua bentuk Isi Buatan Pengguna.\nc. Dalam registrasi tersebut, media siber mewajibkan pengguna memberi persetujuan tertulis bahwa Isi Buatan Pengguna yang dipublikasikan tidak melanggar pedoman penggunaan Isi Buatan Pengguna.'],
            ['4. Ralat, Koreksi, dan Hak Jawab', 'a. Media siber wajib menyediakan mekanisme ralat, koreksi, dan atau hak jawab secara daring, baik untuk media itu sendiri maupun pengguna, yang dilaksanakan secara transparan dan tidak diskriminatif.\nb. Media siber wajib memberitahukan kepada Dewan Pers dalam hal tidak terjadi kesepakatan tentang hak jawab.'],
            ['5. Pencabutan Berita', 'Media siber yang telah memublikasikan berita dan kemudian melakukan pencabutan berita (takedown), wajib mencantumkan keterangan bahwa berita dimaksud telah dicabut disertai alasan pencabutan di laman (page) yang sama.'],
            ['6. Iklan', 'a. Media siber wajib membedakan dengan tegas antara produk berita dan iklan.\nb. Setiap berita atau konten yang merupakan iklan dan atau isi berbayar wajib mencantumkan keterangan "advertorial", "iklan", "ads", atau yang lain yang menjelaskan bahwa konten dimaksud adalah iklan.'],
            ['7. Hak Cipta', 'Media siber wajib menghormati hak cipta sebagaimana diatur dalam peraturan perundang-undangan yang berlaku.'],
            ['8. Pencantuman Pedoman', 'Media siber wajib mencantumkan Pedoman Pemberitaan Media Siber ini di medianya secara mudah diakses oleh pengguna.'],
            ['9. Sengketa', 'Penilaian akhir atas sengketa mengenai pelaksanaan Pedoman Pemberitaan Media Siber ini diselesaikan oleh Dewan Pers.'],
          ].map(([judul, isi]) => (
            <div key={judul} className="mt-5">
              <h2 className="font-bold text-zinc-900 mb-1">{judul}</h2>
              <p className="whitespace-pre-line">{isi}</p>
            </div>
          ))}
          <p className="mt-6 text-xs text-zinc-500">
            Jakarta, 3 Februari 2012 — Dewan Pers
          </p>
        </StaticPageLayout>
      </main>
      <Footer categories={categories} />
    </>
  );
}
