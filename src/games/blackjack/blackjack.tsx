"use client";

import { useEffect, useRef } from "react";

import { canDouble, canSplit, deal, dealerStep, double, hit, split, stand, value } from "./engine.mjs";
import Card from "../cards/card";
import { useBet, useChips, useRound } from "../cards/chips";
import { Button, DealRow, Result, Table, useKeys } from "../cards/table";
import { cn } from "../../lib/utils";

type Outcome = "blackjack" | "win" | "push" | "lose" | "bust";
type Hand = { cards: number[]; bet: number; done: boolean; result: Outcome | null };
type Game = { bet: number; deck: number[]; hands: Hand[]; dealer: number[]; active: number; phase: "player" | "dealer" | "over"; net: number };

const NAMES: Record<Outcome, string> = { blackjack: "Blackjack", win: "Win", push: "Push", lose: "Lose", bust: "Bust" };

/** Cards fan out, and close up when there are too many to fit. */
function Fan({ cards, won = false, offset = 0 }: { cards: (number | undefined)[]; won?: boolean; offset?: number }) {
    return (
        <div className="flex w-full min-w-0 justify-center">
            {cards.map((card, i) => (
                <div key={i} className={cn("min-w-0 max-w-12", i === cards.length - 1 ? "shrink-0 basis-20" : "basis-12", i === cards.length - 1 && "max-w-20")}>
                    <div className="w-20">
                        {/* The opening cards go round the table; later ones come one at a time. */}
                        <Card card={card} win={won} delay={won ? i * 0.1 : i < 2 ? i * 0.24 + offset : 0} />
                    </div>
                </div>
            ))}
        </div>
    );
}

function Blackjack() {
    const felt = useRef<HTMLDivElement>(null);
    const [game, play] = useRound<Game>("blackjack", felt);
    const { bet, setBet } = useBet();
    const chips = useChips();

    // The dealer plays a card at a time.
    useEffect(() => {
        if (game?.phase !== "dealer") return;
        const id = setTimeout(() => play(dealerStep(game) as Game), 700);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- one step per game state
    }, [game]);

    const over = !game || game.phase === "over";
    const turn = game?.phase === "player";
    const hand = game?.hands[game.active];
    const afford = !!hand && chips >= hand.bet;
    const onDeal = () => bet && play(deal(bet) as Game);
    const act = (move: (g: Game) => unknown) => () => game && play(move(game) as Game);
    const onDouble = !!game && canDouble(game) && afford && act(double);
    const onSplit = !!game && canSplit(game) && afford && act(split);
    useKeys({ h: turn && act(hit), s: turn && act(stand), d: onDouble, p: onSplit, Enter: over && onDeal });

    const dealer: (number | undefined)[] = game ? (turn ? [game.dealer[0], undefined] : game.dealer) : [undefined, undefined];
    const hands: Pick<Hand, "result">[] = game?.hands ?? [{ result: null }];

    return (
        <>
            <div ref={felt} className="mt-8">
                <Fan cards={dealer} offset={turn ? 0.12 : 0} />
                <p className="mt-2 h-6 text-center tabular-nums text-neutral-400" aria-label="Dealer total">
                    {game && value(dealer.filter((c) => c !== undefined)).total}
                </p>
                <Result
                    pot={over ? undefined : -game.net}
                    net={game?.phase === "over" ? game.net : undefined}
                    text={game?.phase === "over" && (game.net === 0 || game.hands.length === 1) ? NAMES[game.net === 0 ? "push" : game.hands[0].result!] : null}
                />
                <div className="flex gap-4">
                    {hands.map(({ result }, i) => {
                        const cards = game ? game.hands[i].cards : [undefined, undefined];
                        const { total, soft } = value(cards.filter((c) => c !== undefined));
                        return (
                            <div key={i} className={cn("min-w-0 flex-1 transition-opacity", turn && i !== game.active && "opacity-40")}>
                                <Fan cards={cards} won={result === "win" || result === "blackjack"} />
                                <p className="mt-2 h-6 text-center tabular-nums text-neutral-200" aria-label="Your total">
                                    {game && (soft && total < 21 && turn ? `${total - 10} / ${total}` : total)}
                                    {result && hands.length > 1 && <span className="text-neutral-500"> {NAMES[result]}</span>}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
            <div className="mt-8 flex min-h-11 gap-2">
                {over ? (
                    <DealRow bet={bet} setBet={setBet} onDeal={onDeal} focus={!!game} />
                ) : (
                    <>
                        <Button primary onClick={act(hit)} disabled={!turn}>Hit</Button>
                        <Button onClick={act(stand)} disabled={!turn}>Stand</Button>
                        <Button onClick={onDouble || undefined} disabled={!onDouble}>Double</Button>
                        {game.hands.length === 1 && <Button onClick={onSplit || undefined} disabled={!onSplit}>Split</Button>}
                    </>
                )}
            </div>
        </>
    );
}

export default function BlackjackPage() {
    return <Table title="Blackjack">{() => <Blackjack />}</Table>;
}
