export default function Loading({ text = "Memuat..." }) {
    return (
        <>
            <div aria-live="polite" className="grid place-items-center gap-4 py-24">
                <div className="flex w-14 flex-col-reverse overflow-hidden rounded border border-line" aria-hidden="true">
                    <span className="h-3.5 animate-stack bg-layer-green" />
                    <span className="h-3.5 animate-stack bg-layer-white [animation-delay:150ms]" />
                    <span className="h-3.5 animate-stack bg-layer-pink [animation-delay:300ms]" />
                </div>
                <p className="text-muted">{text}</p>
            </div>
        </>
    );
}
