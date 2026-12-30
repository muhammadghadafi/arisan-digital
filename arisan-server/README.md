# Arisan Digital — Server

REST API untuk mengelola arisan. Admin membuat grup (nominal, periode, jumlah slot), anggota gabung lewat kode undangan. Tiap putaran anggota mengupload bukti bayar dan admin memverifikasinya dengan bantuan AI. Setelah semua lunas, kocokan dilakukan live dan ditonton semua anggota lewat Socket.io.

Client-nya ada di [arisan-client](../arisan-client/README.md).

> Demo: belum dideploy.

## Fitur

- **Grup arisan**: buat, edit, gabung lewat kode undangan, keluarkan anggota, lalu mulai. Semua putaran dan tanggal jatuh temponya dibuat otomatis (mingguan atau bulanan).
- **Upload bukti bayar** ke Cloudinary (JPG, PNG, atau WEBP, maksimal 2 MB).
- **AI membaca bukti transfer** dengan Gemini dan menulis catatan untuk admin: nominalnya sesuai atau tidak, dan tanggal transaksinya. Keputusan tetap di admin.
- **Dashboard putaran**: total terkumpul dan siapa yang belum bayar.
- **Kocokan live** (Socket.io): pemenang diacak dari anggota yang belum pernah menang, hasilnya muncul bersamaan di semua layar.
- **Reminder email H-1** jatuh tempo, setiap hari jam 08.00 WIB, hanya untuk anggota yang belum bayar.

## Tech stack

| Bagian | Library |
|---|---|
| Server | Node.js 22+, Express 5 |
| Database | PostgreSQL, Sequelize 6 |
| Auth | jsonwebtoken, bcryptjs |
| Upload | multer, Cloudinary |
| Realtime | Socket.io |
| AI | @google/genai (Gemini) |
| Email terjadwal | node-cron, Resend |
| Keamanan & log | helmet, express-rate-limit, cors, morgan |
| Testing | Jest, Supertest |

## ERD

```mermaid
erDiagram
    User ||--o{ Group : "admin"
    User ||--o{ Membership : "ikut"
    Group ||--o{ Membership : "punya anggota"
    Group ||--o{ Round : "punya putaran"
    User |o--o{ Round : "pemenang"
    Round ||--o{ Payment : "punya pembayaran"
    User ||--o{ Payment : "membayar"

    User {
        int id PK
        string name
        string email UK
        string password
        string phoneNumber
    }
    Group {
        int id PK
        string name
        int amount "nominal per putaran"
        string period "weekly / monthly"
        int totalSlot
        string inviteCode UK
        string status "open / running / finished"
        date startDate "jatuh tempo putaran 1"
        int adminId FK
    }
    Membership {
        int id PK
        int userId FK
        int groupId FK
    }
    Round {
        int id PK
        int groupId FK
        int roundNumber
        date dueDate
        int winnerId FK "kosong sebelum dikocok"
        datetime drawnAt
    }
    Payment {
        int id PK
        int roundId FK
        int userId FK
        int amount
        string proofUrl
        string status "pending / verified / rejected"
        text aiNote
    }
```

## Menjalankan di lokal

Butuh Node.js 22+ dan PostgreSQL. Sesuaikan username dan password database di `config/config.json`.

```bash
npm install
cp env-template.txt .env        # lalu isi, minimal SECRET_KEY
npx sequelize-cli db:create
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev                     # http://localhost:3000
```

Menjalankan test (layanan luar di-mock, tidak butuh API key):

```bash
npm run dbTest
npm run migrateTest
npm test
```

Mengembalikan data demo ke kondisi awal:

```bash
npx sequelize-cli db:seed:undo:all
npx sequelize-cli db:seed:all
```

## Env

Lihat `env-template.txt`.

