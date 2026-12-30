import { useEffect } from "react";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Navbar from "../components/Navbar";

export default function NotFound() {
    const isLoggedIn = localStorage.getItem("token");

    useEffect(() => {
        document.title = "Halaman tidak ada | Arisan Digital";
    }, []);

    return (
        <>
            <Navbar />
            <main className="py-10">
                <EmptyState title="Halaman ini tidak ada" text="Mungkin link-nya salah ketik atau sudah tidak dipakai.">
                    <Button to={isLoggedIn ? "/dashboard" : "/"} buttonName={isLoggedIn ? "Lihat grup saya" : "Ke halaman utama"} />
                </EmptyState>
            </main>
        </>
    );
}
