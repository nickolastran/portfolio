"use client";

import { useRef } from "react";

import { deal, draw, HANDS, scoring, toggle } from "./engine.mjs";
import Card from "../cards/card";
import { useBet, useRound } from "../cards/chips";
import { label } from "../cards/deck.mjs";
import { Button, DealRow, Result, Table, useKeys } from "../cards/table";
import { cn } from "../../lib/utils";

type Game = { bet: number; deck: number[]; hand: number[]; held: boolean[]; phase: "hold" | "over"; win: string | null; net: number };

function VideoPoker() {
    const cards = useRef<HTMLDivElement>(null);
    const [game, play] = useRound<Game>("video-poker", cards);
    const { bet, setBet } = useBet();

    const over = !game || game.phase === "over";
    const made = game && scoring(game.hand);
    const stake = over ? bet : game.bet;
    const onDeal = () => bet && play(deal(bet) as Game);
    const onDraw = () => game && play(draw(game) as Game);
    const onHold = (i: number) => () => game && play(toggle(game, i) as Game);
    useKeys({ ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [String(i + 1), !over && onHold(i)])), Enter: over ? onDeal : onDraw });

    return (
        <>
            <table className="mt-6 w-full text-sm tabular-nums">
                <tbody>
                    {HANDS.map(({ name, pays }) => (
                        <tr key={name} className={cn("transition-colors", made?.name === name ? "bg-neutral-800 text-white" : "text-neutral-500")}>
                            <td className="rounded-l-md px-3 py-1">{name}</td>
                            <td className="rounded-r-md px-3 py-1 text-right">{(pays * stake).toLocaleString("en-US")}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div ref={cards} className="mt-8 grid grid-cols-5 gap-2">
                {Array.from({ length: 5 }, (_, i) => {
                    const held = !over && game.held[i];
                    const won = !!game && over && !!made?.hits.includes(i);
                    return (
                        <button
                            key={i}
                            aria-label={game ? `Hold ${label(game.hand[i])}` : "Face down"}
                            disabled={over}
                            aria-pressed={held}
                            onClick={onHold(i)}
                            className={cn("rounded-lg transition duration-150", held && "-translate-y-3 ring-2 ring-white ring-offset-2 ring-offset-neutral-950", over && game?.win && !won && "opacity-40")}
                        >
                            <Card card={game?.hand[i]} win={won} delay={i * 0.08} />
                        </button>
                    );
                })}
            </div>
            <Result net={game?.phase === "over" ? game.net : undefined} text={game?.win} />
            <div className="flex min-h-11 gap-2">
                {over ? (
                    <DealRow bet={bet} setBet={setBet} onDeal={onDeal} focus={!!game} />
                ) : (
                    <Button primary onClick={onDraw}>Draw</Button>
                )}
            </div>
        </>
    );
}

export default function VideoPokerPage() {
    return <Table title="Video Poker">{() => <VideoPoker />}</Table>;
}