| Nama | Wajib | Keterangan |
|---|---|---|
| `SECRET_KEY` | ya | rahasia JWT |
| `PORT` | | default 3000 |
| `NODE_ENV` | production | `production` |
| `DATABASE_URL` | production | URL PostgreSQL (Neon) |
| `CLIENT_URL` | production | domain client, untuk CORS dan link di email |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | production | upload bukti bayar. Kosong → upload gagal (500), fitur lain tetap jalan |
| `GEMINI_API_KEY` | | catatan AI. Kosong → pembayaran masuk tanpa catatan |
| `RESEND_API_KEY`, `EMAIL_FROM` | | reminder email. Kosong → reminder dilewati |

Catatan:

- Di free tier Gemini, data yang dikirim bisa dipakai Google untuk mengembangkan produknya. Untuk dipakai sungguhan, gunakan paid tier karena bukti transfer berisi data pribadi.
- `EMAIL_FROM` untuk percobaan: `Arisan Digital <onboarding@resend.dev>` (hanya bisa mengirim ke email akun Resend sendiri). Untuk mengirim ke semua orang, verifikasi domain di Resend.

## Akun demo

| Email | Password | Peran |
|---|---|---|
| admin@demo.com | admin12345 | admin "Arisan RT 05" dan "Arisan Keluarga Besar" |
| anggota@demo.com | anggota12345 | anggota "Arisan RT 05", admin "Arisan Kantor Lantai 3" |

Akun lain: `siti@demo.com`, `agus@demo.com`, `dewi@demo.com`, `hendra@demo.com`, `maya@demo.com`, `joko@demo.com` (password `anggota12345`).

## Aturan arisan

- Role berlaku **per grup**. Pembuat grup menjadi admin sekaligus anggota pertamanya.
- Gabung hanya saat grup `open` dan slot masih ada. Edit, hapus, dan mengeluarkan anggota juga hanya saat `open`.
- Arisan bisa dimulai kalau jumlah anggota sama dengan `totalSlot` dan `startDate` belum lewat. Putaran 1 jatuh tempo di `startDate`.
- Satu pembayaran per anggota per putaran. Hanya bukti yang ditolak yang boleh diupload ulang.
- Status pembayaran masih bisa diubah admin selama putarannya belum dikocok.
- Kocok harus berurutan dan hanya kalau semua pembayaran putaran itu `verified`. Setiap anggota menang satu kali.
- Setelah putaran terakhir dikocok, grup menjadi `finished`.

## Aturan umum

- Endpoint private butuh header `Authorization: Bearer <access_token>`. Token berlaku 1 hari.
- Body berupa JSON, kecuali upload bukti bayar (`multipart/form-data`).
- Login dibatasi 10 kali salah per 15 menit, dihitung per IP + email. Login yang berhasil tidak dihitung.

### Error

| Status | Body |
|---|---|
| 400 | `{ "message": "Validation error", "errors": [{ "field": "name", "message": "Name is required" }] }` |
| 400 | `{ "message": "Invalid input" }` atau pesan spesifik, misal `"Group is already full"` |
| 401 | `{ "message": "invalid username or email or password" }` (login gagal) |
| 401 | `{ "message": "Please login first" }` (token tidak ada / salah / kedaluwarsa) |
| 403 | `{ "message": "You dont have any access" }` |
| 404 | `{ "message": "Data not found" }` |
| 429 | `{ "message": "Too many login attempts, please try again in 15 minutes" }` |
| 500 | `{ "message": "Internal Server Error" }` |

## Endpoint

| Method | Path | Akses |
|---|---|---|
| POST | `/users/register` | public |
| POST | `/users/login` | public |
| GET | `/pub/groups/:inviteCode` | public |
| GET | `/groups` | login |
| POST | `/groups` | login |
| POST | `/groups/join` | login |
| GET | `/groups/:id` | anggota |
| PUT | `/groups/:id` | admin, grup `open` |
| DELETE | `/groups/:id` | admin, grup `open` |
| DELETE | `/groups/:id/members/:userId` | admin, grup `open` |
| PATCH | `/groups/:id/start` | admin |
| GET | `/rounds/:id` | anggota |
| POST | `/rounds/:id/payments` | anggota |
| POST | `/rounds/:id/draw` | admin |
| PATCH | `/payments/:id` | admin |

