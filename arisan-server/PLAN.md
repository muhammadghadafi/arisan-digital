# PLAN: Arisan Digital (Server)

## Ide project
Aplikasi arisan digital. Admin membuat grup arisan (nominal, periode, jumlah slot), anggota gabung lewat kode undangan. Tiap putaran anggota upload bukti bayar, admin verifikasi (dibantu AI). Setelah semua lunas, kocokan dilakukan live dan ditonton semua anggota (Socket.io). Reminder email otomatis H-1 jatuh tempo.

## Entitas + kolom
| Tabel | Kolom |
|---|---|
| User | name, email (unique), password, phoneNumber |
| Group | name, amount, period (weekly/monthly), totalSlot, inviteCode (unique), status (open/running/finished), startDate, adminId |
| Membership | userId, groupId |
| Round | groupId, roundNumber, dueDate, winnerId (nullable), drawnAt |
| Payment | roundId, userId, amount, proofUrl, status (pending/verified/rejected), aiNote |

## Relasi
- User hasMany Group (foreignKey `adminId`)
- User belongsToMany Group through Membership
- Group hasMany Round, Round belongsTo Group
- Round hasMany Payment, Payment belongsTo Round
- User hasMany Payment, Payment belongsTo User
- Round belongsTo User sebagai pemenang (foreignKey `winnerId`)

## Role + hak akses
Role per grup, bukan global.
- **Admin grup** (`Group.adminId`): edit/hapus grup (saat open), kick anggota, mulai arisan, verifikasi pembayaran, kocok.
- **Anggota** (ada di Membership): lihat detail grup & putaran, upload bukti bayar.
- Middleware: `isGroupMember`, `isGroupAdmin`.

## Aturan bisnis
- Join hanya saat grup `open` dan slot belum penuh; tidak boleh join dua kali.
- Start hanya kalau jumlah anggota = `totalSlot` → generate semua Round + `dueDate` sesuai `period`, status grup `running`.
- Satu pembayaran per anggota per putaran (yang `rejected` boleh upload ulang).
- Kocok hanya kalau semua pembayaran putaran itu `verified`; pemenang diacak dari anggota yang belum menang; pakai transaction.
- Putaran terakhir: sisa satu anggota otomatis menang, grup `finished`.

## Keputusan saat pengerjaan
- Pembuat grup otomatis jadi anggota pertama, dan tidak bisa mengeluarkan dirinya sendiri.
- `startDate` = jatuh tempo putaran 1. Kalau sudah lewat saat mau start, admin harus mengubahnya dulu.
- Kocok harus berurutan per putaran.
- Status pembayaran masih bisa diubah admin selama putarannya belum dikocok.
- `proofUrl` dan `aiNote` hanya terlihat oleh admin dan pemilik pembayaran. Nomor HP anggota hanya untuk admin.
- Socket: user otomatis masuk room semua grupnya saat connect, jadi tidak ada event khusus untuk masuk room.
- Login dibatasi 10 kali salah per 15 menit, dihitung per IP + email, supaya anggota di wifi yang sama tidak saling memblokir.
- Model Gemini: `gemini-3.5-flash-lite` (`gemini-2.5-flash` sudah dimatikan 1 Desember 2026).

## Endpoint
| Method | Path | Akses |
|---|---|---|
| POST | /users/register | public |
| POST | /users/login | public |
| GET | /pub/groups/:inviteCode | public |
| GET | /groups | login |
| POST | /groups | login |
| POST | /groups/join | login |
| GET | /groups/:id | anggota |
| PUT | /groups/:id | admin (open) |
| DELETE | /groups/:id | admin (open) |
| DELETE | /groups/:id/members/:userId | admin (open) |
| PATCH | /groups/:id/start | admin |
| GET | /rounds/:id | anggota |
| POST | /rounds/:id/payments | anggota |
| POST | /rounds/:id/draw | admin |
| PATCH | /payments/:id | admin |

## Socket.io
- Room `group-<id>`
- Event: `draw:start`, `draw:result`, `payment:updated`

## Fitur
- Inti: upload bukti (multer + Cloudinary), kocokan live (Socket.io), dashboard (total terkumpul, siapa belum bayar)
- Tambahan: testing jest, AI cek bukti transfer (Gemini), reminder H-1 (node-cron + Resend)

## Library
express, cors, dotenv, sequelize, pg, bcryptjs, jsonwebtoken, multer, cloudinary, socket.io, @google/genai, node-cron, resend, helmet, express-rate-limit, morgan
Dev: sequelize-cli, jest, supertest

