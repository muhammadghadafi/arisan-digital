import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import api from "../helpers/api";
import { getErrorMessage } from "../helpers/message";
import { socket } from "../socket/socket";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import GroupCard from "../components/GroupCard";
import Loading from "../components/Loading";

// Arisan yang sedang berjalan tampil paling atas
const statusOrder = ["running", "open", "finished"];

export default function Dashboard() {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [inviteCode, setInviteCode] = useState("");
    const navigate = useNavigate();
    // Saat data diperbarui lewat socket, daftar yang sudah tampil tidak diganti loading
    const isEmpty = groups.length === 0;

    // Mengambil daftar grup yang diikuti
    async function fetchGroups() {
        try {
            setLoading(true);
            setError("");

            const { data } = await api.get("/groups");

            setGroups(data.groups.sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status)));
        } catch (error) {
            setError(getErrorMessage(error, "Daftar grup gagal dimuat"));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        document.title = "Grup saya | Arisan Digital";
        fetchGroups();

        // Bukti baru, hasil verifikasi, dan pemenang langsung tampil tanpa refresh
        socket.on("payment:updated", fetchGroups);
        socket.on("draw:result", fetchGroups);
        // Koneksi sempat putus (misalnya HP terkunci), jadi datanya diambil ulang
        socket.io.on("reconnect", fetchGroups);

        return () => {
            socket.off("payment:updated", fetchGroups);
            socket.off("draw:result", fetchGroups);
            socket.io.off("reconnect", fetchGroups);
        };
    }, []);

    // Membuka preview undangan dari kode yang diketik
    function handleInviteCode(e) {
        e.preventDefault();
        navigate(`/join/${encodeURIComponent(inviteCode.trim())}`);
    }

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-4xl">Grup saya</h1>
                <Button to="/groups/add" icon={Plus} buttonName="Buat arisan" />
            </div>

            {isEmpty && loading && <Loading />}

            {isEmpty && !loading && error && (
                <EmptyState title={error} heading="h2">
                    <Button type="button" onClick={fetchGroups} buttonName="Coba lagi" />
                </EmptyState>
            )}

            {isEmpty && !loading && !error && (
                <EmptyState heading="h2" title="Belum ikut arisan" text="Buat grup sendiri, atau masukkan kode undangan dari temanmu di bawah." />
            )}

            {!isEmpty && (
                <ul className="mt-8 grid gap-5 md:grid-cols-2">
                    {groups.map((group) => (
                        <li key={group.id}>
                            <GroupCard group={group} />
                        </li>
                    ))}
                </ul>
            )}

            {(!isEmpty || (!loading && !error)) && (
                <form onSubmit={handleInviteCode} className={`mt-12 max-w-md ${isEmpty ? "mx-auto" : ""}`}>
                    <label htmlFor="inviteCode" className="label">Punya kode undangan?</label>
                    <div className="flex gap-3">
                        <input
                            id="inviteCode"
                            type="text"
                            className="input uppercase placeholder:normal-case"
                            placeholder="Contoh: KELUARGA"
                            autoComplete="off"
                            autoCapitalize="characters"
                            maxLength={20}
                            value={inviteCode}
                            onChange={(e) => setInviteCode(e.target.value)}
                            required
                        />
                        <Button variant="secondary" buttonName="Lihat" disabled={!inviteCode.trim()} />
                    </div>
                </form>
            )}
        </>
    );
}
