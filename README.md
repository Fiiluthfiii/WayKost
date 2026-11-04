# WebGIS PETANG

Next.js 14 (App Router) + Prisma + PostgreSQL + MapLibre GL.
Admin upload GeoJSON (titik/pin, garis, poligon) → tersimpan di database → tampil sebagai layer di dashboard warga.

## Menjalankan

```bash
cp .env.example .env          # lalu isi AUTH_SECRET (openssl rand -base64 32)
docker compose up -d          # PostgreSQL (atau pakai Postgres Anda sendiri)
npm install
npx prisma migrate dev --name init
npm run db:seed               # membuat akun admin dari ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev
```

- Dashboard warga : http://localhost:3000/dashboard
- Admin           : http://localhost:3000/admin  (login dulu)
- File contoh     : `sample/BATIMETRI.geojson` (poligon, UTM EPSG:32748)
                    `sample/FASILITAS_titik.geojson` (titik/pin)
                    `sample/JALUR_garis.geojson` (garis)
                    `sample/CAMPURAN.geojson` (titik + garis + poligon dalam satu file)
- Uji otomatis    : `npm run test:all`

## Alur

1. Admin login → upload `.geojson` di `/admin`.
2. `src/lib/geojson.ts` memvalidasi dan menormalkan file:
   reproyeksi UTM → WGS84, buang Z, perbaiki self-intersection,
   tambah `depth_min`, `depth_max`, `label`, `color`, `status`, `status_color`
   bila ada atribut `KEDALAMAN`.
3. Hasil disimpan di tabel `Dataset` (kolom `geojson` bertipe JSON).
4. Dashboard mengambil layer aktif. Poligon diwarnai dari properti `color`, garis digambar
   dengan outline putih, dan titik tampil sebagai pin berwarna. Klik fitur untuk melihat popup
   (nama, atribut, kedalaman/status, panjang garis, atau koordinat titik); arahkan kursor ke
   pin/garis untuk tooltip nama.

## Jenis geometri yang didukung

| Jenis | Tampilan | Catatan |
|---|---|---|
| Point / MultiPoint | pin | warna dari pilihan admin, atribut `color`, atau merah bawaan |
| LineString / MultiLineString | garis + outline putih | titik kembar dibuang, panjang dihitung otomatis |
| Polygon / MultiPolygon | area berwarna | self-intersection diperbaiki |
| GeometryCollection | diratakan | tiap bagian jadi fitur sendiri |

Input boleh berupa FeatureCollection, satu Feature, atau satu geometri. Atribut `nama`/`name`/`judul`
dipakai sebagai judul popup. Tidak perlu migrasi database untuk fitur titik/garis.

## Struktur

```
prisma/schema.prisma            model User & Dataset
prisma/seed.ts                  buat akun admin
src/middleware.ts               lindungi /admin dan /api/admin
src/lib/config.ts               BATAS AMAN/WASPADA/BAHAYA + warna (ubah di sini)
src/lib/geojson.ts              validasi + reproyeksi + perbaikan geometri
src/app/api/datasets            GET daftar layer publik
src/app/api/datasets/[id]/geojson   GET geojson satu layer (publik)
src/app/api/admin/datasets      GET/POST (upload)      [admin]
src/app/api/admin/datasets/[id] PATCH/DELETE           [admin]
src/app/api/auth/login|logout   sesi admin (JWT di cookie httpOnly)
src/components/MapView.tsx      peta MapLibre
src/components/DashboardClient  sidebar layer, legenda, statistik
```

## Catatan penting

- Batas aman/waspada/bahaya di `src/lib/config.ts` hanyalah contoh.
  Tentukan batas sebenarnya bersama instansi terkait sebelum dipublikasikan.
- Peta dasar memakai tile OpenStreetMap (cocok untuk pengembangan). Untuk produksi,
  gunakan penyedia tile sendiri.
- Data disimpan sebagai JSON. Jika nanti butuh query spasial (mis. "titik ini masuk zona
  mana"), pindahkan ke PostGIS.
- Ganti `ADMIN_PASSWORD` dan `AUTH_SECRET` sebelum deploy.
