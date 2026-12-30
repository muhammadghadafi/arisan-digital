import { io } from "socket.io-client";
import baseUrl from "../constants/baseUrl";

// Disambungkan di BaseLayout setelah login
export const socket = io(baseUrl, {
    autoConnect: false
});
