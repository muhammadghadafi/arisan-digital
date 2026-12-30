import axios from "axios";
import baseUrl from "../constants/baseUrl";

const api = axios.create({
    baseURL: baseUrl
});

// Memasang token otomatis di setiap request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Logout otomatis kalau token salah / kedaluwarsa
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && localStorage.getItem("token")) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            sessionStorage.setItem("sessionExpired", "true");
            // Setelah dimuat ulang, BaseLayout mengarahkan ke /login dan mengingat halaman ini
            window.location.reload();
        }

        return Promise.reject(error);
    }
);

export default api;
