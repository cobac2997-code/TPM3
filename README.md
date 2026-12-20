# TerraPulse - Bio-Habitat & Rare Specimen Lab (Production-Ready API)

**BNCC TPM Back End - Mini Project 3.** Pengembangan lanjutan dari API TerraPulse Week 2 menjadi sistem yang siap rilis (*production-ready*) dengan **Autentikasi JWT**, **Otorisasi Kepemilikan Data (Ownership)**, **Rate Limiting**, **Upload Gambar via Multer**, dan **Notifikasi Welcome Email via Nodemailer + Mailtrap**.

## Fitur Baru Week 3

1. **Model `User` & Ownership (1-to-N)**
   - Satu `User` dapat memiliki banyak `Specimen` (`userId` FK pada tabel `specimens`).
   - Operasi `PUT`, `PATCH`, dan `DELETE` pada `/api/specimens/:id` memverifikasi kepemilikan. Akses lintas pengguna ditolak dengan status `403 Forbidden`.
2. **Autentikasi JWT & Rate Limiting**
   - `POST /api/auth/register` (password di-hash menggunakan `bcrypt`, dilanjutkan pengiriman welcome email).
   - `POST /api/auth/login` (mengembalikan JWT Bearer token).
   - `GET /api/auth/me` (mengembalikan profil pengguna dari token aktif).
   - `express-rate-limit` pada `/api/auth/login` dan `/api/auth/register` untuk mencegah serangan *brute-force*.
   - Middleware `authMiddleware` membedakan error token hilang, token tidak valid, dan token kedaluwarsa (`401 Unauthorized`).
3. **Upload Gambar Spesimen (Multer)**
   - Mendukung `multipart/form-data` pada `POST /api/specimens`, `PUT /api/specimens/:id`, dan `PATCH /api/specimens/:id` dengan field `image`.
   - Validasi format gambar (`JPG`, `JPEG`, `PNG`, `WEBP`, `GIF`) dan ukuran maksimum (default `2 MB`).
   - **Siklus File**:
     - Menyimpan file ke folder `uploads/` dan path publik (`/uploads/<filename>`) ke kolom `imagePath` di Prisma.
     - Menghapus file lama secara otomatis saat pengguna mengganti gambar spesimen, dan saat spesimen dihapus.
     - Menghapus file yang baru diunggah jika validasi, ownership check, atau query database gagal.
4. **Integrasi Email (Nodemailer & Mailtrap)**
   - Mengirimkan welcome email otomatis tepat setelah registrasi berhasil.
   - Menggunakan `try...catch` dan timeout agar aplikasi tidak crash apabila server SMTP Mailtrap tidak tersedia atau belum dikonfigurasi.

## Struktur Proyek

```text
TPM_BE_MiniProject3_HafizhSyahputraNizuar_BE/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js                # 2 user kurator, 5 biome, 24 specimen
├── src/
│   ├── config/
│   │   ├── app.config.js
│   │   ├── mailer.js
│   │   └── multer.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── biomeController.js
│   │   └── specimenController.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── authRoutes.js
│   │   ├── biomeRoutes.js
│   │   └── specimenRoutes.js
│   ├── middlewares/
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   ├── rateLimiter.js
│   │   ├── upload.js
│   │   └── validator.js
│   └── utils/
│       ├── prismaClient.js
│       └── response.js
├── public/                    # Frontend UI terintegrasi Auth & Upload Gambar
├── uploads/
│   └── .gitkeep
├── app.js
├── server.js
├── postman_collection.json
├── .env.example
├── .gitignore
└── package.json
```

## Cara Menjalankan

Prasyarat: Node.js 20+ dan MySQL/MariaDB aktif (mis. XAMPP, jalankan modul **MySQL**).

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment
copy .env.example .env        # Windows. macOS/Linux: cp .env.example .env
# Sesuaikan DATABASE_URL, JWT_SECRET, dan kredensial Mailtrap Sandbox di .env

# 3. Jalankan migrasi Prisma dan seeder
npm run db:migrate
npm run db:seed

# 4. Jalankan server
npm start                     # atau: npm run dev
```

Buka **http://localhost:3000** untuk antarmuka web, atau akses REST API di `http://localhost:3000/api`.

