// Blackjack engine. Dealer stands on every 17, a natural pays 3:2, one split.
// Every move is a pure step from one round to the next. `net` is what the
// round has done to your chips so far, so the bet shows up in it right away.

import { rank, shuffled } from "../cards/deck.mjs";

const points = (card) => (rank(card) === 14 ? 11 : Math.min(rank(card), 10));

/** Best total, and whether an ace in it still counts 11. */
export function value(cards) {
    let total = cards.reduce((s, c) => s + points(c), 0);
    let aces = cards.filter((c) => rank(c) === 14).length;
    for (; total > 21 && aces; aces--) total -= 10;
    return { total, soft: aces > 0 };
}

const natural = (cards) => cards.length === 2 && value(cards).total === 21;
const newHand = (cards, bet, done = false) => ({ cards, bet, done, result: null });

export function deal(bet, deck = shuffled()) {
    const [p1, d1, p2, d2] = deck.slice(-4).reverse();
    const [player, dealer] = [[p1, p2], [d1, d2]];
    return {
        bet,
        deck: deck.slice(0, -4),
        hands: [newHand(player, bet)],
        dealer,
        active: 0,
        phase: natural(player) || natural(dealer) ? "dealer" : "player",
        net: -bet,
    };
}

/** On to the next hand that can still act, or to the dealer. */
function advance(g) {
    const active = g.hands.findIndex((h) => !h.done && value(h.cards).total < 21);
    return active < 0 ? { ...g, phase: "dealer" } : { ...g, active };
}

const withHand = (g, hand) => g.hands.map((h, i) => (i === g.active ? hand : h));

export function hit(g) {
    if (g.phase !== "player") return g;
    const h = g.hands[g.active];
    return advance({ ...g, deck: g.deck.slice(0, -1), hands: withHand(g, { ...h, cards: [...h.cards, g.deck.at(-1)] }) });
}

export function stand(g) {
    if (g.phase !== "player") return g;
    return advance({ ...g, hands: withHand(g, { ...g.hands[g.active], done: true }) });
}

export const canDouble = (g) => g.phase === "player" && g.hands[g.active].cards.length === 2;

/** Twice the bet, one more card, done. */
export function double(g) {
    if (!canDouble(g)) return g;
    const h = g.hands[g.active];
    return hit({ ...g, net: g.net - h.bet, hands: withHand(g, { ...h, bet: h.bet * 2, done: true }) });
}

export const canSplit = (g) =>
    g.phase === "player" && g.hands.length === 1 && g.hands[0].cards.length === 2 && points(g.hands[0].cards[0]) === points(g.hands[0].cards[1]);

/** Two hands, each dealt a card. Aces get only that card. */
export function split(g) {
    if (!canSplit(g)) return g;
    const [a, b] = g.hands[0].cards;
    const aces = rank(a) === 14;
    const hands = [newHand([a, g.deck.at(-1)], g.bet, aces), newHand([b, g.deck.at(-2)], g.bet, aces)];
    return advance({ ...g, deck: g.deck.slice(0, -2), hands, net: g.net - g.bet });
}

const PAYS = { blackjack: 2.5, win: 2, push: 1, lose: 0, bust: 0 };

/** The dealer's next move: one card, or settling up. */
export function dealerStep(g) {
    if (g.phase !== "dealer") return g;
    const isNatural = (h) => g.hands.length === 1 && natural(h.cards);
    const dealer = value(g.dealer).total;
    const contested = g.hands.some((h) => value(h.cards).total <= 21 && !isNatural(h));
    if (contested && dealer < 17) return { ...g, deck: g.deck.slice(0, -1), dealer: [...g.dealer, g.deck.at(-1)] };

    const hands = g.hands.map((h) => {
        const { total } = value(h.cards);
        let result = "lose";
        if (total > 21) result = "bust";
        else if (isNatural(h) && !natural(g.dealer)) result = "blackjack";
        else if (dealer > 21 || total > dealer) result = "win";
        else if (total === dealer) result = "push";
        return { ...h, result };
    });
    return { ...g, hands, phase: "over", net: g.net + hands.reduce((s, h) => s + h.bet * PAYS[h.result], 0) };
}