### POST /users/register

Body: `{ "name", "email", "password", "phoneNumber" }`. Password 8 sampai 72 karakter, nomor HP 9 sampai 15 angka.

```json
{
  "message": "Success register",
  "user": { "id": 9, "name": "Putra Wibowo", "email": "putra@mail.com", "phoneNumber": "081234567890" }
}
```

### POST /users/login

Body: `{ "email", "password" }`

```json
{
  "message": "Success login",
  "access_token": "<jwt>",
  "user": { "id": 1, "name": "Rina Marlina", "email": "admin@demo.com" }
}
```

### GET /pub/groups/:inviteCode

Info singkat sebelum gabung, tanpa data anggota.

```json
{
  "message": "Success read group with invite code KELUARGA",
  "group": {
    "id": 3,
    "name": "Arisan Keluarga Besar",
    "amount": 250000,
    "period": "monthly",
    "totalSlot": 6,
    "status": "open",
    "startDate": "2027-06-01",
    "admin": { "name": "Rina Marlina" }
  },
  "totalMember": 3
}
```

### GET /groups

Semua grup yang diikuti user: `{ message, groups: [{ id, name, amount, period, totalSlot, inviteCode, status, startDate, adminId, members: [{ id, name }] }] }`

### POST /groups

Body: `{ "name", "amount", "period", "totalSlot", "startDate" }`

- `amount`: angka, minimal 1000
- `period`: `weekly` atau `monthly`
- `totalSlot`: angka, minimal 2
- `startDate`: `YYYY-MM-DD`, tidak boleh sudah lewat

Response 201: `{ message, group }`. `inviteCode` dibuat otomatis.

### POST /groups/join

Body: `{ "inviteCode" }` → 201 `{ message, group }`

Error 400: `"You already joined this group"`, `"Group is not open anymore"`, `"Group is already full"`.

### GET /groups/:id

`phoneNumber` anggota hanya muncul untuk admin.

```json
{
  "message": "Success read group with id 1",
  "group": {
    "id": 1,
    "name": "Arisan RT 05",
    "amount": 100000,
    "period": "monthly",
    "totalSlot": 5,
    "inviteCode": "RTLMAJYA",
    "status": "running",
    "startDate": "2026-11-10",
    "adminId": 1,
    "admin": { "id": 1, "name": "Rina Marlina" },
    "members": [{ "id": 4, "name": "Agus Wijaya" }],
    "rounds": [
      {
        "id": 1,
        "roundNumber": 1,
        "dueDate": "2026-11-10",
        "drawnAt": "2026-11-10T13:00:00.000Z",
        "winner": { "id": 3, "name": "Siti Rahmawati" }
      },
      { "id": 3, "roundNumber": 3, "dueDate": "2027-01-10", "drawnAt": null, "winner": null }
    ]
  }
}
```

### PUT /groups/:id

Body sama seperti `POST /groups`. Field yang tidak dikirim tidak berubah. `totalSlot` tidak boleh kurang dari jumlah anggota.

### DELETE /groups/:id dan DELETE /groups/:id/members/:userId

Response 200: `{ message }`. Admin tidak bisa mengeluarkan dirinya sendiri.

### PATCH /groups/:id/start

Tanpa body. Response 200: `{ message, group, rounds: [{ id, roundNumber, dueDate }] }`

### GET /rounds/:id

`proofUrl` dan `aiNote` hanya terlihat oleh admin dan pemilik pembayaran. `unpaidMembers` berisi anggota yang belum upload atau buktinya ditolak.

