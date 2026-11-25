// Hi-Lo engine: call the next card higher or lower to grow the pot, cash out
// anytime. Ties keep the pot. `net` is what the round has done to your chips.

import { rank, shuffled } from "../cards/deck.mjs";

export const deal = (bet, deck = shuffled()) => ({ bet, pot: bet, deck: deck.slice(0, -1), seen: deck.slice(-1), phase: "play", net: -bet });

/**
 * What each call multiplies the pot by, in hundredths; 0 if it can't win.
 * The fair price from the cards left, less 2% for the house.
 */
export function odds(g) {
    const now = rank(g.seen.at(-1));
    const higher = g.deck.filter((c) => rank(c) > now).length;
    const lower = g.deck.filter((c) => rank(c) < now).length;
    const price = (n) => (n ? Math.max(100, Math.floor((98 * (higher + lower)) / n)) : 0);
    return { higher: price(higher), lower: price(lower) };
}

export function guess(g, dir) {
    const times = odds(g)[dir];
    if (g.phase !== "play" || !times) return g;
    const card = g.deck.at(-1);
    const diff = rank(card) - rank(g.seen.at(-1));
    const next = { ...g, deck: g.deck.slice(0, -1), seen: [...g.seen, card] };
    if (diff && diff > 0 !== (dir === "higher")) return { ...next, pot: 0, phase: "over" };
    if (diff) next.pot = Math.floor((g.pot * times) / 100);
    // Nothing left to call: the pot is yours.
    const left = odds(next);
    return left.higher || left.lower ? next : cashOut(next);
}

export const canCashOut = (g) => g.phase === "play" && g.seen.length > 1;

export const cashOut = (g) => (canCashOut(g) ? { ...g, phase: "over", net: g.net + g.pot } : g);
