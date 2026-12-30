import { useEffect, useState } from "react";
import { ImagePlus, Send } from "lucide-react";
import api from "../helpers/api";
import { compressImage } from "../helpers/image";
import { getErrorMessage } from "../helpers/message";
import { showNotification } from "../helpers/notification";
import Button from "./Button";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export default function UploadProof({ roundId, fetchRound }) {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [loading, setLoading] = useState(false);

    // Foto ditampilkan dulu sebelum dikirim, supaya tidak salah pilih
    function handleFile(e) {
        const selectedFile = e.target.files[0];

        if (!selectedFile) {
            return;
        }

        if (!allowedTypes.includes(selectedFile.type)) {
            showNotification("Foto harus JPG, PNG, atau WEBP");
            return;
        }

        setFile(selectedFile);
        setPreview(URL.createObjectURL(selectedFile));
    }

    // Membebaskan memori foto lama
    useEffect(() => {
        return () => URL.revokeObjectURL(preview);
    }, [preview]);

    async function handleUpload(e) {
        e.preventDefault();

        try {
            setLoading(true);

            const formData = new FormData();
            formData.append("image", await compressImage(file));

            await api.post(`/rounds/${roundId}/payments`, formData);
            await fetchRound();

            showNotification("Bukti terkirim, tinggal menunggu dicek admin", "success");
        } catch (error) {
            showNotification(getErrorMessage(error, "Bukti gagal dikirim. Coba lagi atau pakai foto lain"));
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <form onSubmit={handleUpload} className="space-y-4">
                <label
                    htmlFor="image"
                    className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-edge p-4 text-center font-semibold hover:border-primary hover:bg-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
                >
                    {preview ? (
                        <img src={preview} alt="Bukti transfer yang dipilih" className="max-h-64 rounded" />
                    ) : (
                        <ImagePlus className="size-7 text-primary-ink" aria-hidden="true" />
                    )}
                    {preview ? "Ganti foto" : "Pilih foto bukti transfer"}
                    <input
                        id="image"
                        type="file"
                        accept={allowedTypes.join(",")}
                        className="sr-only"
                        onChange={handleFile}
                        disabled={loading}
                    />
                </label>

                {file && <Button buttonName={loading ? "Mengirim dan membaca bukti..." : "Kirim bukti"} icon={Send} loading={loading} className="w-full" />}
            </form>
        </>
    );
}
