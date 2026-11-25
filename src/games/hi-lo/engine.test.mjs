// Run: node src/games/hi-lo/engine.test.mjs
import assert from "node:assert";

import { cashOut, deal, guess, odds } from "./engine.mjs";
import { rank } from "../cards/deck.mjs";

// A whole deck that deals these cards first.
const deck = (...first) => [...[...Array(52).keys()].filter((c) => !first.includes(c)), ...first.reverse()];

let g = deal(100, deck(6, 7, 1, 14)); // 8, 9, 3, 3
assert.deepEqual([g.net, g.pot, g.phase, g.seen], [-100, 100, "play", [6]]);

// 8 is the middle: 24 ways up, 24 down, so just under double.
assert.deepEqual(odds(g), { higher: 196, lower: 196 });
assert.equal(cashOut(g), g, "no cashing out before a guess");

g = guess(g, "higher");
assert.deepEqual([g.pot, g.net, g.phase, g.seen], [196, -100, "play", [6, 7]]);
const out = cashOut(g);
assert.deepEqual([out.phase, out.net], ["over", 96]);
assert.equal(guess(out, "lower"), out);
assert.equal(cashOut(out), out);

const lost = guess(g, "higher");
assert.deepEqual([lost.phase, lost.net, lost.pot], ["over", -100, 0]);

// A tie keeps the pot and plays on.
g = guess(g, "lower");
const pot = g.pot;
g = guess(g, "lower");
assert.deepEqual([g.pot, g.phase], [pot, "play"]);

// Nothing beats an ace, so higher isn't on offer.
g = deal(100, deck(12, 0));
assert.deepEqual(odds(g), { higher: 0, lower: 100 });
assert.equal(guess(g, "higher"), g);
assert.equal(guess(g, "lower").pot, 100, "a sure thing pays nothing extra");

// Calling every card right ends with the deck, paid out.
const down = [...Array(52).keys()].sort((a, b) => rank(b) - rank(a));
g = deal(10, [...down].reverse());
while (g.phase === "play") g = guess(g, odds(g).lower ? "lower" : "higher");
assert.ok(g.net >= 0);
assert.deepEqual([g.phase, g.net], ["over", g.pot - 10]);

// No guess is ever worth more than its stake, or the house goes broke.
for (let i = 0; i < 2000; i++) {
    let r = deal(1000);
    while (r.phase === "play") {
        const now = rank(r.seen.at(-1));
        const o = odds(r);
        for (const dir of ["higher", "lower"]) {
            const right = r.deck.filter((c) => (dir === "higher" ? rank(c) > now : rank(c) < now)).length;
            const ties = r.deck.filter((c) => rank(c) === now).length;
            assert.equal(right > 0, o[dir] > 0);
            assert.ok((right * o[dir]) / 100 + ties <= r.deck.length + 1e-9);
        }
        r = r.seen.length > 4 ? cashOut(r) : guess(r, o.higher && (Math.random() < 0.5 || !o.lower) ? "higher" : "lower");
    }
    assert.ok(Number.isInteger(r.net));
}

console.log("hi-lo ok");
