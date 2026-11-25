import Blackjack from "../../../games/blackjack/blackjack";

export const metadata = { title: "Blackjack - Nickolas Tran" };

export default function BlackjackPage() {
    return (
        <main className="min-h-screen">
            <Blackjack />
        </main>
    );
}
