// Video poker engine: Jacks or Better. Five cards, hold any, draw once.
// `net` is what the round has done to your chips so far.

import { rank, shuffled, suit } from "../cards/deck.mjs";

// Best first. `pays` is times the bet, counting the bet itself.
export const HANDS = [
    { name: "Royal flush", pays: 800 },
    { name: "Straight flush", pays: 50 },
    { name: "Four of a kind", pays: 25 },
    { name: "Full house", pays: 9 },
    { name: "Flush", pays: 6 },
    { name: "Straight", pays: 4 },
    { name: "Three of a kind", pays: 3 },
    { name: "Two pair", pays: 2 },
    { name: "Jacks or better", pays: 1 },
];

/** The paying hand in these five cards and which of them make it, or null. */
export function scoring(hand) {
    const ranks = hand.map(rank).sort((a, b) => a - b);
    const count = (r) => ranks.filter((x) => x === r).length;
    const groups = [...new Set(ranks)].map(count).sort((a, b) => b - a).join("");
    const flush = hand.every((c) => suit(c) === suit(hand[0]));
    const wheel = ranks.join() === "2,3,4,5,14";
    const straight = groups === "11111" && (wheel || ranks[4] - ranks[0] === 4);

    let name = null;
    if (straight && flush) name = ranks[0] === 10 ? "Royal flush" : "Straight flush";
    else if (groups === "41") name = "Four of a kind";
    else if (groups === "32") name = "Full house";
    else if (flush) name = "Flush";
    else if (straight) name = "Straight";
    else if (groups === "311") name = "Three of a kind";
    else if (groups === "221") name = "Two pair";
    else if (groups === "2111" && ranks.some((r) => r > 10 && count(r) === 2)) name = "Jacks or better";
    if (!name) return null;

    const whole = straight || flush;
    const hits = hand.flatMap((c, i) => (whole || count(rank(c)) > 1 ? [i] : []));
    return { ...HANDS.find((h) => h.name === name), hits };
}

export const deal = (bet, deck = shuffled()) => ({
    bet,
    deck: deck.slice(0, -5),
    hand: deck.slice(-5).reverse(),
    held: Array(5).fill(false),
    phase: "hold",
    win: null,
    net: -bet,
});

export const toggle = (g, i) => (g.phase === "hold" ? { ...g, held: g.held.map((h, j) => (j === i ? !h : h)) } : g);

/** Swap every card not held, and pay. */
export function draw(g) {
    if (g.phase !== "hold") return g;
    const deck = [...g.deck];
    const hand = g.hand.map((c, i) => (g.held[i] ? c : deck.pop()));
    const win = scoring(hand);
    return { ...g, deck, hand, phase: "over", win: win?.name ?? null, net: g.net + g.bet * (win?.pays ?? 0) };
}
