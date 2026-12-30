import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import api from "../helpers/api";
import { getErrorMessage, getFieldErrors } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import Button from "../components/Button";
import Navbar from "../components/Navbar";

const inputs = [
    { id: "name", label: "Nama", type: "text", autoComplete: "name" },
    { id: "email", label: "Email", type: "email", autoComplete: "email" },
    { id: "phoneNumber", label: "Nomor WhatsApp", type: "tel", autoComplete: "tel", placeholder: "081234567890", hint: "Hanya terlihat oleh admin grupmu." },
    { id: "password", label: "Password", type: "password", autoComplete: "new-password", minLength: 8, maxLength: 72, hint: "Minimal 8 karakter." }
];

export default function Register() {
    const [form, setForm] = useState({ name: "", email: "", phoneNumber: "", password: "" });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    // Halaman yang tadinya mau dibuka, misalnya link undangan dari WhatsApp
    const nextPath = location.state?.from || "/dashboard";

    useEffect(() => {
        document.title = "Daftar | Arisan Digital";
    }, []);

    // Mengubah nilai form berdasarkan input
    function handleForm(value, fieldName) {
        setForm((oldValue) => {
            return {
                ...oldValue,
                [fieldName]: value
            };
        });
    }

    async function handleRegister(e) {
        e.preventDefault();

        try {
            setLoading(true);
            setErrors({});

            const email = form.email.trim();
            // Spasi dan strip dibuang: 0812-3456-7890 -> 081234567890
            const phoneNumber = form.phoneNumber.replace(/[\s-]/g, "");

            await api.post("/users/register", { ...form, email, phoneNumber });

            // Langsung masuk, tidak perlu mengisi email dan password lagi
            const { data } = await api.post("/users/login", { email, password: form.password });

            localStorage.setItem("token", data.access_token);
            localStorage.setItem("user", JSON.stringify(data.user));

            showNotification(`Selamat datang, ${data.user.name}`, "success");
            navigate(nextPath, { replace: true });
        } catch (error) {
            setErrors(getFieldErrors(error));
            showNotification(getErrorMessage(error, "Gagal mendaftar, coba lagi"));
        } finally {
            setLoading(false);
        }
    }

    // Sudah login: tidak perlu daftar lagi
    if (localStorage.getItem("token")) {
        return <Navigate to={nextPath} replace />;
    }

    return (
        <>
            <Navbar />
            <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
                <form onSubmit={handleRegister} className="slice space-y-5 p-6 sm:p-8">
                    <h1 className="text-3xl">Daftar</h1>

                    {inputs.map(({ id, label, hint, ...input }) => (
                        <div key={id}>
                            <label htmlFor={id} className="label">{label}</label>
                            <input
                                {...input}
                                id={id}
                                className="input"
                                value={form[id]}
                                onChange={(e) => handleForm(e.target.value, id)}
                                aria-invalid={!!errors[id]}
                                aria-describedby={errors[id] || hint ? `${id}-info` : undefined}
                                required
                            />
                            {errors[id] && <p id={`${id}-info`} className="field-error">{errors[id]}</p>}
                            {!errors[id] && hint && <p id={`${id}-info`} className="mt-1.5 text-sm text-muted">{hint}</p>}
                        </div>
                    ))}

                    <Button buttonName="Daftar" loading={loading} className="w-full" />

                    <p className="text-center">
                        Sudah punya akun? <Link to="/login" state={location.state} className="link">Masuk</Link>
                    </p>
                </form>
            </main>
        </>
    );
}
