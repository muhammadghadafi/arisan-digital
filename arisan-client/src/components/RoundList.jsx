import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { formatDate } from "../helpers/date";

// Urutan warnanya sama dengan LayerCake
const layerColors = ["bg-layer-green", "bg-layer-white", "bg-layer-pink"];

export default function RoundList({ rounds }) {
    // Putaran dikocok berurutan, jadi yang berjalan adalah yang pertama belum punya pemenang
    const activeRound = rounds.find((el) => !el.winner);

    return (
        <>
            <ol className="card overflow-hidden">
                {rounds.map((round, i) => (
                    <li key={round.id} className="border-line not-first:border-t">
                        <Link
                            to={`/rounds/${round.id}`}
                            className={`flex min-h-16 items-center gap-4 pr-3 -outline-offset-3 hover:bg-soft ${round.id === activeRound?.id ? "bg-soft" : ""}`}
                        >
                            {/* Lapisannya diarsir dulu, lalu berwarna setelah putaran dikocok */}
                            <span
                                aria-hidden="true"
                                className={`w-5 shrink-0 self-stretch border-r border-line ${round.winner ? layerColors[i % 3] : "hatched"}`}
                            />
                            <span className="py-3">
                                <span className="block font-bold">Putaran {round.roundNumber}</span>
                                <span className="block text-sm text-muted">{formatDate(round.dueDate)}</span>
                            </span>
                            <span className="ml-auto text-right wrap-anywhere">
                                {round.winner ? (
                                    <>
                                        <span className="block text-sm text-muted">Pemenang</span>
                                        <span className="block font-bold">{round.winner.name}</span>
                                    </>
                                ) : (
                                    <span className={round.id === activeRound?.id ? "font-bold text-primary-ink" : "text-muted"}>
                                        {round.id === activeRound?.id ? "Sedang berjalan" : "Belum dikocok"}
                                    </span>
                                )}
                            </span>
                            <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
                        </Link>
                    </li>
                ))}
            </ol>
        </>
    );
}
