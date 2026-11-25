import { face, label, suit, SUITS } from "./deck.mjs";
import { cn } from "../../lib/utils";
import "./cards.css";

type Props = { card?: number; delay?: number; win?: boolean; className?: string };

/** A playing card; no card is a face-down one. Fills its container's width. */
export default function Card({ card, delay = 0, win = false, className }: Props) {
    const down = card === undefined;
    return (
        // Keyed by card, so a turned or swapped card plays its flip.
        <div
            key={card ?? "down"}
            role="img"
            aria-label={down ? "Face down" : label(card)}
            className={cn("card", down && "card-down", win && "card-win", className)}
            style={{ "--delay": `${delay}s` } as React.CSSProperties}
        >
            {!down && (
                <div aria-hidden className={suit(card) % 2 ? "text-red-600" : "text-neutral-900"}>
                    <span className="card-rank">{face(card)}</span>
                    <span className="card-pip">{SUITS[suit(card)]}&#xFE0E;</span>
                </div>
            )}
        </div>
    );
}
