import Toastify from "toastify-js";

export function showNotification(text, type = "error") {
    Toastify({
        text,
        duration: 3500,
        close: true,
        gravity: "bottom",
        position: "center",
        stopOnFocus: true,
        ariaLive: type === "success" ? "polite" : "assertive",
        style: {
            background: type === "success" ? "#24592a" : "#9a2415",
            color: "#ffffff",
            borderRadius: "10px",
            boxShadow: "0 12px 28px -12px rgba(0, 0, 0, 0.45)",
            fontFamily: "inherit",
            fontSize: "16px",
            fontWeight: "600",
            padding: "14px 18px"
        }
    }).showToast();
}
