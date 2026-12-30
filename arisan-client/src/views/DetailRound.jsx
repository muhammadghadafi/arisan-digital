import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import api from "../helpers/api";
import { formatDate, formatDateTime, formatDaysLeft } from "../helpers/date";
import { getErrorMessage } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import { formatRupiah } from "../helpers/rupiah";
import { socket } from "../socket/socket";
import Button from "../components/Button";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LayerCake from "../components/LayerCake";
import Loading from "../components/Loading";
import PaymentList from "../components/PaymentList";
import UploadProof from "../components/UploadProof";

// Warna tiap kotak progres mengikuti status pembayaran
const progressColors = {
    verified: "bg-layer-green",
    pending: "bg-layer-sugar"
};

export default function DetailRound() {
    const { id } = useParams();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const [round, setRound] = useState(null);
    const [dashboard, setDashboard] = useState(null);
    const [group, setGroup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    // Pembayaran yang sedang diverifikasi
    const [loadingId, setLoadingId] = useState(null);
    const [isConfirm, setIsConfirm] = useState(false);
    const [drawing, setDrawing] = useState(false);

    // Mengambil detail putaran beserta grupnya
    async function fetchRound() {
        try {
            setError("");

            const { data } = await api.get(`/rounds/${id}`);
            const { data: groupData } = await api.get(`/groups/${data.round.groupId}`);

            setRound(data.round);
            setDashboard(data.dashboard);
            setGroup(groupData.group);
            document.title = `Putaran ${data.round.roundNumber} ${groupData.group.name} | Arisan Digital`;
        } catch (error) {
            setError(getErrorMessage(error, "Putaran gagal dimuat"));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setLoading(true);
        setRound(null);
        fetchRound();

        // Bukti baru, hasil verifikasi, dan pemenang langsung tampil tanpa refresh
        function handleUpdate(data) {
            if (data.roundId === Number(id)) {
                fetchRound();
            }
        }

        socket.on("payment:updated", handleUpdate);
        socket.on("draw:result", handleUpdate);
        // Koneksi sempat putus (misalnya HP terkunci), jadi datanya diambil ulang
        socket.io.on("reconnect", fetchRound);

        return () => {
            socket.off("payment:updated", handleUpdate);
            socket.off("draw:result", handleUpdate);
            socket.io.off("reconnect", fetchRound);
        };
    }, [id]);

    // Admin menerima atau menolak bukti transfer
    async function handleVerify(paymentId, status) {
        try {
            setLoadingId(paymentId);

            await api.patch(`/payments/${paymentId}`, { status });
            await fetchRound();

            showNotification(status === "verified" ? "Pembayaran diterima" : "Bukti ditolak, anggota bisa mengirim ulang", "success");
        } catch (error) {
            showNotification(getErrorMessage(error, "Status gagal diubah, coba lagi"));
        } finally {
            setLoadingId(null);
        }
    }

    // Gelas kocokannya muncul lewat socket di BaseLayout, bersamaan dengan anggota lain
    async function handleDraw() {
        try {
            setIsConfirm(false);
            setDrawing(true);

            await api.post(`/rounds/${id}/draw`);
        } catch (error) {
            showNotification(getErrorMessage(error, "Kocokan gagal, coba lagi"));
        } finally {
            setDrawing(false);
            fetchRound();
        }
    }

    if (loading) {
        return <Loading />;
    }

    if (error && !round) {
        return (
            <>
                <EmptyState title={error}>
                    <Button to="/dashboard" variant="secondary" buttonName="Lihat grup saya" />
                </EmptyState>
            </>
        );
    }

    const isAdmin = group.adminId === user?.id;
    const myPayment = round.payments.find((el) => el.userId === user?.id);
    const totalVerified = round.payments.filter((el) => el.status === "verified").length;
    const totalPending = round.payments.filter((el) => el.status === "pending").length;
    const totalUnpaid = dashboard.unpaidMembers.length;
    // Putaran dikocok berurutan
    const previousRound = group.rounds.find((el) => !el.winner && el.roundNumber < round.roundNumber);
    const canDraw = totalVerified === group.totalSlot && !previousRound;

    return (
        <>
            <Link to={`/groups/${group.id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-muted hover:text-ink">
                <ArrowLeft className="size-5" aria-hidden="true" />
                {group.name}
            </Link>
            <h1 className="mt-2 text-4xl">Putaran {round.roundNumber}</h1>
            <p className="mt-2 text-lg">
                {round.winner ? `Dikocok ${formatDateTime(round.drawnAt)}` : `Jatuh tempo ${formatDate(round.dueDate)}, ${formatDaysLeft(round.dueDate)}`}
            </p>

            <section className="slice mt-7 p-6 sm:p-8">
                {round.winner ? (
                    <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
                        <div>
                            <p className="text-lg">{round.winner.id === user?.id ? "Kamu yang dapat putaran ini" : "Yang dapat putaran ini"}</p>
                            <h2 className="mt-1 text-4xl wrap-anywhere">{round.winner.name}</h2>
                            <p className="mt-2 text-lg">Sebesar <strong>{formatRupiah(dashboard.totalTarget)}</strong></p>
                        </div>
                        <LayerCake total={group.totalSlot} done={round.roundNumber} className="w-52 justify-self-center" />
                    </div>
                ) : (
                    <>
                        <p className="text-lg">Sudah terkumpul</p>
                        <h2 className="mt-1 text-3xl wrap-anywhere sm:text-4xl">{formatRupiah(dashboard.totalCollected)}</h2>
                        <p className="mt-1 text-muted">dari {formatRupiah(dashboard.totalTarget)}</p>

                        {/* Satu kotak satu anggota */}
                        <div className="mt-5 flex h-5 gap-1" aria-hidden="true">
                            {Array.from({ length: group.totalSlot }, (_, i) => {
                                const status = i < totalVerified ? "verified" : i < totalVerified + totalPending ? "pending" : "unpaid";

                                return <span key={i} className={`flex-1 rounded-sm border border-edge transition-colors ${progressColors[status] || ""}`} />;
                            })}
                        </div>
                        <p className="mt-3">
                            {totalVerified} lunas, {totalPending} menunggu dicek, {totalUnpaid} belum bayar
                        </p>

                        <div className="mt-6 border-t border-line pt-6">
                            {canDraw && isAdmin && (
                                <>
                                    <p className="mb-4">Semua iuran sudah lunas. Pastikan anggota sudah membuka aplikasi supaya bisa menonton bareng.</p>
                                    <Button type="button" onClick={() => setIsConfirm(true)} loading={drawing} buttonName={drawing ? "Mengocok..." : `Kocok putaran ${round.roundNumber}`} className="w-full sm:w-auto" />
                                </>
                            )}
                            {canDraw && !isAdmin && <p>Semua iuran sudah lunas. Biarkan halaman ini terbuka, kocokannya muncul otomatis saat {group.admin.name} mulai mengocok.</p>}
                            {!canDraw && previousRound && <p>Putaran ini dikocok setelah putaran {previousRound.roundNumber} selesai.</p>}
                            {!canDraw && !previousRound && <p>Kocokan bisa dimulai setelah semua iuran lunas.</p>}
                        </div>
                    </>
                )}
            </section>

            <div className="mt-12 grid items-start gap-10 md:grid-cols-[1fr_1.4fr]">
                {/* Upload hanya kalau belum bayar atau buktinya ditolak */}
                {!round.winner && (
                    <section>
                        <h2 className="mb-4 text-2xl">Iuran kamu</h2>
                        <div className="card p-5">
                            {(!myPayment || myPayment.status === "rejected") && (
                                <>
                                    <p className="mb-4">
                                        {myPayment && "Buktimu ditolak admin. Kirim ulang bukti transfer sebesar "}
                                        {!myPayment && (isAdmin ? "Kirim juga bukti iuranmu sendiri. Nominalnya " : "Transfer ke admin, lalu kirim fotonya di sini. Nominalnya ")}
                                        <strong>{formatRupiah(group.amount)}</strong>.
                                    </p>
                                    <UploadProof roundId={round.id} fetchRound={fetchRound} />
                                </>
                            )}
                            {myPayment?.status === "pending" && <p>Buktimu sudah terkirim. Tinggal menunggu dicek admin.</p>}
                            {myPayment?.status === "verified" && <p>Iuranmu untuk putaran ini sudah lunas.</p>}
                        </div>
                    </section>
                )}

                <section className={round.winner ? "md:col-span-2" : ""}>
                    <h2 className="mb-4 text-2xl">Pembayaran</h2>
                    <PaymentList group={group} round={round} loadingId={loadingId} handleVerify={handleVerify} />
                </section>
            </div>

            {isConfirm && (
                <ConfirmModal
                    title={`Kocok putaran ${round.roundNumber} sekarang?`}
                    text="Hasilnya langsung tampil di layar semua anggota dan tidak bisa diulang."
                    confirmName="Kocok sekarang"
                    handleConfirm={handleDraw}
                    handleCancel={() => setIsConfirm(false)}
                />
            )}
        </>
    );
}
