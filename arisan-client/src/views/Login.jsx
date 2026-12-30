import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import api from "../helpers/api";
import { getErrorMessage } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import Button from "../components/Button";
import Navbar from "../components/Navbar";

const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

// Akun demo memang dibagikan ke pengunjung (sama dengan data seeder server)
const demoAccounts = [
    { role: "Masuk sebagai admin", email: "admin@demo.com", password: "admin12345" },
    { role: "Masuk sebagai anggota", email: "anggota@demo.com", password: "anggota12345" }
];

export default function Login() {
    const [form, setForm] = useState({ email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    // Halaman yang tadinya mau dibuka, misalnya link undangan dari WhatsApp
    const nextPath = location.state?.from || "/dashboard";

    useEffect(() => {
        document.title = "Masuk | Arisan Digital";

        // Dikeluarkan otomatis karena sesi habis (lihat helpers/api.js)
        if (sessionStorage.getItem("sessionExpired")) {
            sessionStorage.removeItem("sessionExpired");
            showNotification("Sesi kamu habis, silakan masuk lagi");
        }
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

    // Dipakai form login dan tombol akun demo
    async function handleLogin(email, password) {
        try {
            setLoading(true);

            const { data } = await api.post("/users/login", { email, password });

            localStorage.setItem("token", data.access_token);
            localStorage.setItem("user", JSON.stringify(data.user));

            navigate(nextPath, { replace: true });
        } catch (error) {
            showNotification(getErrorMessage(error, "Gagal masuk, coba lagi"));
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        handleLogin(form.email.trim(), form.password);
    }

    // Sudah login: tidak perlu mengisi form lagi
    if (localStorage.getItem("token")) {
        return <Navigate to={nextPath} replace />;
    }

    return (
        <>
            <Navbar />
            <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
                <form onSubmit={handleSubmit} className="slice space-y-5 p-6 sm:p-8">
                    <h1 className="text-3xl">Masuk</h1>

                    <div>
                        <label htmlFor="email" className="label">Email</label>
                        <input
                            id="email"
                            type="email"
                            className="input"
                            autoComplete="email"
                            value={form.email}
                            onChange={(e) => handleForm(e.target.value, "email")}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="label">Password</label>
                        <input
                            id="password"
                            type="password"
                            className="input"
                            autoComplete="current-password"
                            value={form.password}
                            onChange={(e) => handleForm(e.target.value, "password")}
                            required
                        />
                    </div>

                    <Button buttonName="Masuk" loading={loading} className="w-full" />

                    <p className="text-center">
                        Belum punya akun? <Link to="/register" state={location.state} className="link">Daftar</Link>
                    </p>
                </form>

                {isDemoMode && (
                    <section className="mt-12 text-center">
                        <h2 className="text-lg">Cuma mau lihat-lihat?</h2>
                        <p className="mt-1 text-muted">Pakai akun demo, tidak perlu daftar.</p>
                        <div className="mt-4 grid gap-3">
                            {demoAccounts.map(({ role, email, password }) => (
                                <Button
                                    key={email}
                                    type="button"
                                    variant="secondary"
                                    buttonName={role}
                                    onClick={() => handleLogin(email, password)}
                                    disabled={loading}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </>
    );
}
