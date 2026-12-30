import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api from "../helpers/api";
import { formatDate } from "../helpers/date";
import { getErrorMessage } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import { formatRupiah } from "../helpers/rupiah";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Loading from "../components/Loading";
import Navbar from "../components/Navbar";

// Preview undangan, bisa dibuka tanpa login
export default function JoinGroup() {
    const { inviteCode } = useParams();
    const navigate = useNavigate();
    const isLoggedIn = localStorage.getItem("token");
    const [group, setGroup] = useState(null);
    const [totalMember, setTotalMember] = useState(0);
    const [isMember, setIsMember] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [joining, setJoining] = useState(false);

    const isFull = group && totalMember >= group.totalSlot;
    // Setelah login atau daftar, kembali lagi ke undangan ini
    const loginState = { from: `/join/${inviteCode}` };

    // Mengambil info grup dari kode undangan
    async function fetchGroup() {
        try {
            setLoading(true);
            setError("");

            const { data } = await api.get(`/pub/groups/${encodeURIComponent(inviteCode)}`);

            // Anggota yang membuka link undangan lagi tidak perlu gabung ulang
            if (isLoggedIn) {
                const { data: myData } = await api.get("/groups");

                setIsMember(myData.groups.some((el) => el.id === data.group.id));
            }

            setGroup(data.group);
            setTotalMember(data.totalMember);
        } catch (error) {
            setError(error.response?.status === 404 ? "Kode undangan ini tidak ditemukan" : getErrorMessage(error, "Undangan gagal dimuat"));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        document.title = "Undangan arisan | Arisan Digital";
        fetchGroup();
    }, [inviteCode]);

    async function handleJoin() {
        try {
            setJoining(true);

            await api.post("/groups/join", { inviteCode });

            showNotification(`Kamu sudah gabung di ${group.name}`, "success");
            navigate(`/groups/${group.id}`, { replace: true });
        } catch (error) {
            showNotification(getErrorMessage(error, "Gagal gabung, coba lagi"));
            // Slot atau statusnya mungkin sudah berubah
            fetchGroup();
        } finally {
            setJoining(false);
        }
    }

    return (
        <>
            <Navbar />
            <main className="mx-auto max-w-lg px-4 py-12 sm:py-16">
                {loading && <Loading text="Membuka undangan..." />}

                {!loading && error && (
                    <EmptyState title={error} text="Cek lagi kodenya, atau minta link baru ke admin grup.">
                        <Button to={isLoggedIn ? "/dashboard" : "/"} variant="secondary" buttonName={isLoggedIn ? "Lihat grup saya" : "Ke halaman utama"} />
                    </EmptyState>
                )}

                {!loading && !error && group && (
                    <section className="slice p-6 sm:p-8">
                        <p className="text-lg">{group.admin?.name} mengajak kamu ikut</p>
                        <h1 className="mt-1 text-4xl leading-tight wrap-anywhere">{group.name}</h1>

                        <dl className="mt-6 divide-y divide-line border-y border-line">
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-muted">Iuran</dt>
                                <dd className="text-right font-bold">{formatRupiah(group.amount)} tiap {group.period === "weekly" ? "minggu" : "bulan"}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-muted">Sekali dapat</dt>
                                <dd className="text-right font-bold">{formatRupiah(group.amount * group.totalSlot)}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-muted">Anggota</dt>
                                <dd className="text-right font-bold">{totalMember} dari {group.totalSlot} orang</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-muted">Putaran pertama</dt>
                                <dd className="text-right font-bold">{formatDate(group.startDate)}</dd>
                            </div>
                        </dl>

                        <div className="mt-6 grid gap-3">
                            {isMember && (
                                <>
                                    <p>Kamu sudah jadi anggota arisan ini.</p>
                                    <Button to={`/groups/${group.id}`} buttonName="Buka grup" />
                                </>
                            )}

                            {!isMember && group.status !== "open" && <p>Arisan ini sudah berjalan, jadi tidak menerima anggota baru.</p>}
                            {!isMember && group.status === "open" && isFull && <p>Anggotanya sudah penuh. Tanya adminnya kalau kamu tetap mau ikut.</p>}

                            {!isMember && group.status === "open" && !isFull && isLoggedIn && (
                                <Button type="button" onClick={handleJoin} loading={joining} buttonName="Gabung arisan ini" />
                            )}

                            {!isMember && group.status === "open" && !isFull && !isLoggedIn && (
                                <>
                                    <Button to="/register" state={loginState} buttonName="Daftar lalu gabung" />
                                    <Button to="/login" state={loginState} variant="secondary" buttonName="Sudah punya akun" />
                                </>
                            )}
                        </div>
                    </section>
                )}
            </main>
        </>
    );
}
