import Card from "../cards/card";

// A 7 of clubs, then something face down.
export default function HiLoBackdrop() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-8 p-6 flex gap-2 rotate-6 opacity-40 transition-opacity duration-300 group-hover:opacity-70 [mask-image:linear-gradient(to_left,black_55%,transparent)]"
        >
            {[31, undefined].map((card, i) => (
                <div key={i} className={i ? "mt-8 w-24" : "w-24"}>
                    <Card card={card} />
                </div>
            ))}
        </div>
    );
}
