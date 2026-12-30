import LayerCake from "./LayerCake";

// Tampilan saat data kosong, gagal dimuat, atau halaman tidak ada
// heading="h2" kalau halamannya sudah punya judul utama
export default function EmptyState({ title, text, children, heading: Heading = "h1" }) {
    return (
        <>
            <div className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-14 text-center">
                <div aria-hidden="true">
                    <LayerCake total={4} done={0} className="w-36" />
                </div>
                <Heading className="mt-3 text-2xl">{title}</Heading>
                {text && <p className="text-muted">{text}</p>}
                {children && <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>}
            </div>
        </>
    );
}
