import Card from "../cards/card";

// A natural: the ace of spades and king of hearts.
export default function BlackjackBackdrop() {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute -right-8 -top-8 p-6 flex rotate-6 opacity-40 transition-opacity duration-300 group-hover:opacity-70 [mask-image:linear-gradient(to_left,black_55%,transparent)]"
        >
            {[12, 24].map((card, i) => (
                <div key={card} className={i ? "-ml-10 mt-6 w-28 rotate-6" : "w-28 -rotate-6"}>
                    <Card card={card} />
                </div>
            ))}
        </div>
    );
}
