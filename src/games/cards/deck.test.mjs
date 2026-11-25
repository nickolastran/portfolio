// Run: node src/games/cards/deck.test.mjs
import assert from "node:assert";

import { face, label, rank, shuffled, suit } from "./deck.mjs";

assert.equal(new Set(shuffled()).size, 52, "every card exactly once");
assert.deepEqual([0, 8, 12, 13].map(face), ["2", "10", "A", "2"]);
assert.deepEqual([rank(0), rank(12), suit(12), suit(13)], [2, 14, 0, 1]);
assert.equal(label(25), "A of hearts");

// Fair: over many shuffles every card tops the deck about equally often.
const tops = Array(52).fill(0);
for (let i = 0; i < 52000; i++) tops[shuffled().at(-1)]++;
assert.ok(tops.every((n) => n > 800 && n < 1200), "no card favored");

console.log("cards ok");
