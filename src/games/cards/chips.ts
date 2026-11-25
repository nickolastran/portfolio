import { useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";

import { celebrate } from "./celebrate";

// Play money: one balance for every card game.
const START = 1000;
const CHIPS_KEY = "chips";
const BET_KEY = "chips-bet";
export const BETS = [10, 50, 100, 500];

function load<T>(key: string): T | null {
    try {
        return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
        return null;
    }
}

function save(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {}
}

const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
    listeners.add(fn);
    addEventListener("storage", fn);
    return () => {
        listeners.delete(fn);
        removeEventListener("storage", fn);
    };
}

// The last balance written, for browsers that won't store it.
let fallback = START;

function chips() {
    const n = load<number>(CHIPS_KEY);
    return Number.isInteger(n) && n! >= 0 ? n! : fallback;
}

// Every change starts from the stored balance, so two open tabs can't overwrite each other.
function setChips(n: number) {
    fallback = Math.max(0, n);
    save(CHIPS_KEY, fallback);
    listeners.forEach((fn) => fn());
}

export const useChips = () => useSyncExternalStore(subscribe, chips, () => START);
export const refill = () => setChips(START);

/** The bet, remembered between games, and never more than you have. */
export function useBet() {
    const balance = useChips();
    const [wanted, setWanted] = useState(() => load<number>(BET_KEY) ?? 50);
    const bet = BETS.findLast((b) => b <= Math.min(wanted, balance)) ?? 0;
    const setBet = (b: number) => {
        save(BET_KEY, b);
        setWanted(b);
    };
    return { bet, setBet };
}

type Round = { bet: number; net: number; phase: string };

/**
 * The round being played, saved with its chips on every move, so a refresh
 * resumes it. A win celebrates from `from`.
 */
export function useRound<T extends Round>(key: string, from: RefObject<HTMLElement | null>) {
    const [round, setRound] = useState(() => {
        const saved = load<T & { deck?: unknown }>(key);
        return Array.isArray(saved?.deck) ? (saved as T) : null;
    });
    const play = (next: T) => {
        if (next === round) return;
        // A finished round is already in the balance; the next starts from zero.
        setChips(chips() + next.net - (round && round.phase !== "over" ? round.net : 0));
        save(key, next);
        setRound(next);
        if (next.phase === "over" && next.net > 0 && from.current) celebrate(from.current, next.net / next.bet);
    };
    return [round, play] as const;
}
