import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Button from "../components/Button";
import DrawModal from "../components/DrawModal";
import LayerCake from "../components/LayerCake";
import Navbar from "../components/Navbar";

const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

// Contoh arisan yang bisa dikocok langsung oleh pengunjung
const demoMembers = ["Rina", "Budi", "Siti", "Agus", "Dewi"];

const steps = [
    {
        title: "Buat grupnya",
        text: "Isi iuran, jumlah anggota, dan tanggal putaran pertama. Jadwal semua putaran dibuat otomatis.",
        style: "bg-card"
    },
    {
        title: "Ajak lewat WhatsApp",
        text: "Calon anggota membuka link undangan, melihat aturannya, lalu gabung. Tidak perlu memasang aplikasi.",
        style: "bg-band-green"
    },
    {
        title: "Kirim bukti transfer",
        text: "Anggota mengirim foto buktinya. AI membantu membaca nominal dan tanggal, admin yang memutuskan lunas atau belum.",
        style: "bg-card"
    },
    {
        title: "Kocok bareng",
        text: "Gelasnya bergerak di semua HP pada waktu yang sama. Yang sudah pernah dapat tidak ikut dikocok lagi.",
        style: "bg-band-pink"
    }
];

export default function Home() {
    const [winners, setWinners] = useState(["Siti", "Dewi"]);
    const [draw, setDraw] = useState(null);
    const timerRef = useRef(null);
    const isFinished = winners.length === demoMembers.length;
    const isLoggedIn = localStorage.getItem("token");

    useEffect(() => {
        document.title = "Arisan Digital | Kelola arisan dan kocok bareng dari HP";
    }, []);

    // Contoh kocokan, pemenangnya diacak di browser
    function handleDraw() {
        const candidates = demoMembers.filter((el) => !winners.includes(el)).map((name) => ({ id: name, name }));
        const winner = candidates[Math.floor(Math.random() * candidates.length)];

        setDraw({ roundNumber: winners.length + 1, candidates });
        timerRef.current = setTimeout(() => setDraw((oldValue) => ({ ...oldValue, winner })), 2500);
    }

    // Setelah ditutup, lapisan kue baru turun ke tempatnya
    function handleClose() {
        // Ditutup di tengah kocokan: pemenangnya tidak jadi keluar
        clearTimeout(timerRef.current);

        if (draw.winner) {
            setWinners((oldValue) => [...oldValue, draw.winner.name]);
        }

        setDraw(null);
    }

    return (
        <>
            <Navbar />
            <main>
                <section className="bg-band-pink">
                    <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
                        <div>
                            <h1 className="text-5xl leading-none text-wrap sm:text-6xl">Arisan jalan selapis demi selapis</h1>
                            <p className="mt-6 max-w-md text-xl">
                                Catat iuran, cek bukti transfer, lalu kocok bareng dari HP masing-masing. Satu putaran satu lapis, sampai semua dapat giliran.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-4">
                                <Button to={isLoggedIn ? "/dashboard" : "/register"} buttonName={isLoggedIn ? "Lihat grup saya" : "Buat arisan"} />
                                {isDemoMode && !isLoggedIn && <Button to="/login" variant="secondary" buttonName="Coba akun demo" />}
                            </div>
                        </div>

                        {/* Contoh arisan 5 orang */}
                        <div className="text-center">
                            <LayerCake
                                total={demoMembers.length}
                                done={winners.length}
                                labels={demoMembers.map((_, i) => `Putaran ${i + 1}: ${winners[i] || "?"}`)}
                                className="mx-auto w-full max-w-md"
                            />
                            <div className="mt-6">
                                {isFinished ? (
                                    <Button type="button" variant="secondary" icon={RotateCcw} onClick={() => setWinners([])} buttonName="Kue utuh! Ulangi dari awal" />
                                ) : (
                                    <Button type="button" variant="secondary" onClick={handleDraw} buttonName={`Kocok putaran ${winners.length + 1}`} />
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Cara pakai, tiap langkah satu lapis */}
                <ol>
                    {steps.map(({ title, text, style }, i) => (
                        <li key={title} className={style}>
                            <div className="mx-auto grid max-w-5xl gap-x-8 gap-y-2 px-4 py-10 sm:grid-cols-[3rem_1fr_1.3fr] sm:px-6 sm:py-14">
                                <span className="text-3xl font-extrabold text-primary-ink" aria-hidden="true">{i + 1}</span>
                                <h2 className="text-3xl">{title}</h2>
                                <p className="max-w-prose text-lg">{text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </main>

            {/* Alas daun pisang */}
            <footer className="bg-leaf text-white">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
                    <p className="text-3xl font-extrabold tracking-tight">Giliran siapa bulan ini?</p>
                    <Button to={isLoggedIn ? "/groups/add" : "/register"} buttonName="Buat arisan" />
                </div>
            </footer>

            {draw && <DrawModal draw={draw} handleClose={handleClose} />}
        </>
    );
}
