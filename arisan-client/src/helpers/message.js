// Pesan server (bahasa Inggris) -> bahasa Indonesia untuk ditampilkan ke user
const messages = {
    // Login & daftar
    "invalid username or email or password": "Email atau password salah",
    "Too many login attempts, please try again in 15 minutes": "Terlalu banyak percobaan. Coba lagi 15 menit lagi",
    "Email and password are required": "Isi email dan password dulu",
    "Please login first": "Silakan masuk dulu",
    "Name is required": "Nama wajib diisi",
    "Email is required": "Email wajib diisi",
    "Email already taken": "Email ini sudah terdaftar",
    "Invalid email format": "Format email belum benar",
    "Password is required": "Password wajib diisi",
    "Password must be 8 to 72 characters": "Password harus 8 sampai 72 karakter",
    "Phone number is required": "Nomor HP wajib diisi",
    "Invalid phone number format": "Nomor HP harus 9 sampai 15 angka",

    // Grup
    "Amount is required": "Iuran wajib diisi",
    "Amount must be a number": "Iuran harus berupa angka",
    "Amount must be at least 1000": "Iuran minimal Rp1.000",
    "Period is required": "Pilih jadwal iuran dulu",
    "Total slot is required": "Jumlah anggota wajib diisi",
    "Total slot must be a number": "Jumlah anggota harus berupa angka",
    "Total slot must be at least 2": "Anggota minimal 2 orang",
    "Total slot cannot be less than total members": "Jumlah anggota tidak boleh kurang dari yang sudah gabung",
    "Start date is required": "Tanggal wajib diisi",
    "Invalid start date": "Tanggal belum benar",
    "Start date cannot be in the past": "Tanggal putaran pertama sudah lewat, ubah dulu",
    "Group is not open anymore": "Arisan ini sudah berjalan, jadi tidak bisa diubah lagi",
    "Group is already full": "Anggota arisan ini sudah penuh",
    "Group members are not complete yet": "Anggota belum lengkap",
    "You already joined this group": "Kamu sudah jadi anggota arisan ini",
    "Admin cannot be removed from the group": "Admin tidak bisa dikeluarkan",

    // Pembayaran & kocokan
    "Please upload an image": "Pilih foto bukti transfer dulu",
    "Only JPG, PNG, or WEBP images are allowed": "Foto harus JPG, PNG, atau WEBP",
    "Image size max 2 MB": "Ukuran foto maksimal 2 MB",
    "Image cannot be read, please upload another image": "Foto tidak bisa dibaca, coba foto lain",
    "You already sent payment for this round": "Kamu sudah mengirim bukti untuk putaran ini",
    "All payments must be verified first": "Masih ada iuran yang belum lunas",
    "Previous round is not drawn yet": "Putaran sebelumnya belum dikocok",
    "Round is already drawn": "Putaran ini sudah dikocok",

    // Umum
    "You dont have any access": "Kamu tidak punya akses ke halaman ini",
    "Data not found": "Data tidak ditemukan"
};

// Pesan error yang siap ditampilkan. Pesan yang tidak dikenal diganti defaultMessage
export function getErrorMessage(error, defaultMessage) {
    // Server mati atau internet putus
    if (error.code === "ERR_NETWORK") {
        return "Tidak bisa terhubung ke server. Cek koneksi internet kamu";
    }

    const { message, errors } = error.response?.data || {};

    return messages[errors?.[0]?.message || message] || defaultMessage;
}

// Error per kolom form, contoh: { email: "Email ini sudah terdaftar" }
export function getFieldErrors(error) {
    const fieldErrors = {};

    error.response?.data?.errors?.forEach((el) => {
        fieldErrors[el.field] = messages[el.message] || "Isian ini belum benar";
    });

    return fieldErrors;
}
