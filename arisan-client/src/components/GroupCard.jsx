import { useEffect, useState } from "react";
import { Link } from "react-router";
import api from "../helpers/api";
import { formatDate, formatDaysLeft } from "../helpers/date";
import { formatRupiah } from "../helpers/rupiah";
import LayerCake from "./LayerCake";
import StatusBadge from "./StatusBadge";

export default function GroupCard({ group }) {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    // Putaran yang sedang berjalan
    const [round, setRound] = useState(null);

    const isAdmin = group.adminId === user?.id;
    const myPayment = round?.payments.find((el) => el.userId === user?.id);
    const totalPending = round?.payments.filter((el) => el.status === "pending").length;
    const totalDone = group.status === "finished" ? group.totalSlot : (round?.roundNumber || 1) - 1;

    // Putaran tidak ikut di daftar grup, jadi diambil dari detail grup
    async function fetchRound() {
        try {
            const { data: groupData } = await api.get(`/groups/${group.id}`);
            const activeRound = groupData.group.rounds.find((el) => !el.winner);
            const { data } = await api.get(`/rounds/${activeRound.id}`);

            setRound(data.round);
        } catch {
            // Kartu tetap tampil tanpa info putaran
        }
    }

    // Diambil ulang setiap kali Dashboard memperbarui daftar grup
    useEffect(() => {
        if (group.status === "running") {
            fetchRound();
        }
    }, [group]);

    return (
        <>
            <Link to={`/groups/${group.id}`} className="card flex h-full flex-col p-5 transition-colors hover:border-primary">
                <div className="flex items-start gap-4">
                    <LayerCake total={group.totalSlot} done={totalDone} className="w-24 shrink-0" />
                    <div className="min-w-0">
                        <h2 className="text-xl leading-tight wrap-anywhere">{group.name}</h2>
                        <p className="mt-1 text-muted">
                            {formatRupiah(group.amount)} tiap {group.period === "weekly" ? "minggu" : "bulan"}
                        </p>
                        {isAdmin && <p className="mt-1 text-sm font-semibold text-primary-ink">Kamu adminnya</p>}
                    </div>
                </div>

                {/* Yang perlu diperhatikan sekarang */}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5">
                    {group.status === "open" && (
                        <>
                            <p>{group.members.length} dari {group.totalSlot} orang sudah gabung</p>
                            <StatusBadge status="open" />
                        </>
                    )}

                    {group.status === "finished" && (
                        <>
                            <p>Semua anggota sudah dapat</p>
                            <StatusBadge status="finished" />
                        </>
                    )}

                    {group.status === "running" && (
                        <>
                            <p className="min-h-12">
                                {round ? (
                                    <>
                                        Putaran {round.roundNumber} dari {group.totalSlot}
                                        <span className="block text-sm text-muted">{formatDate(round.dueDate)}, {formatDaysLeft(round.dueDate)}</span>
                                    </>
                                ) : (
                                    "Sedang berjalan"
                                )}
                            </p>
                            {round && <StatusBadge status={myPayment?.status || "unpaid"} />}
                            {isAdmin && totalPending > 0 && (
                                <p className="w-full rounded-lg bg-warning-soft px-3 py-2 text-sm font-semibold text-warning-ink">
                                    {totalPending} bukti bayar perlu kamu cek
                                </p>
                            )}
                        </>
                    )}
                </div>
            </Link>
        </>
    );
}
