import Card from "../cards/card";

// A royal flush in diamonds, fanned.
export default function VideoPokerBackdrop() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute -right-6 -top-4 p-6 flex rotate-6 opacity-40 transition-opacity duration-300 group-hover:opacity-70 [mask-image:linear-gradient(to_left,black_55%,transparent)]"
        >
            {[47, 48, 49, 50, 51].map((card, i) => (
                <div key={card} className="-ml-8 w-16" style={{ transform: `rotate(${(i - 2) * 7}deg) translateY(${(i - 2) ** 2 * 3}px)` }}>
                    <Card card={card} />
                </div>
            ))}
        </div>
    );
}
