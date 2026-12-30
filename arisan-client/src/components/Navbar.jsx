import { useContext, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { LogOut, Moon, Sun } from "lucide-react";
import { themeContext } from "../contexts/initialContext";

export default function Navbar() {
    const { currentTheme, setCurrentTheme } = useContext(themeContext);
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const isLoggedIn = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const iconButton = "grid size-11 place-items-center rounded-lg hover:bg-soft";

    // Pindah halaman selalu mulai dari atas
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    // Disimpan hanya kalau user memilih sendiri, selain itu tema ikut pengaturan HP/laptop
    function handleTheme() {
        const newTheme = currentTheme === "dark" ? "light" : "dark";

        setCurrentTheme(newTheme);
        localStorage.setItem("theme", newTheme);
    }

    // Menghapus data login, pilihan tema tetap disimpan
    function handleLogout() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    }

    return (
        <>
            <header className="sticky top-0 z-20 bg-card">
                <nav className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-4 sm:px-6" aria-label="Menu utama">
                    <Link to={isLoggedIn ? "/dashboard" : "/"} className="mr-auto flex items-center gap-2.5 rounded text-lg font-extrabold tracking-tight">
                        <img src="/favicon.svg" alt="" className="size-9" />
                        Arisan Digital
                    </Link>

                    {isLoggedIn && <span className="mr-2 hidden text-muted sm:block">{user?.name}</span>}

                    <button type="button" onClick={handleTheme} className={iconButton} aria-label={currentTheme === "dark" ? "Pakai mode terang" : "Pakai mode gelap"}>
                        {currentTheme === "dark" ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
                    </button>

                    {isLoggedIn ? (
                        <button type="button" onClick={handleLogout} className={iconButton} aria-label="Keluar">
                            <LogOut className="size-5" aria-hidden="true" />
                        </button>
                    ) : (
                        <Link to="/login" className="flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-soft">Masuk</Link>
                    )}
                </nav>

                {/* Garis kue lapis */}
                <div aria-hidden="true">
                    <div className="h-[3px] bg-layer-green" />
                    <div className="h-[3px] bg-layer-white" />
                    <div className="h-[3px] bg-layer-pink" />
                </div>
            </header>
        </>
    );
}
