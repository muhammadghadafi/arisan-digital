const maxSize = 2 * 1024 * 1024;

// Foto di atas 2 MB ditolak server, jadi dikecilkan dulu sebelum dikirim
export async function compressImage(file) {
    if (file.size <= maxSize) {
        return file;
    }

    // Library dimuat hanya saat dibutuhkan, supaya halaman lain tetap ringan
    const { default: imageCompression } = await import("browser-image-compression");

    const compressed = await imageCompression(file, {
        maxSizeMB: 1.5,
        maxWidthOrHeight: 1920,
        fileType: "image/jpeg",
        // Mode worker mengambil skrip dari CDN luar, jadi dimatikan
        useWebWorker: false
    });

    return new File([compressed], "bukti-transfer.jpg", { type: "image/jpeg" });
}
