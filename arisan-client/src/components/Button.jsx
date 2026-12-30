import { Link } from "react-router";
import { LoaderCircle } from "lucide-react";

const variants = {
    primary: "bg-primary text-on-primary shadow-[0_4px_0_var(--primary-edge)] hover:bg-primary-hover active:translate-y-[3px] active:shadow-[0_1px_0_var(--primary-edge)]",
    secondary: "border border-edge bg-card text-ink shadow-[0_3px_0_var(--edge)] hover:bg-soft active:translate-y-[2px] active:shadow-[0_1px_0_var(--edge)]",
    danger: "border border-edge bg-card text-danger-ink shadow-[0_3px_0_var(--edge)] hover:bg-danger-soft active:translate-y-[2px] active:shadow-[0_1px_0_var(--edge)]"
};

// Tombol standar. Pakai "to" untuk pindah halaman dan "href" untuk link luar
export default function Button({ buttonName, type = "submit", variant = "primary", loading = false, disabled = false, onClick, to, state, href, icon: Icon, className = "" }) {
    const style = `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-center font-bold transition duration-100 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`;
    const content = (
        <>
            {loading ? <LoaderCircle className="size-5 shrink-0 animate-spin" aria-hidden="true" /> : Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}
            {buttonName}
        </>
    );

    if (to) {
        return <Link to={to} state={state} onClick={onClick} className={style}>{content}</Link>;
    }

    if (href) {
        return <a href={href} target="_blank" rel="noopener noreferrer" className={style}>{content}</a>;
    }

    return (
        <>
            <button type={type} onClick={onClick} disabled={disabled || loading} className={style}>
                {content}
            </button>
        </>
    );
}