Akun kurator hasil seed untuk pengujian cepat:
- `aria.botani@terrapulse.lab` / `terrapulse123`
- `bima.orchid@terrapulse.lab` / `terrapulse123`

## Variabel Environment

| Variabel                    | Keterangan                                                                  |
| --------------------------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`              | URL koneksi MySQL (`mysql://USER:PASSWORD@HOST:PORT/NAMA_DB`)               |
| `PORT`                      | Port server Express (default `3000`)                                        |
| `CORS_ORIGINS`              | Daftar origin frontend yang diizinkan, dipisah koma                         |
| `JWT_SECRET`                | Secret key untuk penandatanganan JWT                                        |
| `JWT_EXPIRES_IN`            | Masa berlaku token JWT (default `1d`)                                       |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Jendela waktu rate limiter auth dalam milidetik (default `900000`)          |
| `AUTH_RATE_LIMIT_MAX`       | Batas percobaan auth per window per IP (default `20`)                       |
| `MAIL_HOST`                 | Host SMTP Mailtrap Sandbox (`sandbox.smtp.mailtrap.io`)                     |
| `MAIL_PORT`                 | Port SMTP Mailtrap (`2525`)                                                 |
| `MAIL_USER`                 | Username Mailtrap Sandbox                                                   |
| `MAIL_PASS`                 | Password Mailtrap Sandbox                                                   |
| `MAIL_FROM`                 | Alamat pengirim email                                                       |

## Endpoint REST API

Base URL: `http://localhost:3000/api`

### Auth (`/auth`)

| Method | Path             | Auth     | Keterangan                                      | Sukses |
| ------ | ---------------- | -------- | ----------------------------------------------- | ------ |
| POST   | `/auth/register` | Publik   | Daftar akun baru + welcome email (rate-limited) | 201    |
| POST   | `/auth/login`    | Publik   | Login dan dapatkan JWT token (rate-limited)     | 200    |
| GET    | `/auth/me`       | Bearer   | Ambil profil pengguna yang sedang login         | 200    |

### Specimens (`/specimens`) — Seluruh route membutuhkan `Authorization: Bearer <token>`

| Method      | Path             | Ownership | Keterangan                                                        | Sukses |
| ----------- | ---------------- | --------- | ----------------------------------------------------------------- | ------ |
| GET         | `/specimens`     | Semua     | Ambil semua spesimen (`search`, `biomeId`, `status`)              | 200    |
| GET         | `/specimens/:id` | Semua     | Detail spesimen beserta info `biome` dan `user`                   | 200    |
| POST        | `/specimens`     | Pembuat   | Tambah spesimen (`application/json` atau `multipart/form-data`)   | 201    |
| PUT / PATCH | `/specimens/:id` | Pemilik   | Ubah spesimen / ganti foto (`403` jika bukan pemilik)             | 200    |
| DELETE      | `/specimens/:id` | Pemilik   | Hapus spesimen beserta file fotonya (`403` jika bukan pemilik)    | 204    |

### Biomes (`/biomes`)

| Method      | Path          | Auth   | Keterangan                                            | Sukses |
| ----------- | ------------- | ------ | ----------------------------------------------------- | ------ |
| GET         | `/biomes`     | Publik | Daftar semua bioma beserta jumlah spesimen            | 200    |
| GET         | `/biomes/:id` | Publik | Detail bioma beserta daftar spesimennya               | 200    |
| POST        | `/biomes`     | Bearer | Tambah bioma baru                                     | 201    |
| PUT / PATCH | `/biomes/:id` | Bearer | Perbarui bioma                                        | 200    |
| DELETE      | `/biomes/:id` | Bearer | Hapus bioma (`409` bila masih memiliki spesimen)      | 204    |

## Pengujian API

Import `postman_collection.json` ke Postman atau Thunder Client, lalu jalankan lewat **Collection Runner** secara berurutan (Folder 1 sampai 4). Untuk menguji upload file gambar di Postman, buka request `POST Specimen Upload Gambar form-data (Multer)` dan pilih file gambar pada key `image`.
