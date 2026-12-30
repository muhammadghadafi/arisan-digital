import { Check, MessageCircle, X } from "lucide-react";
import { formatDate } from "../helpers/date";
import { formatRupiah } from "../helpers/rupiah";
import Button from "./Button";
import StatusBadge from "./StatusBadge";

// Yang perlu ditindak tampil paling atas
const statusOrder = ["pending", "rejected", "unpaid", "verified"];

export default function PaymentList({ group, round, loadingId, handleVerify }) {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const isAdmin = group.adminId === user?.id;

    // Semua anggota beserta pembayarannya, termasuk yang belum bayar
    const members = group.members
        .map((member) => {
            const payment = round.payments.find((el) => el.userId === member.id);

            return { ...member, payment, status: payment?.status || "unpaid" };
        })
        .sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status));

    // Chat WhatsApp dengan pesan tagihan yang sudah terisi
    function getWhatsappLink(member) {
        // 0812..., 812..., atau +62812... -> 62812...
        const phoneNumber = member.phoneNumber.replace(/^0/, "62").replace(/^8/, "628").replace("+", "");
        const text = `Halo ${member.name}, iuran "${group.name}" putaran ${round.roundNumber} sebesar ${formatRupiah(group.amount)} jatuh tempo ${formatDate(round.dueDate)}. Kalau sudah transfer, kirim buktinya di sini ya: ${window.location.origin}/rounds/${round.id}`;

        return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`;
    }

    return (
        <>
            <ul className="card">
                {members.map((member) => (
                    <li key={member.id} className="border-line px-4 py-3.5 not-first:border-t sm:px-5">
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <p className="font-bold wrap-anywhere">
                                {member.name}
                                {member.id === user?.id && <span className="font-normal text-muted"> (kamu)</span>}
                            </p>
                            <StatusBadge status={member.status} />
                        </div>

                        {/* Bukti hanya dikirim server ke admin dan pemiliknya */}
                        {member.payment?.proofUrl && (
                            <details open={isAdmin && member.status === "pending"} className="mt-1">
                                <summary className="w-fit rounded py-2 text-sm font-semibold text-primary-ink">Bukti transfer</summary>
                                <div className="mb-1 mt-2 flex flex-wrap items-start gap-4">
                                    <a href={member.payment.proofUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                                        <img
                                            src={member.payment.proofUrl.replace("/upload/", "/upload/w_320,q_auto,f_auto/")}
                                            alt={`Bukti transfer ${member.name}, klik untuk memperbesar`}
                                            loading="lazy"
                                            className="max-h-72 w-32 rounded-lg border border-line bg-soft object-cover object-top"
                                        />
                                    </a>
                                    <div className="min-w-48 flex-1 space-y-3">
                                        <p>
                                            <span className="block text-sm font-semibold text-muted">Catatan AI</span>
                                            {member.payment.aiNote || "Tidak ada catatan, cek fotonya langsung."}
                                        </p>

                                        {/* Status masih bisa diubah selama putaran belum dikocok */}
                                        {isAdmin && !round.winner && (
                                            <div className="flex flex-wrap gap-3">
                                                {member.status !== "verified" && (
                                                    <Button
                                                        type="button"
                                                        buttonName="Terima"
                                                        icon={Check}
                                                        onClick={() => handleVerify(member.payment.id, "verified")}
                                                        disabled={loadingId === member.payment.id}
                                                    />
                                                )}
                                                {member.status !== "rejected" && (
                                                    <Button
                                                        type="button"
                                                        variant="danger"
                                                        buttonName="Tolak"
                                                        icon={X}
                                                        onClick={() => handleVerify(member.payment.id, "rejected")}
                                                        disabled={loadingId === member.payment.id}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </details>
                        )}

                        {/* Nomor HP hanya dikirim server ke admin */}
                        {["unpaid", "rejected"].includes(member.status) && member.phoneNumber && member.id !== user?.id && (
                            <a
                                href={getWhatsappLink(member)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-success-ink underline decoration-2 underline-offset-4 hover:decoration-transparent"
                            >
                                <MessageCircle className="size-5" aria-hidden="true" />
                                Tagih lewat WhatsApp
                            </a>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
