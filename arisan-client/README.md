# Arisan Digital — Client

Aplikasi web untuk arisan: buat grup, ajak anggota lewat WhatsApp, kirim dan cek bukti transfer, lalu kocok live bareng semua anggota. Dibuat nyaman dipakai di HP.

API-nya ada di [arisan-server](../arisan-server/README.md).

> Demo: belum dideploy.

## Fitur

- **Undangan lewat link**: calon anggota melihat aturan arisannya dulu tanpa login, lalu gabung. Bisa dikirim lewat WhatsApp atau disalin.
- **Bukti transfer**: foto di atas 2 MB dikecilkan otomatis sebelum dikirim. Admin melihat foto dan catatan AI, lalu menerima atau menolak.
- **Tagih lewat WhatsApp**: admin membuka chat anggota yang belum bayar dengan pesan yang sudah terisi.
- **Kocok live**: gelas kocokan muncul di layar semua anggota pada waktu yang sama, di halaman mana pun mereka berada.
- **Perubahan langsung tampil**: bukti baru, hasil verifikasi, dan pemenang muncul tanpa refresh (Socket.io).
- **Kue lapis sebagai progres**: satu putaran satu lapis, kue utuh berarti arisan selesai. Di landing page bisa langsung dicoba.
- **Mode gelap** mengikuti pengaturan HP, atau dipilih sendiri lewat tombol di atas. Animasi mati otomatis untuk user yang mengatur *reduce motion*.

## Halaman

| Path | File | Akses |
|---|---|---|
| `/` | Home | public |
| `/login` | Login | public |
| `/register` | Register | public |
| `/join/:inviteCode` | JoinGroup | public, gabung butuh login |
| `/dashboard` | Dashboard | login |
| `/groups/add` | AddGroup | login |
| `/groups/:id` | DetailGroup | anggota grup |
| `/groups/:id/edit` | EditGroup | admin grup |
| `/rounds/:id` | DetailRound | anggota grup |
| `*` | NotFound | public |

Link yang dibuka sebelum login (misalnya undangan atau tagihan dari WhatsApp) diingat, jadi setelah masuk user kembali ke halaman itu.

## Tech stack

| Bagian | Library |
|---|---|
| Tampilan | React 19, Vite, Tailwind CSS 4 |
| Routing | react-router |
| Request & realtime | axios, socket.io-client |
| Foto | browser-image-compression |
| Notifikasi, ikon, confetti | toastify-js, lucide-react, canvas-confetti |
| Font | Atkinson Hyperlegible Next (Fontsource) |
| Lint | oxlint |

## Struktur folder

```
src/
├── App.jsx        semua route
├── index.css      warna tema (terang + gelap) dan animasi
├── views/         satu file per halaman, plus BaseLayout (penjaga login + socket)
├── components/    Navbar, Button, GroupForm, LayerCake, PaymentList, DrawModal, dll
├── helpers/       api (axios + token), message (pesan server ke bahasa Indonesia), notification, rupiah, date, image
├── contexts/      mode gelap
├── socket/        koneksi Socket.io
└── constants/     baseUrl
```

## Menjalankan di lokal

Jalankan [server](../arisan-server/README.md) dulu, lalu:

```bash
npm install
cp env-template.txt .env
npm run dev
```

| Env | Keterangan |
|---|---|
| `VITE_BASE_URL` | alamat server tanpa garis miring di akhir. Kalau kosong: `http://localhost:3000` |
| `VITE_DEMO_MODE` | `true` untuk menampilkan tombol akun demo di halaman login |

Alamat client harus sama dengan `CLIENT_URL` di `.env` server. Kalau port 5173 sedang dipakai project lain, Vite pindah ke 5174 dan request-nya ditolak server (CORS). Matikan project lain itu, atau sesuaikan `CLIENT_URL`.

## Akun demo

| Role | Email | Password |
|---|---|---|
| Admin "Arisan RT 05" dan "Arisan Keluarga Besar" | `admin@demo.com` | `admin12345` |
| Admin "Arisan Kantor Lantai 3", anggota "Arisan RT 05" | `anggota@demo.com` | `anggota12345` |

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server development |
| `npm run build` | build production ke `dist/` |
| `npm run preview` | mencoba hasil build |
| `npm run lint` | cek kode dengan oxlint |

## Deploy (Vercel)

1. Import repo, pilih root directory `arisan-client`.
2. Isi env `VITE_BASE_URL` dengan alamat server, dan `VITE_DEMO_MODE=true` kalau mau menampilkan akun demo.
3. Setelah dapat alamat dari Vercel, isikan ke `CLIENT_URL` di server.

`vercel.json` mengarahkan semua path ke `index.html`, supaya refresh di halaman seperti `/groups/1` tidak 404.
