import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { socket } from "../socket/socket";
import DrawModal from "../components/DrawModal";
import Navbar from "../components/Navbar";

export default function BaseLayout() {
    const { pathname } = useLocation();
    const token = localStorage.getItem("token");
    // Kocokan yang sedang ditampilkan
    const [draw, setDraw] = useState(null);

    // Tersambung selama login, jadi kocokan muncul di halaman mana pun
    useEffect(() => {
        if (!token) {
            return;
        }

        function handleDrawStart(data) {
            setDraw(data);
        }

        // Kandidat hanya dipakai kalau berasal dari kocokan yang sama
        function handleDrawResult(data) {
            setDraw((oldValue) => {
                return {
                    ...data,
                    candidates: oldValue?.roundId === data.roundId ? oldValue.candidates : []
                };
            });
        }

        socket.auth = { token };
        socket.connect();
        socket.on("draw:start", handleDrawStart);
        socket.on("draw:result", handleDrawResult);

        return () => {
            socket.off("draw:start", handleDrawStart);
            socket.off("draw:result", handleDrawResult);
            socket.disconnect();
        };
    }, [token]);

    // Belum login: ke halaman login, lalu kembali ke halaman ini setelah masuk
    if (!token) {
        return <Navigate to="/login" state={{ from: pathname }} replace />;
    }

    return (
        <>
            <Navbar />
            <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
                <Outlet />
            </main>
            {/* key: dua grup yang dikocok berdekatan tidak saling mencampur nama dan total uang */}
            {draw && <DrawModal key={draw.roundId} draw={draw} handleClose={() => setDraw(null)} />}
        </>
    );
}
