// Contoh: "100000" -> "100.000"
function addDots(digits) {
    return String(digits).replace(/\B(?=(\d{3})+$)/g, ".");
}

// Kolom angka yang otomatis diberi titik ribuan
// value dan handleChange berisi angkanya saja, tanpa titik
export default function RupiahInput({ id, value, handleChange, invalid = false }) {
    function handleInput(e) {
        const input = e.target;
        // Titik dan huruf dibuang
        const digits = input.value.replace(/\D/g, "");
        // Jarak kursor dari ujung kanan, supaya kursor tidak melompat ke akhir saat titiknya bergeser
        const fromEnd = input.value.length - input.selectionStart;

        // Lebih dari 9 angka (miliaran) diabaikan
        input.value = addDots(digits.length > 9 ? value : digits);

        let position = Math.max(input.value.length - fromEnd, 0);

        // Backspace tepat setelah titik: kursor melewati titiknya
        if (e.nativeEvent.inputType === "deleteContentBackward" && input.value[position - 1] === ".") {
            position -= 1;
        }

        input.setSelectionRange(position, position);
        handleChange(input.value.replace(/\D/g, ""));
    }

    return (
        <>
            <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted" aria-hidden="true">Rp</span>
                <input
                    id={id}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="100.000"
                    className="input pl-11"
                    value={addDots(value)}
                    onChange={handleInput}
                    aria-invalid={invalid}
                    aria-describedby={invalid ? `${id}-error` : undefined}
                    required
                />
            </div>
        </>
    );
}
