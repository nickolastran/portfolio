"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useRef } from "react";

import { canCashOut, cashOut, deal, guess, odds } from "./engine.mjs";
import Card from "../cards/card";
import { useBet, useRound } from "../cards/chips";
import { Button, DealRow, Result, Table, useKeys } from "../cards/table";

type Game = { bet: number; pot: number; deck: number[]; seen: number[]; phase: "play" | "over"; net: number };

const TRAIL = 7;

function HiLo() {
    const top = useRef<HTMLDivElement>(null);
    const [game, play] = useRound<Game>("hi-lo", top);
    const { bet, setBet } = useBet();

    const over = !game || game.phase === "over";
    const price = game && !over ? odds(game) : { higher: 0, lower: 0 };
    const onDeal = () => bet && play(deal(bet) as Game);
    const onGuess = (dir: "higher" | "lower") => !!price[dir] && (() => play(guess(game!, dir) as Game));
    const onCash = !!game && canCashOut(game) && (() => play(cashOut(game) as Game));
    useKeys({ ArrowUp: onGuess("higher"), ArrowDown: onGuess("lower"), Enter: over ? onDeal : onCash });

    const seen = game?.seen ?? [];
    const now = seen.at(-1);

    const call = (dir: "higher" | "lower", name: string, Icon: typeof ArrowUp) => {
        const run = onGuess(dir);
        return (
            <Button primary onClick={run || undefined} disabled={!run}>
                <Icon size={16} aria-hidden />
                {name}
                {run && <span className="font-normal text-neutral-600">{(price[dir] / 100).toFixed(2)}×</span>}
            </Button>
        );
    };

    return (
        <>
            <div aria-label="Cards so far" className="mt-6 flex h-14 justify-center gap-1.5">
                {seen.slice(0, -1).slice(-TRAIL).map((card) => (
                    <div key={card} className="w-10 opacity-50">
                        <Card card={card} />
                    </div>
                ))}
            </div>
            <div ref={top} className="mx-auto mt-6 w-40">
                <Card card={now} win={!!game && game.pot > game.bet} />
            </div>
            <Result pot={over ? undefined : game.pot} net={over ? game?.net : undefined} text={game?.net === 0 ? "Even" : null} />
            <div className="flex min-h-24 flex-wrap content-start gap-2">
                {over ? (
                    <DealRow bet={bet} setBet={setBet} onDeal={onDeal} focus={!!game} />
                ) : (
                    <>
                        {call("higher", "Higher", ArrowUp)}
                        {call("lower", "Lower", ArrowDown)}
                        <Button onClick={onCash || undefined} disabled={!onCash} className="basis-full">Cash out</Button>
                    </>
                )}
            </div>
        </>
    );
}

export default function HiLoPage() {
    return <Table title="Hi-Lo">{() => <HiLo />}</Table>;
}
