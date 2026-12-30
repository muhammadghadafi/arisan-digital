import { useEffect, useState } from "react";
import { getToday } from "../helpers/date";
import { formatRupiah } from "../helpers/rupiah";
import Button from "./Button";
import RupiahInput from "./RupiahInput";

const periods = [
    { value: "weekly", name: "Tiap minggu" },
    { value: "monthly", name: "Tiap bulan" }
];

// Dipakai bersama oleh halaman AddGroup dan EditGroup
export default function GroupForm({ formName, handleSubmit, group, loading, errors }) {
    const [form, setForm] = useState({
        name: "",
        amount: "",
        period: "monthly",
        totalSlot: "",
        startDate: ""
    });
    const totalMember = group?.members?.length || 1;

    // Mengubah nilai form berdasarkan input
    function handleForm(value, fieldName) {
        setForm((oldValue) => {
            return {
                ...oldValue,
                [fieldName]: value
            };
        });
    }

    useEffect(() => {
        if (group) {
            setForm({
                name: group.name,
                amount: group.amount,
                period: group.period,
                totalSlot: group.totalSlot,
                startDate: group.startDate
            });
        }
    }, [group]);

    return (
        <>
            <form onSubmit={(e) => handleSubmit(e, { ...form, amount: Number(form.amount) })} className="slice space-y-5 p-5 sm:p-7">
                <div>
                    <label htmlFor="name" className="label">Nama arisan</label>
                    <input
                        id="name"
                        type="text"
                        className="input"
                        placeholder="Arisan RT 05"
                        maxLength={100}
                        value={form.name}
                        onChange={(e) => handleForm(e.target.value, "name")}
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? "name-error" : undefined}
                        required
                    />
                    {errors.name && <p id="name-error" className="field-error">{errors.name}</p>}
                </div>

                <div>
                    <label htmlFor="amount" className="label">Iuran per orang</label>
                    <RupiahInput id="amount" value={form.amount} handleChange={(value) => handleForm(value, "amount")} invalid={!!errors.amount} />
                    {errors.amount && <p id="amount-error" className="field-error">{errors.amount}</p>}
                </div>

                <fieldset>
                    <legend className="label">Jadwal iuran</legend>
                    <div className="grid grid-cols-2 gap-3">
                        {periods.map(({ value, name }) => (
                            <label
                                key={value}
                                className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border border-edge bg-card px-3.5 font-semibold has-checked:border-primary has-checked:bg-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
                            >
                                <input
                                    type="radio"
                                    name="period"
                                    value={value}
                                    className="size-4 accent-primary outline-none"
                                    checked={form.period === value}
                                    onChange={(e) => handleForm(e.target.value, "period")}
                                />
                                {name}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <label htmlFor="totalSlot" className="label">Jumlah anggota, termasuk kamu</label>
                    <input
                        id="totalSlot"
                        type="number"
                        inputMode="numeric"
                        className="input"
                        placeholder="10"
                        min={Math.max(2, totalMember)}
                        value={form.totalSlot}
                        onChange={(e) => handleForm(e.target.value, "totalSlot")}
                        aria-invalid={!!errors.totalSlot}
                        aria-describedby={errors.totalSlot ? "totalSlot-error" : undefined}
                        required
                    />
                    {errors.totalSlot && <p id="totalSlot-error" className="field-error">{errors.totalSlot}</p>}
                </div>

                <div>
                    <label htmlFor="startDate" className="label">Jatuh tempo putaran pertama</label>
                    <input
                        id="startDate"
                        type="date"
                        className="input"
                        min={getToday()}
                        value={form.startDate}
                        onChange={(e) => handleForm(e.target.value, "startDate")}
                        aria-invalid={!!errors.startDate}
                        aria-describedby={errors.startDate ? "startDate-error" : undefined}
                        required
                    />
                    {errors.startDate && <p id="startDate-error" className="field-error">{errors.startDate}</p>}
                </div>

                {/* Hitungan langsung, supaya aturannya jelas sebelum disimpan */}
                {form.amount >= 1000 && form.totalSlot >= 2 && (
                    <p className="rounded-lg bg-soft px-4 py-3">
                        Pemenang tiap putaran dapat <strong>{formatRupiah(form.amount * form.totalSlot)}</strong>. Arisan selesai
                        dalam <strong>{form.totalSlot} {form.period === "weekly" ? "minggu" : "bulan"}</strong>, setelah semua dapat giliran.
                    </p>
                )}

                <Button buttonName={formName} loading={loading} className="w-full" />
            </form>
        </>
    );
}
