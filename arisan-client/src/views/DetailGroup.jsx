import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Copy, MessageCircle, Pencil, Play, Trash2 } from "lucide-react";
import api from "../helpers/api";
import { formatDate, formatDaysLeft, getToday } from "../helpers/date";
import { getErrorMessage } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import { formatRupiah } from "../helpers/rupiah";
import { socket } from "../socket/socket";
import Button from "../components/Button";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import LayerCake from "../components/LayerCake";
import Loading from "../components/Loading";
import RoundList from "../components/RoundList";
import StatusBadge from "../components/StatusBadge";

export default function DetailGroup() {
    const { id } = useParams();
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const [group, setGroup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    // Isi jendela konfirmasi: mulai, hapus, atau keluarkan anggota
    const [modal, setModal] = useState(null);
    const [saving, setSaving] = useState(false);

    // Mengambil detail grup, anggota, dan semua putaran
    async function fetchGroup() {
        try {
            setError("");

            const { data } = await api.get(`/groups/${id}`);

            setGroup(data.group);
            document.title = `${data.group.name} | Arisan Digital`;
        } catch (error) {
            setError(getErrorMessage(error, "Grup gagal dimuat"));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setLoading(true);
        setGroup(null);
        fetchGroup();

        // Pemenang baru langsung tampil tanpa refresh
        function handleDrawResult(data) {
            if (data.groupId === Number(id)) {
                fetchGroup();
            }
        }

        // Kembali dari WhatsApp atau tab lain: siapa tahu ada anggota baru
        function handleVisible() {
            if (!document.hidden) {
                fetchGroup();
            }
        }

        socket.on("draw:result", handleDrawResult);
        // Koneksi sempat putus (misalnya HP terkunci), jadi datanya diambil ulang
        socket.io.on("reconnect", fetchGroup);
        document.addEventListener("visibilitychange", handleVisible);

        return () => {
            socket.off("draw:result", handleDrawResult);
            socket.io.off("reconnect", fetchGroup);
            document.removeEventListener("visibilitychange", handleVisible);
        };
    }, [id]);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(inviteLink);
            showNotification("Link undangan disalin", "success");
        } catch {
            showNotification("Tidak bisa menyalin otomatis, bagikan kodenya saja");
        }
    }

    async function handleStart() {
        try {
            setSaving(true);

            await api.patch(`/groups/${id}/start`);
            await fetchGroup();

            showNotification("Arisan dimulai, jadwal putaran sudah dibuat", "success");
        } catch (error) {
            showNotification(getErrorMessage(error, "Arisan gagal dimulai, coba lagi"));
        } finally {
            setSaving(false);
            setModal(null);
        }
    }

    async function handleDelete() {
        try {
            setSaving(true);

            await api.delete(`/groups/${id}`);

            showNotification("Grup dihapus", "success");
            navigate("/dashboard", { replace: true });
        } catch (error) {
            showNotification(getErrorMessage(error, "Grup gagal dihapus, coba lagi"));
        } finally {
            setSaving(false);
            setModal(null);
        }
    }

    async function handleDeleteMember(member) {
        try {
            setSaving(true);

            await api.delete(`/groups/${id}/members/${member.id}`);
            await fetchGroup();

            showNotification(`${member.name} dikeluarkan dari grup`, "success");
        } catch (error) {
            showNotification(getErrorMessage(error, "Anggota gagal dikeluarkan, coba lagi"));
        } finally {
            setSaving(false);
            setModal(null);
        }
    }

    if (loading) {
        return <Loading />;
    }

    if (error && !group) {
        return (
            <>
                <EmptyState title={error}>
                    <Button to="/dashboard" variant="secondary" buttonName="Lihat grup saya" />
                </EmptyState>
            </>
        );
    }

    const isAdmin = group.adminId === user?.id;
    const isOpen = group.status === "open";
    const totalEmpty = group.totalSlot - group.members.length;
    const period = group.period === "weekly" ? "minggu" : "bulan";
    const activeRound = group.rounds.find((el) => !el.winner);
    const totalDone = group.rounds.filter((el) => el.winner).length;
    // Tanggal putaran pertama lewat sebelum arisan dimulai: harus diubah dulu
    const isLate = group.startDate < getToday();

    const inviteLink = `${window.location.origin}/join/${group.inviteCode}`;
    const inviteText = `Halo! Yuk ikut "${group.name}". Iurannya ${formatRupiah(group.amount)} tiap ${period} untuk ${group.totalSlot} orang. Lihat dan gabung di sini: ${inviteLink}`;

    return (
        <>
            <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 font-semibold text-muted hover:text-ink">
                <ArrowLeft className="size-5" aria-hidden="true" />
                Grup saya
            </Link>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="text-4xl wrap-anywhere">{group.name}</h1>
                <StatusBadge status={group.status} />
            </div>
            <p className="mt-2 text-lg">
                Iuran {formatRupiah(group.amount)} tiap {period}, sekali dapat <strong>{formatRupiah(group.amount * group.totalSlot)}</strong>.
            </p>

            {/* Yang perlu dilakukan sekarang */}
            <section className="slice mt-7 grid items-center gap-6 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
                <div>
                    {isOpen && totalEmpty > 0 && (
                        <>
                            <h2 className="text-2xl">Kurang {totalEmpty} orang lagi</h2>
                            <p className="mt-1">Bagikan undangannya. Arisan bisa dimulai setelah {group.totalSlot} orang gabung.</p>
                            <p className="mt-5 text-sm font-semibold text-muted">Kode undangan</p>
                            <p className="text-3xl font-extrabold tracking-widest wrap-anywhere">{group.inviteCode}</p>
                            <div className="mt-5 flex flex-wrap gap-3">
                                <Button href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} icon={MessageCircle} buttonName="Kirim lewat WhatsApp" />
                                <Button type="button" variant="secondary" icon={Copy} onClick={handleCopy} buttonName="Salin link" />
                            </div>
                        </>
                    )}

                    {isOpen && totalEmpty <= 0 && (
                        <>
                            <h2 className="text-2xl">Anggotanya sudah lengkap</h2>
                            {!isAdmin && <p className="mt-1">Tinggal menunggu {group.admin.name} memulai arisan.</p>}
                            {isAdmin && !isLate && (
                                <>
                                    <p className="mt-1">Putaran pertama jatuh tempo {formatDate(group.startDate)}. Jadwal putaran berikutnya dibuat otomatis.</p>
                                    <Button
                                        type="button"
                                        icon={Play}
                                        className="mt-5"
                                        buttonName="Mulai arisan"
                                        onClick={() => setModal({
                                            title: "Mulai arisan sekarang?",
                                            text: "Setelah dimulai, anggota, iuran, dan jadwalnya tidak bisa diubah lagi.",
                                            confirmName: "Mulai arisan",
                                            handleConfirm: handleStart
                                        })}
                                    />
                                </>
                            )}
                            {isAdmin && isLate && (
                                <>
                                    <p className="mt-1">Tanggal putaran pertama ({formatDate(group.startDate)}) sudah lewat. Ubah dulu tanggalnya, lalu mulai arisan.</p>
                                    <Button to={`/groups/${id}/edit`} icon={Pencil} className="mt-5" buttonName="Ubah tanggal" />
                                </>
                            )}
                        </>
                    )}

                    {group.status === "running" && (
                        <>
                            <h2 className="text-2xl">Putaran {activeRound.roundNumber} dari {group.totalSlot}</h2>
                            <p className="mt-1">Jatuh tempo {formatDate(activeRound.dueDate)}, {formatDaysLeft(activeRound.dueDate)}.</p>
                            <Button to={`/rounds/${activeRound.id}`} className="mt-5" buttonName={`Buka putaran ${activeRound.roundNumber}`} />
                        </>
                    )}

                    {group.status === "finished" && (
                        <>
                            <h2 className="text-2xl">Kuenya sudah utuh</h2>
                            <p className="mt-1">Semua anggota sudah dapat giliran. Arisan ini selesai.</p>
                        </>
                    )}
                </div>
                <LayerCake total={group.totalSlot} done={totalDone} className="w-52 justify-self-center sm:w-60" />
            </section>

            <div className="mt-12 grid items-start gap-10 md:grid-cols-[1.4fr_1fr]">
                <section>
                    <h2 className="mb-4 text-2xl">Putaran</h2>
                    {group.rounds.length > 0 ? (
                        <RoundList rounds={group.rounds} />
                    ) : (
                        <p className="text-muted">Jadwal {group.totalSlot} putaran dibuat otomatis saat arisan dimulai.</p>
                    )}
                </section>

                <section>
                    <h2 className="mb-4 text-2xl">Anggota</h2>
                    <ul className="card">
                        {group.members.map((member) => (
                            <li key={member.id} className="flex min-h-14 items-center justify-between gap-3 border-line px-4 py-2.5 not-first:border-t">
                                <p className="min-w-0 wrap-anywhere">
                                    <span className="font-bold">{member.name}</span>
                                    {member.id === group.adminId && <span className="text-muted"> (admin)</span>}
                                    {member.phoneNumber && <span className="block text-sm text-muted">{member.phoneNumber}</span>}
                                </p>
                                {isAdmin && isOpen && member.id !== group.adminId && (
                                    <button
                                        type="button"
                                        className="min-h-11 shrink-0 rounded-lg px-3 font-semibold text-danger-ink hover:bg-danger-soft"
                                        aria-label={`Keluarkan ${member.name}`}
                                        onClick={() => setModal({
                                            title: `Keluarkan ${member.name}?`,
                                            text: "Slotnya jadi kosong lagi. Orangnya masih bisa gabung lagi lewat link undangan.",
                                            confirmName: "Keluarkan",
                                            handleConfirm: () => handleDeleteMember(member)
                                        })}
                                    >
                                        Keluarkan
                                    </button>
                                )}
                            </li>
                        ))}
                        {isOpen && totalEmpty > 0 && (
                            <li className="flex min-h-14 items-center border-t border-dashed border-edge px-4 text-muted">{totalEmpty} slot masih kosong</li>
                        )}
                    </ul>

                    {/* Hanya admin, dan hanya sebelum arisan dimulai */}
                    {isAdmin && isOpen && (
                        <div className="mt-6 flex flex-wrap gap-3">
                            <Button to={`/groups/${id}/edit`} variant="secondary" icon={Pencil} buttonName="Ubah grup" />
                            <Button
                                type="button"
                                variant="danger"
                                icon={Trash2}
                                buttonName="Hapus grup"
                                onClick={() => setModal({
                                    title: `Hapus ${group.name}?`,
                                    text: "Grup dan daftar anggotanya hilang permanen.",
                                    confirmName: "Hapus grup",
                                    handleConfirm: handleDelete
                                })}
                            />
                        </div>
                    )}
                </section>
            </div>

            {modal && <ConfirmModal {...modal} loading={saving} handleCancel={() => setModal(null)} />}
        </>
    );
}
