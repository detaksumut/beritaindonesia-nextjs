# Panduan Reuse Template Portal Berita (Multi-Site)

Template Next.js + Neon PostgreSQL ini dirancang agar **1 kode sumber** bisa dipakai ulang untuk seluruh jaringan situs berita Anda:
- `beritaindonesia.news`
- `msri.site`
- `rakyatbersuara.tech`
- `rakyatbersuara.info`
- `rakyatbersuara.online`
- `mimbarrakyat.online`

## Cara Clone untuk Situs Baru

1. **Copy folder project** ini ke folder baru, misalnya `D:\Users\rakyatbersuara-nextjs`.
2. **Buat Project baru di Neon** (`console.neon.tech`) dan salin `DATABASE_URL`-nya.
3. **Edit `.env.local`** (dan Environment Variables di Vercel):
   - `DATABASE_URL` → Connection string Neon situs tersebut
   - `NEXT_PUBLIC_SITE_NAME` → Nama media (mis. `Rakyat Bersuara`)
   - `NEXT_PUBLIC_SITE_TAGLINE` → Slogan situs
   - `NEXT_PUBLIC_SITE_COLOR` → Warna aksen hex (mis. `#1e40af` biru, `#047857` hijau, `#b91c1c` merah)
   - `NEXT_PUBLIC_SITE_URL` → Domain lengkap (mis. `https://rakyatbersuara.tech`)
   - `NEXT_PUBLIC_SITE_LOGO` → Opsional, path logo di `/logo.png`
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD` → Login admin situs tersebut
   - `JWT_SECRET` → String acak unik per situs
4. **Push schema & buat admin**:
   ```bash
   node scripts/push-schema.mjs
   ```
5. **Sesuaikan path backup di `scripts/migrate-2026.mjs` dan `scripts/copy-images-2026.mjs`**, lalu jalankan:
   ```bash
   node scripts/migrate-2026.mjs
   node scripts/copy-images-2026.mjs
   ```
6. **Deploy ke Vercel** dan arahkan DNS domain dari Hostinger ke Vercel (`A 76.76.21.21` & `CNAME cname.vercel-dns.com`).