## Struktur folder
```
arisan-server/
├── bin/www.js
├── app.js
├── config/config.json
├── routes/        index.js, userRoutes.js, publicRoutes.js, groupRoutes.js, roundRoutes.js, paymentRoutes.js
├── controllers/   userController.js, publicController.js, groupController.js, roundController.js, paymentController.js
├── services/      aiService.js, reminderService.js
├── middlewares/   authentication.js, isGroupMember.js, isGroupAdmin.js, rateLimiter.js, errorHandler.js
├── helpers/       bcrypt.js, jwt.js, generateInviteCode.js
├── utils/         multer.js, cloudinary.js, gemini.js, resend.js, socket.js
├── models/ migrations/ seeders/ data/
├── tests/
├── .env  env-template.txt  .gitignore
└── README.md
```

## Urutan kerja
- [x] Setup project, install dependency, sequelize init
- [x] Model + migration + validasi (User, Group, Membership, Round, Payment)
- [x] Seeder + akun demo
- [x] Helpers + middlewares (authentication, isGroupMember, isGroupAdmin, errorHandler)
- [x] User: register, login
- [x] Group: CRUD, join, kick, start (generate putaran)
- [x] Payment: upload bukti + verifikasi
- [x] Round: detail + kocok (transaction)
- [x] Socket.io: room grup, event kocokan dan pembayaran
- [x] AI cek bukti transfer (belum dicoba dengan API key asli)
- [x] Reminder H-1 (cron + email) (belum dicoba dengan API key asli)
- [x] Test semua endpoint (sukses + gagal)
- [x] Cek keamanan, npm audit
- [x] helmet, batas percobaan login, log request
- [x] Tes manual oleh user
- [x] README
- [ ] Deploy (Render + Neon)
- [x] Client React (lihat bagian Client di bawah)

# Client (`arisan-client/`)

## Keputusan
- Satu client untuk admin dan anggota, karena role berlaku per grup (`group.adminId === user.id`).
- Tema: kue lapis, jajanan khas arisan (hijau pandan + merah muda). Satu putaran = satu lapis, kue utuh = arisan selesai. Mode gelap memakai warna ketan hitam.
- Socket tersambung sekali di `BaseLayout`, jadi kocokan live muncul di halaman mana pun.
- Belum login atau sesi habis: diarahkan ke `/login`, setelah masuk kembali ke halaman semula (penting untuk link dari WhatsApp).
- Pesan server (bahasa Inggris) diterjemahkan di `helpers/message.js`.

## Halaman
| Path | File | Akses |
|---|---|---|
| / | Home (landing page) | public |
| /login | Login | public |
| /register | Register | public |
| /join/:inviteCode | JoinGroup (preview undangan) | public, gabung butuh login |
| /dashboard | Dashboard (daftar grup) | login |
| /groups/add | AddGroup | login |
| /groups/:id | DetailGroup | anggota |
| /groups/:id/edit | EditGroup | admin |
| /rounds/:id | DetailRound (bayar, verifikasi, kocok live) | anggota |
| * | NotFound | public |

## Komponen
Navbar, Button, Loading, EmptyState, ConfirmModal, GroupCard, GroupForm, RupiahInput, StatusBadge, LayerCake, RoundList, PaymentList, UploadProof, DrawModal

## Fitur tambahan
- Tombol akun demo di Login (`VITE_DEMO_MODE=true`)
- Undangan dan tagihan lewat WhatsApp
- Confetti saat pemenang keluar
- Mode gelap (Context)

## Library
react, react-router, axios, tailwindcss, toastify-js, socket.io-client, lucide-react, browser-image-compression, canvas-confetti, @fontsource-variable/atkinson-hyperlegible-next

## Urutan kerja
- [x] Setup Vite, tema, helpers, socket
- [x] Komponen dasar + LayerCake
- [x] Home, Login, Register, NotFound
- [x] Dashboard, AddGroup, EditGroup, JoinGroup
- [x] DetailGroup (undangan, anggota, mulai, hapus)
- [x] DetailRound (upload bukti, verifikasi, tagih WhatsApp)
- [x] Kocok live (DrawModal + socket + confetti)
- [x] Lint, build, npm audit
- [x] Tes alur lengkap di browser (HP + desktop, terang + gelap)
- [x] README
- [ ] Tes manual oleh user
- [ ] Deploy (Vercel)
