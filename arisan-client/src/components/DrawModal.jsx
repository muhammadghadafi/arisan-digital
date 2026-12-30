import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { X } from "lucide-react";
import confetti from "canvas-confetti";
import api from "../helpers/api";
import { formatRupiah } from "../helpers/rupiah";
import Button from "./Button";

const colors = ["#7fc25d", "#ffffff", "#f07fa5"];

// Posisi gulungan kertas di dalam gelas
const rolls = [
    { x: 92, y: 246, rotate: -8 },
    { x: 130, y: 250, rotate: 10 },
    { x: 154, y: 232, rotate: -34 },
    { x: 88, y: 224, rotate: 26 },
    { x: 120, y: 226, rotate: -14 },
    { x: 150, y: 206, rotate: 20 },
    { x: 90, y: 198, rotate: -28 },
    { x: 122, y: 200, rotate: 8 },
    { x: 156, y: 182, rotate: -10 },
    { x: 96, y: 174, rotate: 16 },
    { x: 130, y: 174, rotate: -22 },
    { x: 108, y: 152, rotate: 6 }
];

// Kocokan live: gelas diguncang sampai nama pemenang datang dari server
export default function DrawModal({ draw, handleClose }) {
    const { groupId, roundId, roundNumber, candidates = [], winner } = draw;
    const { pathname } = useLocation();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const dialogRef = useRef(null);
    const canvasRef = useRef(null);
    const [group, setGroup] = useState(null);

    // Setelah ada pemenang, gulungannya berkurang satu
    // Daftar kandidat bisa kosong kalau aplikasi baru dibuka di tengah kocokan
    const totalRoll = Math.max(winner ? candidates.length - 1 : candidates.length, 0);

    // Nama grup dan total uang tidak ikut di event kocokan
    async function fetchGroup() {
        try {
            const { data } = await api.get(`/groups/${groupId}`);

            setGroup(data.group);
        } catch {
            // Hanya pelengkap, kocokan tetap tampil
        }
    }

    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();
        // Tanpa ini fokus langsung pindah ke tombol tutup
        dialog.focus();

        return () => dialog.close();
    }, []);

    useEffect(() => {
        if (groupId) {
            fetchGroup();
        }
    }, [groupId]);

    // Confetti ditembakkan setelah kertas pemenang terbuka
    useEffect(() => {
        if (!winner) {
            return;
        }

        const fireConfetti = confetti.create(canvasRef.current, { resize: true, disableForReducedMotion: true });
        const timer = setTimeout(() => {
            fireConfetti({ particleCount: 150, spread: 100, startVelocity: 45, origin: { y: 0.5 }, colors });
        }, 900);

        return () => {
            clearTimeout(timer);
            fireConfetti.reset();
        };
    }, [winner]);

    // Tombol Esc
    function handleEscape(e) {
        e.preventDefault();
        handleClose();
    }

    return (
        <>
            <dialog
                ref={dialogRef}
                tabIndex={-1}
                aria-labelledby="draw-title"
                onCancel={handleEscape}
                className="m-0 h-dvh max-h-none w-full max-w-none animate-fade overflow-x-hidden bg-band-pink text-ink outline-none"
            >
                <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-20 size-full" aria-hidden="true" />

                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Tutup kocokan"
                    className="absolute right-4 top-4 z-30 grid size-11 place-items-center rounded-lg hover:bg-card/50"
                >
                    <X className="size-6" aria-hidden="true" />
                </button>

                <div className="grid min-h-full content-center justify-items-center gap-6 px-5 py-10 text-center">
                    <div aria-live="polite">
                        <p className="min-h-6 font-semibold">{group?.name}</p>
                        <h2 id="draw-title" className="mt-1 text-3xl sm:text-4xl">
                            {!winner && `Mengocok putaran ${roundNumber}`}
                            {winner && (winner.id === user?.id ? "Selamat, kamu yang dapat!" : `Pemenang putaran ${roundNumber}`)}
                        </h2>
                        {winner && <span className="sr-only">{winner.name}</span>}
                    </div>

                    {/* Gelas + kertas pemenang */}
                    <div className="relative pt-14">
                        {winner && (
                            <div className="absolute left-1/2 top-0 z-10 w-max max-w-[88vw] -translate-x-1/2" aria-hidden="true">
                                <p className="animate-paper bg-white px-9 py-4 text-3xl font-extrabold tracking-tight text-layer-ink wrap-anywhere sm:px-12 sm:text-5xl">
                                    {winner.name}
                                </p>
                                <span className="absolute -inset-y-1.5 left-0 w-4 -translate-x-1/2 animate-edge-left rounded bg-layer-green" />
                                <span className="absolute -inset-y-1.5 right-0 w-4 translate-x-1/2 animate-edge-right rounded bg-layer-green" />
                            </div>
                        )}

                        <svg viewBox="0 0 240 286" aria-hidden="true" className={`w-52 origin-bottom sm:w-64 ${winner ? "" : "animate-shake"}`}>
                            {winner && candidates.length > 0 && (
                                <g className="origin-center animate-jump [transform-box:fill-box]">
                                    <rect x="98" y="60" width="44" height="17" rx="8.5" fill="#ffffff" stroke="#14321f" strokeWidth="2" />
                                </g>
                            )}

                            {/* Badan gelas */}
                            <path d="M50 88H190L175 262Q174 274 162 274H78Q66 274 65 262Z" className="fill-white/45 dark:fill-white/25" />

                            {rolls.slice(0, totalRoll).map((roll, i) => (
                                <g key={i} transform={`translate(${roll.x} ${roll.y}) rotate(${roll.rotate})`}>
                                    <g className={winner ? "" : "animate-roll"} style={{ animationDelay: `${-i * 90}ms` }}>
                                        <rect x="-20" y="-8" width="40" height="16" rx="8" fill={colors[i % 3]} stroke="#14321f" strokeWidth="2" />
                                        <path d="M10 -7.5V7.5" stroke="#14321f" strokeWidth="2" />
                                    </g>
                                </g>
                            ))}

                            <path d="M50 88H190L175 262Q174 274 162 274H78Q66 274 65 262Z" fill="none" stroke="#14321f" strokeWidth="4" strokeLinejoin="round" />
                            <path d="M68 108 78 236" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" strokeOpacity="0.8" />

                            {/* Tutup kertas berlubang + karet gelang */}
                            <path d="M40 92Q44 64 120 60 196 64 200 92 160 80 120 80 80 80 40 92Z" fill="#7fc25d" stroke="#14321f" strokeWidth="4" strokeLinejoin="round" />
                            <ellipse cx="120" cy="69" rx="24" ry="6" fill="#14321f" />
                            <path d="M48 100Q120 86 192 100" fill="none" stroke="#c4245c" strokeWidth="5" strokeLinecap="round" />
                        </svg>
                    </div>

                    {/* Selama dikocok: siapa saja yang masih punya kesempatan */}
                    {!winner && (
                        <div className="max-w-lg">
                            <p className="font-semibold">Yang belum pernah dapat</p>
                            <ul className="mt-3 flex flex-wrap justify-center gap-2">
                                {candidates.slice(0, 12).map((el) => (
                                    <li key={el.id} className="rounded-md bg-card px-3 py-1.5 font-semibold wrap-anywhere">{el.name}</li>
                                ))}
                                {candidates.length > 12 && <li className="px-2 py-1.5 font-semibold">+{candidates.length - 12} orang</li>}
                            </ul>
                        </div>
                    )}

                    {winner && (
                        <div className="animate-fade [animation-delay:1s]">
                            {group && <p className="text-xl">Dapat <strong>{formatRupiah(group.amount * group.totalSlot)}</strong></p>}
                            <div className="mt-5 flex flex-wrap justify-center gap-3">
                                {roundId && pathname !== `/rounds/${roundId}` && (
                                    <Button to={`/rounds/${roundId}`} onClick={handleClose} variant="secondary" buttonName="Lihat putaran" />
                                )}
                                <Button type="button" onClick={handleClose} buttonName="Tutup" />
                            </div>
                        </div>
                    )}
                </div>
            </dialog>
        </>
    );
}
