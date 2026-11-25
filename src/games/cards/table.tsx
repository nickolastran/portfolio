"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

import { ARRIVES, calm } from "./celebrate";
import { BETS, refill, useChips } from "./chips";
import { cn } from "../../lib/utils";
import { paint } from "../palette";

const CHIP_COLORS = [paint(10), paint(6), paint(1), paint(13)];

/** Counts down at once when you bet, and up as a win's chips arrive. */
function Balance() {
    const chips = useChips();
    const value = useMotionValue(chips);
    const text = useTransform(value, (v) => Math.round(v).toLocaleString("en-US"));
    useEffect(() => {
        if (calm()) return value.set(chips);
        const up = chips > value.get();
        const run = animate(value, chips, up ? { delay: ARRIVES, duration: 0.8 } : { duration: 0.25 });
        return () => run.stop();
    }, [chips, value]);
    return (
        <span data-balance className="ml-auto flex items-center gap-2 text-lg font-semibold tabular-nums text-white">
            <span aria-hidden className="size-4 rounded-full border-2 border-dashed border-white" style={{ backgroundColor: CHIP_COLORS[2] }} />
            <motion.span aria-hidden>{text}</motion.span>
            <span className="sr-only">{chips} chips</span>
        </span>
    );
}

const noop = () => () => {};

/** The page around a card game. Shuffles and chips only exist in the browser, so the game mounts there. */
export function Table({ title, children }: { title: string; children: () => React.ReactNode }) {
    const mounted = useSyncExternalStore(noop, () => true, () => false);
    return (
        <div className="mx-auto max-w-md px-4 pb-12 pt-24">
            <header className="flex items-center gap-1">
                <Link
                    href="/games"
                    title="Games"
                    aria-label="Back to games"
                    className="-ml-3 grid size-10 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-800/60 hover:text-neutral-200"
                >
                    <ChevronLeft size={22} />
                </Link>
                <h1 className="text-2xl font-bold text-white">{title}</h1>
                {mounted && <Balance />}
            </header>
            {mounted && children()}
        </div>
    );
}

export function Button({ primary, className, ...props }: React.ComponentProps<"button"> & { primary?: boolean }) {
    return (
        <button
            // A held Enter must not play round after round.
            onKeyDown={(e) => e.repeat && e.preventDefault()}
            className={cn(
                "flex h-11 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold tabular-nums disabled:opacity-30",
                primary ? "bg-neutral-200 text-neutral-950 enabled:hover:bg-white" : "bg-neutral-800 text-neutral-100 enabled:hover:bg-neutral-700",
                className,
            )}
            {...props}
        />
    );
}

/** Between rounds: pick a bet and deal, or get back on your feet. */
export function DealRow({ bet, setBet, onDeal, focus }: { bet: number; setBet: (b: number) => void; onDeal: () => void; focus: boolean }) {
    const chips = useChips();
    if (!bet)
        return (
            <Button primary onClick={refill} autoFocus={focus}>
                Get 1,000 chips
            </Button>
        );
    return (
        <>
            <div role="group" aria-label="Bet" className="flex gap-1.5">
                {BETS.map((b, i) => (
                    <button
                        key={b}
                        aria-label={`Bet ${b}`}
                        aria-pressed={b === bet}
                        disabled={b > chips}
                        onClick={() => setBet(b)}
                        className={cn(
                            "grid size-11 place-items-center rounded-full border-[3px] border-dashed border-white text-xs font-bold text-neutral-950 transition disabled:opacity-20",
                            b === bet ? "ring-2 ring-white ring-offset-2 ring-offset-neutral-950" : "scale-90 opacity-50 enabled:hover:opacity-100",
                        )}
                        style={{ backgroundColor: CHIP_COLORS[i] }}
                    >
                        {b}
                    </button>
                ))}
            </div>
            <Button primary onClick={onDeal} autoFocus={focus} className="ml-2">
                Deal
            </Button>
        </>
    );
}

/** Keys that act anywhere on the page. Enter on a focused button stays that button's. */
export function useKeys(keys: Record<string, (() => void) | false | undefined>) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const run = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
            if (!run || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
            if (e.key === "Enter" && (e.target as Element).closest("button, a")) return;
            e.preventDefault();
            run();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });
}

const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-US");

/** What's at stake, then what the round was worth. Keeps its height while there's nothing to say. */
export function Result({ text, net, pot }: { text?: string | null; net?: number; pot?: number }) {
    return (
        <p aria-live="polite" className="grid h-14 place-items-center text-2xl font-bold tabular-nums">
            {/* Keyed, so it pops each time it grows. */}
            {pot !== undefined && (
                <span key={pot} className="result text-white" style={{ animationDelay: "0s" }}>
                    {pot.toLocaleString("en-US")}
                </span>
            )}
            {net !== undefined && (
                <span className={cn("result", net > 0 ? "result-win" : net < 0 ? "text-neutral-500" : "text-neutral-300")}>
                    {[text, net !== 0 && signed(net)].filter(Boolean).join(" ")}
                </span>
            )}
        </p>
    );
}
