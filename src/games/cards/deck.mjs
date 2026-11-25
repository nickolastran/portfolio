// A card is a number 0-51: thirteen ranks (2 up to ace) in each of four suits.

export const SUITS = ["♠", "♥", "♣", "♦"];
const NAMES = ["spades", "hearts", "clubs", "diamonds"];
const FACES = { 11: "J", 12: "Q", 13: "K", 14: "A" };

/** 2-14; ace is 14. */
export const rank = (card) => (card % 13) + 2;
export const suit = (card) => Math.floor(card / 13);
export const face = (card) => FACES[rank(card)] ?? String(rank(card));
export const label = (card) => `${face(card)} of ${NAMES[suit(card)]}`;

/** A fresh, fairly shuffled deck. Cards come off the end. */
export function shuffled(rand = Math.random) {
    const deck = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}
