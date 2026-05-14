# AlumniHub

Platform tracer study dan manajemen alumni untuk sekolah, SMK, SMA, kampus, dan lembaga pendidikan. Backend menggunakan Node.js + Express, view server-rendered EJS, dan database MySQL sesuai fondasi project yang sudah berjalan.

## Setup

1. Install dependency:

   ```bash
   npm.cmd install
   ```

2. Salin konfigurasi:

   ```bash
   copy .env.example .env
   ```

3. Buat database dan tabel:

   ```bash
   mysql -u root -p < database/schema.sql
   ```

4. Buat admin pertama:

   ```bash
   npm.cmd run admin:create
   ```

5. Jalankan app:

   ```bash
   npm.cmd run dev
   ```

Default app berjalan di `http://localhost:3000`.

## Flow MVP

- Landing page SaaS AlumniHub.
- Alumni daftar dan masuk status `pending`.
- Admin memverifikasi alumni.
- Alumni yang sudah `approved` bisa mengakses portal, direktori, feed, event, lowongan, analytics, tracer study, dan profil.
- Admin bisa melihat dashboard sekolah, statistik outcome, tracer study, notifikasi, dan antrian verifikasi.
