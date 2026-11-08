# WebGIS PETANG

WebGIS PETANG adalah aplikasi pemetaan berbasis Next.js 14 App Router, Prisma,
PostgreSQL, dan MapLibre GL. Admin dapat mengunggah GeoJSON titik, garis, atau
poligon. Data disimpan di database dan ditampilkan sebagai layer pada dashboard
warga.

## Persyaratan

- Node.js 18 atau lebih baru
- PostgreSQL yang sudah berjalan
- npm

Salin `.env.example` menjadi `.env`, lalu isi koneksi database dan secret aplikasi.
Jangan memasukkan nilai secret ke Git.

```bash
cp .env.example .env
npm install
npx prisma generate
npm run dev
```

Untuk PowerShell, perintah penyalinan dapat dilakukan dengan:

```powershell
Copy-Item .env.example .env
```

## Penting: database yang sudah berisi data

Langkah normal aplikasi **tidak menggunakan `prisma db push` dan tidak menjalankan
seed**. Dengan begitu data layer, akun, pesan, dan log yang sudah ada tidak
tertimpa oleh proses instalasi.

Sebelum perubahan database apa pun, buat backup terlebih dahulu:

```bash
pg_dump "$DATABASE_URL" > backup-webgis.sql
```

Jika menggunakan PowerShell:

```powershell
pg_dump $env:DATABASE_URL > backup-webgis.sql
```

Untuk database existing, cukup jalankan `npx prisma generate` lalu aplikasi.
Jika deployment memiliki berkas migration yang sudah direview, migration dapat
diterapkan dengan aman menggunakan:

```bash
npx prisma migrate deploy
```

Jangan menggunakan `npx prisma migrate dev`, `npx prisma db push`, atau
`npm run db:seed` pada database existing/produksi. Seed hanya untuk instalasi
baru yang memang membutuhkan data awal dan tidak diperlukan untuk menjalankan
aplikasi.

## Menjalankan aplikasi

```bash
npm run dev
```

Alamat halaman utama:

- Dashboard warga: http://localhost:3000/dashboard
- Login admin: http://localhost:3000/admin/login
- Manajemen layer: http://localhost:3000/admin
- Dashboard super admin: http://localhost:3000/super-admin
- Kelola akun admin: http://localhost:3000/super-admin/accounts
- Log aktivitas: http://localhost:3000/super-admin/activity
- Form pesan/kontak: http://localhost:3000/contact

## Hak akses

### Admin biasa

- Login ke panel admin.
- Mengunggah, mengubah status tampil, dan menghapus layer sesuai izin aplikasi.
- Melihat serta menangani pesan pengguna.
- Melihat aktivitas administrasi.

### Super admin

Super admin memiliki seluruh kemampuan admin biasa, ditambah:

- Membuat akun admin biasa atau super admin.
- Melihat daftar akun administrator.
- Menonaktifkan atau menghapus akun sesuai aturan aplikasi.
- Membuka halaman perubahan kata sandi akun secara terpisah.

## Alur upload GeoJSON

1. Login, lalu buka `/admin`.
2. Unggah file `.geojson`.
3. Aplikasi memvalidasi dan menormalkan geometri di `src/lib/geojson.ts`.
4. Data disimpan pada tabel `Dataset` dan dapat diaktifkan/nonaktifkan dari panel.
5. Layer aktif ditampilkan pada `/dashboard`.

Geometri yang didukung adalah `Point`, `MultiPoint`, `LineString`,
`MultiLineString`, `Polygon`, `MultiPolygon`, dan `GeometryCollection`. Input dapat
berupa `FeatureCollection`, satu `Feature`, atau satu geometri.

Reproyeksi UTM ke WGS84, pembuangan koordinat Z, perbaikan self-intersection,
label, warna, dan atribut kedalaman diproses oleh normalizer GeoJSON. Warna
poligon dapat berasal dari properti `color`/`fill`; warna kedalaman juga dapat
dibentuk dari atribut kedalaman yang dikenali aplikasi.

File contoh:

- `sample/BATIMETRI.geojson` — poligon batimetri, UTM EPSG:32748
- `sample/FASILITAS_titik.geojson` — titik/pin
- `sample/JALUR_garis.geojson` — garis
- `sample/CAMPURAN.geojson` — titik, garis, dan poligon

## Database dan model data

Schema Prisma berada di `prisma/schema.prisma` dan mencakup:

- `User` — akun admin dengan role `ADMIN` atau `SUPER_ADMIN`.
- `Dataset` — layer GeoJSON.
- `Message` — pesan yang dikirim pengguna.
- `ActivityLog` — catatan aktivitas admin.

Koneksi database dibaca dari `DATABASE_URL`. `AUTH_SECRET` harus berupa secret
acak yang kuat dan minimal 32 karakter. `ADMIN_EMAIL` dan `ADMIN_PASSWORD` hanya
digunakan oleh mekanisme inisialisasi yang memang dipilih operator; keduanya
bukan bagian dari langkah startup standar di atas.

## Pengujian dan build

```bash
npm run typecheck
npm run test:all
npm run build
```

Jalankan pengujian setelah perubahan kode atau schema. Untuk produksi, gunakan
`npm run build` kemudian `npm start`.

## Struktur penting

```text
prisma/schema.prisma                         schema database
src/middleware.ts                            proteksi route admin
src/lib/geojson.ts                           validasi dan normalisasi GeoJSON
src/lib/config.ts                            konfigurasi batas dan warna
src/app/admin                                manajemen layer dan pesan
src/app/super-admin/accounts                 manajemen akun administrator
src/app/super-admin/activity                 log aktivitas
src/app/api/auth                             login dan logout
src/app/api/admin                            API layer, pesan, dan aktivitas
src/app/api/super-admin                      API akun administrator
src/components/MapView.tsx                   peta MapLibre
```

## Troubleshooting

Jika Next.js menampilkan `Cannot find module './276.js'` atau modul chunk lain
yang hilang, hentikan server development, bersihkan cache build, lalu jalankan
kembali. Tindakan ini tidak menyentuh database:

```powershell
Remove-Item .next -Recurse -Force
npm run dev
```

Jika login atau pemuatan data gagal, periksa `DATABASE_URL`, PostgreSQL, dan
`AUTH_SECRET`, lalu lihat log terminal aplikasi. Jangan memperbaiki masalah
koneksi dengan menjalankan `db push` atau seed pada database yang sudah berisi
data.

## Catatan produksi

- Ganti seluruh secret contoh sebelum deploy.
- Backup database sebelum migration atau perubahan schema.
- Terapkan migration yang sudah direview dengan `npx prisma migrate deploy`.
- Jangan menyimpan `.env`, password, atau backup database ke repository.
- Tile dasar OpenStreetMap cocok untuk pengembangan; siapkan penyedia tile yang
  sesuai untuk produksi.
