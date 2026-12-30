// Warna lapisan berulang: hijau, putih, pink
const colors = [
    { front: "#7fc25d", side: "#5f9f41", top: "#9bd37c" },
    { front: "#ffffff", side: "#ead9df", top: "#ffffff" },
    { front: "#f07fa5", side: "#d1567f", top: "#f69dbb" }
];

// Kue lapis sebagai progres: satu putaran = satu lapis, kue utuh = arisan selesai
export default function LayerCake({ total, done, labels = [], className = "" }) {
    // Arisan yang putarannya banyak tetap digambar maksimal 24 lapis
    const layers = Math.min(total, 24);
    const filled = done >= total ? layers : Math.min(Math.ceil((done / total) * layers), layers - 1);
    const height = Math.min(36, 170 / layers);
    const bottom = 40 + layers * height;
    const filledTop = bottom - filled * height;

    return (
        <>
            <svg viewBox={`0 0 284 ${bottom + 16}`} role="img" aria-label={`${done} dari ${total} putaran selesai`} className={className}>
                {/* Alas daun pisang */}
                <path d={`M4 ${bottom + 10} 62 ${bottom - 34}H280L226 ${bottom + 10}Z`} fill="#3b7a33" />
                <path d={`M33 ${bottom - 12} H253`} stroke="#5f9f41" strokeWidth="2" />

                {/* Lapisan yang sudah jadi, dari bawah ke atas */}
                <g stroke="#14321f" strokeOpacity="0.35">
                    {Array.from({ length: filled }, (_, i) => {
                        const y = bottom - (i + 1) * height;
                        const color = colors[i % 3];

                        return (
                            <g key={i} className="animate-layer" style={{ animationDelay: `${i * 70}ms` }}>
                                <path d={`M16 ${y}H216V${y + height}H16Z`} fill={color.front} vectorEffect="non-scaling-stroke" />
                                <path d={`M216 ${y} 268 ${y - 30}V${y - 30 + height}L216 ${y + height}Z`} fill={color.side} vectorEffect="non-scaling-stroke" />
                                <path d={`M16 ${y} 68 ${y - 30}H268L216 ${y}Z`} fill={color.top} vectorEffect="non-scaling-stroke" />
                            </g>
                        );
                    })}
                </g>

                {/* Lapisan yang belum jadi, seperti cetakan kosong */}
                {filled < layers && (
                    <g className="fill-soft stroke-ink" fillOpacity="0.88" strokeOpacity="0.5" strokeDasharray="4 4">
                        <path d={`M16 40V${filledTop}H216V40Z`} vectorEffect="non-scaling-stroke" />
                        <path d={`M216 40V${filledTop}L268 ${filledTop - 30}V10Z`} vectorEffect="non-scaling-stroke" />
                        <path d="M16 40 68 10H268L216 40Z" vectorEffect="non-scaling-stroke" />
                        {Array.from({ length: layers - filled - 1 }, (_, i) => {
                            const y = filledTop - (i + 1) * height;

                            return <path key={i} d={`M16 ${y}H216L268 ${y - 30}`} fill="none" vectorEffect="non-scaling-stroke" />;
                        })}
                    </g>
                )}

                {/* Tulisan di sisi depan (hanya di landing page) */}
                {labels.map((label, i) => (
                    <text
                        key={label}
                        x="28"
                        y={bottom - (i + 0.5) * height}
                        dominantBaseline="central"
                        className={`animate-fade text-[14px] font-bold ${i < filled ? "fill-layer-ink" : "fill-ink"}`}
                    >
                        {label}
                    </text>
                ))}
            </svg>
        </>
    );
}
