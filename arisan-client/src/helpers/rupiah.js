// Contoh: 100000 -> "Rp100.000"
export function formatRupiah(number) {
    return "Rp" + (Number(number) || 0).toLocaleString("id-ID");
}