```json
{
  "message": "Success read round with id 6",
  "round": {
    "id": 6,
    "groupId": 2,
    "roundNumber": 1,
    "dueDate": "2027-01-04",
    "drawnAt": null,
    "winner": null,
    "payments": [
      {
        "id": 16,
        "userId": 2,
        "amount": 50000,
        "proofUrl": "https://res.cloudinary.com/...",
        "status": "verified",
        "aiNote": "Bukti transfer terbaca, nominal Rp50.000 sesuai.",
        "user": { "id": 2, "name": "Budi Santoso" }
      }
    ]
  },
  "dashboard": {
    "totalCollected": 50000,
    "totalTarget": 200000,
    "unpaidMembers": [{ "id": 6, "name": "Hendra Saputra" }]
  }
}
```

### POST /rounds/:id/payments

`multipart/form-data` dengan field `image`. Nominal diambil dari grup, bukan dari body.

Response 201: `{ message, payment: { id, roundId, userId, amount, proofUrl, status, aiNote } }`

Error 400: `"Please upload an image"`, `"Only JPG, PNG, or WEBP images are allowed"`, `"Image size max 2 MB"`, `"Image cannot be read, please upload another image"`, `"You already sent payment for this round"`.

### PATCH /payments/:id

Body: `{ "status": "verified" }` atau `{ "status": "rejected" }` → 200 `{ message, payment }`

### POST /rounds/:id/draw

Tanpa body. Response datang setelah animasi selesai (sekitar 4 detik), bersamaan dengan event `draw:result`.

```json
{
  "message": "Success draw round with id 3",
  "round": {
    "id": 3,
    "roundNumber": 3,
    "drawnAt": "2027-01-10T13:00:00.000Z",
    "winner": { "id": 2, "name": "Budi Santoso" }
  }
}
```

Error 400: `"All payments must be verified first"`, `"Previous round is not drawn yet"`, `"Round is already drawn"`.

## Socket.io

Hubungkan dengan token login. Token salah → event `connect_error` dengan pesan `Please login first`.

```js
const socket = io(baseUrl, { auth: { token } })
```

User otomatis masuk ke room semua grup yang diikutinya, jadi client cukup mendengarkan event dan mencocokkan `groupId`.

| Event | Data |
|---|---|
| `payment:updated` | `{ groupId, roundId, paymentId, userId, status }` |
| `draw:start` | `{ groupId, roundId, roundNumber, candidates: [{ id, name }] }`, mulai animasi |
| `draw:result` | `{ groupId, roundId, roundNumber, winner: { id, name } }`, sekitar 4 detik kemudian |

## Deploy (Render + Neon)

1. Buat project di [Neon](https://neon.tech) dengan region `AWS Asia Pacific (Singapore)`. Klik **Connect**, matikan **Connection pooling** (migrasi butuh koneksi langsung), lalu salin connection string-nya.
2. Di [Render](https://render.com), buat **Web Service** dari repo ini:
   - Region: Singapore, supaya dekat dengan database
   - Root Directory: `arisan-server`
   - Build Command: `npm install --include=dev && npx sequelize-cli db:migrate`
   - Start Command: `npm start`
   - Compute: Free
3. Isi env sesuai tabel di atas, termasuk `NODE_ENV=production`. `CLIENT_URL` boleh diisi `http://localhost:5173` dulu sampai client dideploy.
4. Data demo (opsional), jalankan sekali dari laptop lewat PowerShell, lalu tutup terminalnya:

```powershell
$env:NODE_ENV = "production"
$env:DATABASE_URL = "<connection string Neon>"
npx sequelize-cli db:seed:all
```

`--include=dev` diperlukan karena `sequelize-cli` ada di devDependencies.

5. Buka URL server, lalu lihat IP yang tercatat di log Render. Kalau bukan IP kamu (cek di [api.ipify.org](https://api.ipify.org)), naikkan angka `trust proxy` di `app.js` satu per satu sampai cocok. Angka ini dipakai untuk batas percobaan login.

**Reminder di Render gratis**: server tidur setelah 15 menit tanpa request, jadi reminder jam 08.00 tidak akan jalan kalau server sedang tidur. Solusinya, buat jadwal di [cron-job.org](https://cron-job.org) yang membuka URL server setiap hari jam 07.55 WIB.
