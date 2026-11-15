# WayKost

WayKost adalah sistem pendataan dan pemetaan kost untuk Dusun 7, Desa Way Huwi. Dashboard peta dan logika upload/validasi GeoJSON dari proyek WebGIS sebelumnya tetap dipertahankan sebagai fitur spasial pendukung.

## Fitur

- Beranda, daftar kost, pencarian/filter tipe, dan halaman detail publik.
- Peta publik di `/peta` serta dashboard GeoJSON di `/dashboard`.
- Dashboard admin `/admin/kost` untuk data kost, status Draft/Terbit, fasilitas, koordinat, dan privasi kontak.
- Upload serta pengelolaan file GeoJSON tetap tersedia di `/admin`.
- API publik `/api/kost`, `/api/kost/[slug]`, `/api/peta` dan API admin `/api/admin/kost`.

## Menjalankan

```powershell
Copy-Item .env.example .env
npm install
npx prisma generate
npm run dev
```

Isi `DATABASE_URL` dengan PostgreSQL yang aktif. Untuk membuat tabel baru setelah schema ditinjau:

```powershell
npx prisma migrate dev --name add_kost
```

## Halaman penting

| URL | Fungsi |
| --- | --- |
| `/` | Beranda WayKost |
| `/kost` | Daftar dan pencarian kost |
| `/kost/[slug]` | Detail kost |
| `/peta` | Dashboard peta publik |
| `/dashboard` | Dashboard peta GeoJSON yang dipertahankan |
| `/admin/login` | Login admin |
| `/admin/kost` | Kelola data kost |
| `/admin` | Upload dan kelola layer GeoJSON |

Model kost berada di `prisma/schema.prisma`; normalizer GeoJSON tetap berada di `src/lib/geojson.ts`.

## Verifikasi

```powershell
npm run typecheck
npm run test:all
npm run build
```

Jangan menyimpan `.env` atau secret ke repository. Untuk database yang sudah berisi data, backup terlebih dahulu dan gunakan migration yang sudah direview.
