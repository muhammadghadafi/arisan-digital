// Tanggal hari ini (WIB) dengan format YYYY-MM-DD
export function getToday() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

// Contoh: "2027-01-10" -> "10 Januari 2027"
export function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

// Waktu lengkap dari server, contoh: "10 Januari 2027, 20.00 WIB"
export function formatDateTime(dateTime) {
    const date = new Date(dateTime);
    const day = date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
    const time = date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

    return `${day}, ${time} WIB`;
}

// Jarak dari hari ini, contoh: "besok", "11 hari lagi", "lewat 2 hari"
export function formatDaysLeft(date) {
    const days = Math.round((new Date(date) - new Date(getToday())) / (24 * 60 * 60 * 1000));

    if (days === 0) {
        return "hari ini";
    }

    if (days === 1) {
        return "besok";
    }

    return days > 0 ? `${days} hari lagi` : `lewat ${-days} hari`;
}
