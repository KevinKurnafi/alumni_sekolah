# Alumni Sekolah

Aplikasi alumni sekolah dengan backend Node.js + Express, view server-rendered EJS, dan database MySQL. UI dibuat mobile-first untuk direktori alumni, verifikasi akun, kabar alumni, event, lowongan, dan dashboard admin.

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

- Alumni daftar dan masuk status `pending`.
- Admin memverifikasi alumni.
- Alumni yang sudah `approved` bisa mengakses direktori, feed, event, lowongan, dan profil.
- Admin bisa melihat statistik dan memproses verifikasi.
