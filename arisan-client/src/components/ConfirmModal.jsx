import { useEffect, useRef } from "react";
import Button from "./Button";

// Jendela konfirmasi sebelum aksi yang tidak bisa dibatalkan
export default function ConfirmModal({ title, text, confirmName, loading, handleConfirm, handleCancel }) {
    const dialogRef = useRef(null);

    // <dialog> bawaan browser: fokus terkunci di dalam dan bisa ditutup dengan tombol Esc
    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();

        return () => dialog.close();
    }, []);

    // Tombol Esc
    function handleEscape(e) {
        e.preventDefault();

        if (!loading) {
            handleCancel();
        }
    }

    return (
        <>
            <dialog
                ref={dialogRef}
                aria-labelledby="confirm-title"
                onCancel={handleEscape}
                className="m-auto w-[calc(100%-2rem)] max-w-md animate-fade rounded-xl border border-line bg-card p-6 text-ink backdrop:bg-black/55"
            >
                <h2 id="confirm-title" className="text-xl">{title}</h2>
                <p className="mt-2 text-muted">{text}</p>
                <div className="mt-6 flex flex-wrap justify-end gap-3">
                    <Button type="button" variant="secondary" buttonName="Batal" onClick={handleCancel} disabled={loading} />
                    <Button type="button" buttonName={confirmName} onClick={handleConfirm} loading={loading} />
                </div>
            </dialog>
        </>
    );
}
