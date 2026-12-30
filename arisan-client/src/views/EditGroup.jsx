import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import api from "../helpers/api";
import { getErrorMessage, getFieldErrors } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import GroupForm from "../components/GroupForm";
import Loading from "../components/Loading";

export default function EditGroup() {
    const { id } = useParams();
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const [group, setGroup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    // Mengambil data grup untuk mengisi form
    async function fetchGroup() {
        try {
            setLoading(true);
            setError("");

            const { data } = await api.get(`/groups/${id}`);

            // Server tetap menolak, ini supaya user tahu sebelum mengisi form
            if (data.group.adminId !== user?.id) {
                setError("Hanya admin yang bisa mengubah grup ini");
            } else if (data.group.status !== "open") {
                setError("Arisan ini sudah berjalan, jadi tidak bisa diubah lagi");
            }

            setGroup(data.group);
        } catch (error) {
            setError(getErrorMessage(error, "Grup gagal dimuat"));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        document.title = "Ubah arisan | Arisan Digital";
        fetchGroup();
    }, [id]);

    async function handleSubmit(e, form) {
        e.preventDefault();

        try {
            setSaving(true);
            setErrors({});

            await api.put(`/groups/${id}`, form);

            showNotification("Perubahan disimpan", "success");
            navigate(`/groups/${id}`, { replace: true });
        } catch (error) {
            setErrors(getFieldErrors(error));
            showNotification(getErrorMessage(error, "Perubahan gagal disimpan, coba lagi"));
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <Loading />;
    }

    if (error) {
        return (
            <>
                <EmptyState title={error}>
                    <Button to="/dashboard" variant="secondary" buttonName="Lihat grup saya" />
                </EmptyState>
            </>
        );
    }

    return (
        <>
            <div className="mx-auto max-w-xl">
                <Link to={`/groups/${id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-muted hover:text-ink">
                    <ArrowLeft className="size-5" aria-hidden="true" />
                    {group.name}
                </Link>
                <h1 className="mb-6 mt-2 text-4xl">Ubah arisan</h1>
                <GroupForm formName="Simpan perubahan" handleSubmit={handleSubmit} group={group} loading={saving} errors={errors} />
            </div>
        </>
    );
}
