import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import api from "../helpers/api";
import { getErrorMessage, getFieldErrors } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import GroupForm from "../components/GroupForm";

export default function AddGroup() {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const navigate = useNavigate();

    useEffect(() => {
        document.title = "Buat arisan | Arisan Digital";
    }, []);

    async function handleSubmit(e, form) {
        e.preventDefault();

        try {
            setLoading(true);
            setErrors({});

            const { data } = await api.post("/groups", form);

            showNotification("Arisan dibuat, sekarang ajak anggotanya", "success");
            navigate(`/groups/${data.group.id}`, { replace: true });
        } catch (error) {
            setErrors(getFieldErrors(error));
            showNotification(getErrorMessage(error, "Arisan gagal dibuat, coba lagi"));
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <div className="mx-auto max-w-xl">
                <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 font-semibold text-muted hover:text-ink">
                    <ArrowLeft className="size-5" aria-hidden="true" />
                    Grup saya
                </Link>
                <h1 className="mb-6 mt-2 text-4xl">Buat arisan</h1>
                <GroupForm formName="Buat arisan" handleSubmit={handleSubmit} loading={loading} errors={errors} />
            </div>
        </>
    );
}
