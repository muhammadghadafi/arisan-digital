import { CircleCheck, CircleDashed, CircleX, Clock, Repeat, Users } from "lucide-react";

const statuses = {
    // Status grup
    open: { name: "Menunggu anggota", icon: Users, style: "bg-warning-soft text-warning-ink" },
    running: { name: "Berjalan", icon: Repeat, style: "bg-success-soft text-success-ink" },
    finished: { name: "Selesai", icon: CircleCheck, style: "bg-soft text-primary-ink" },

    // Status pembayaran
    unpaid: { name: "Belum bayar", icon: CircleDashed, style: "border border-dashed border-muted text-ink" },
    pending: { name: "Menunggu dicek", icon: Clock, style: "bg-warning-soft text-warning-ink" },
    verified: { name: "Lunas", icon: CircleCheck, style: "bg-success-soft text-success-ink" },
    rejected: { name: "Ditolak", icon: CircleX, style: "bg-danger-soft text-danger-ink" }
};

export default function StatusBadge({ status }) {
    const { name, icon: Icon, style } = statuses[status];

    return (
        <>
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-semibold ${style}`}>
                <Icon className="size-4" aria-hidden="true" />
                {name}
            </span>
        </>
    );
}
