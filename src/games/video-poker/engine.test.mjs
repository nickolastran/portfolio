// Run: node src/games/video-poker/engine.test.mjs
import assert from "node:assert";

import { deal, draw, HANDS, scoring, toggle } from "./engine.mjs";

const card = (t) => "23456789TJQKA".indexOf(t[0]) + 13 * "shcd".indexOf(t[1]);
const cards = (text) => text.split(" ").map(card);
const name = (text) => scoring(cards(text))?.name ?? null;

assert.equal(name("Ts Js Qs Ks As"), "Royal flush");
assert.equal(name("9s Ts Js Qs Ks"), "Straight flush");
assert.equal(name("As 2s 3s 4s 5s"), "Straight flush", "the low one isn't a royal");
assert.equal(name("9s 9h 9c 9d 2s"), "Four of a kind");
assert.equal(name("9s 9h 9c 2d 2s"), "Full house");
assert.equal(name("2s 4s 6s 8s Ks"), "Flush");
assert.equal(name("As 2h 3s 4s 5s"), "Straight");
assert.equal(name("Th Js Qs Ks As"), "Straight");
assert.equal(name("Qs Ks Ah 2s 3s"), null, "straights don't wrap");
assert.equal(name("9s 9h 9c 4d 2s"), "Three of a kind");
assert.equal(name("9s 9h 4c 4d 2s"), "Two pair");
assert.equal(name("Js Jh 4c 3d 2s"), "Jacks or better");
assert.equal(name("Ts Th 4c 3d 2s"), null);
assert.equal(name("2s 4h 6s 8s Ks"), null);

// The cards that make the hand.
assert.deepEqual(scoring(cards("Js 4h Jh 4c 9d")).hits, [0, 1, 2, 3]);
assert.deepEqual(scoring(cards("9s 9h 9c 9d 2s")).hits, [0, 1, 2, 3]);
assert.equal(scoring(cards("As 2h 3s 4s 5s")).hits.length, 5);

// A round: deal, hold, draw.
const deck = (text) => cards(text).reverse();
let g = deal(100, deck("Js 4h Jh 8c 9d 4s 4c 2d"));
assert.deepEqual([g.net, g.phase, g.hand.length], [-100, "hold", 5]);
g = toggle(toggle(toggle(g, 0), 2), 1);
g = toggle(g, 1);
assert.deepEqual(g.held, [true, false, true, false, false]);
const held = [g.hand[0], g.hand[2]];
g = draw(g);
assert.deepEqual([g.hand[0], g.hand[2]], held);
assert.deepEqual(g.hand, cards("Js 4s Jh 4c 2d"));
assert.deepEqual([g.phase, g.win, g.net], ["over", "Two pair", 100]);
assert.equal(draw(g), g);
assert.equal(toggle(g, 0), g);
g = draw(deal(10, deck("2s 4h 6s 8s Ks 3h 5c 7d 9c Jh")));
assert.deepEqual([g.win, g.net], [null, -10]);

// How often each hand is dealt, against the known odds for five cards.
const seen = Object.fromEntries(HANDS.map((h) => [h.name, 0]));
const N = 200000;
for (let i = 0; i < N; i++) {
    const s = scoring(deal(1).hand);
    if (s) seen[s.name]++;
}
const near = (n, p) => assert.ok(Math.abs(seen[n] / N - p) < 4 * Math.sqrt(p / N), `${n} ${seen[n] / N} vs ${p}`);
near("Jacks or better", 0.130021);
near("Two pair", 0.047539);
near("Three of a kind", 0.021128);
near("Straight", 0.003925);
near("Flush", 0.001965);
near("Full house", 0.001441);

console.log("video poker ok");
