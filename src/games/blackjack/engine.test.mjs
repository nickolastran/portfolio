// Run: node src/games/blackjack/engine.test.mjs
import assert from "node:assert";

import { canSplit, deal, dealerStep, double, hit, split, stand, value } from "./engine.mjs";

// "A" to a spade by default; suits never matter here.
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const cards = (text) => text.split(" ").map((r) => RANKS.indexOf(r));
// Cards in the order they're dealt: player, dealer, player, dealer, then draws.
const start = (text, bet = 100) => deal(bet, cards(text).reverse());
const finish = (g) => {
    while (g.phase === "dealer") g = dealerStep(g);
    return g;
};
const results = (g) => g.hands.map((h) => h.result);

// Values.
assert.deepEqual(value(cards("A K")), { total: 21, soft: true });
assert.deepEqual(value(cards("A A 9")), { total: 21, soft: true });
assert.deepEqual(value(cards("A 9 5")), { total: 15, soft: false });
assert.deepEqual(value(cards("A A A A")), { total: 14, soft: true });

// The bet leaves as the cards are dealt.
assert.equal(start("10 9 9 9").net, -100);

// Naturals.
let g = finish(start("A 9 K 9 5"));
assert.deepEqual([results(g), g.net, g.dealer.length], [["blackjack"], 150, 2], "3:2, and the dealer doesn't draw");
assert.equal(finish(start("A 9 K 9", 10)).net, 15, "3:2 stays whole on the smallest bet");
g = start("A K K A");
assert.equal(g.phase, "dealer");
assert.deepEqual([results(finish(g)), finish(g).net], [["push"], 0], "both natural");
g = start("10 A 9 K");
assert.equal(g.phase, "dealer", "a dealer natural ends it before you can act");
assert.deepEqual([results(finish(g)), finish(g).net], [["lose"], -100]);

// Win, push, lose.
assert.equal(finish(stand(start("10 10 10 9"))).net, 100);
assert.equal(finish(stand(start("10 10 9 9"))).net, 0);
assert.equal(finish(stand(start("10 10 8 9"))).net, -100);
assert.equal(finish(stand(start("10 10 2 6 K"))).net, 100, "dealer busts");
assert.equal(finish(stand(start("10 6 8 A"))).dealer.length, 2, "dealer stands on soft 17");
assert.equal(finish(stand(start("10 6 8 10 A"))).dealer.length, 3, "dealer hits 16");

// Busting ends the hand, and the dealer doesn't draw.
g = hit(start("10 10 6 6 K 5"));
assert.equal(g.phase, "dealer");
g = finish(g);
assert.deepEqual([results(g), g.net, g.dealer.length], [["bust"], -100, 2]);
assert.equal(hit(start("5 10 6 9 10")).phase, "dealer", "21 stands on its own");
assert.equal(hit(start("5 10 6 9 2")).phase, "player");
assert.equal(finish(hit(start("5 10 6 9 10"))).net, 100, "a drawn 21 pays even money, not 3:2");

// Double: one card, twice the bet.
g = double(start("5 10 6 8 10"));
assert.deepEqual([g.net, g.phase, g.hands[0].cards.length], [-200, "dealer", 3]);
assert.equal(finish(g).net, 200);
assert.equal(finish(double(start("5 10 6 8 2"))).net, -200);

// Split: second hand, second bet, each dealt a card.
g = start("8 10 8 7 3 K 10");
assert.ok(canSplit(g));
assert.ok(canSplit(start("K 9 10 9")), "any two tens");
assert.ok(!canSplit(start("8 10 9 7")));
g = split(g);
assert.deepEqual([g.net, g.hands.map((h) => value(h.cards).total), g.active], [-200, [11, 18], 0]);
assert.ok(!canSplit(g), "once");
g = finish(stand(hit(g)));
assert.deepEqual([results(g), g.net], [["win", "win"], 200]);
g = finish(stand(stand(split(start("8 10 8 8 10 K")))));
assert.deepEqual([results(g), g.net], [["push", "push"], 0]);
// Split aces get one card each, and that 21 isn't a natural.
g = split(start("A 10 A 8 K 5"));
assert.equal(g.phase, "dealer");
assert.deepEqual([results(finish(g)), finish(g).net], [["win", "lose"], 0]);
// First hand busts, second still plays and the dealer still draws.
g = hit(split(start("8 10 8 6 10 2 K 10")));
assert.deepEqual([g.active, g.phase], [1, "player"]);
g = finish(stand(g));
assert.deepEqual([results(g), g.net], [["bust", "win"], 0]);
// Doubling one split hand only raises that hand's bet.
g = double(split(start("8 10 8 8 3 10 10")));
assert.deepEqual([g.net, g.active], [-300, 1]);
assert.deepEqual([results(finish(stand(g))), finish(stand(g)).net], [["win", "push"], 200]);

// Nothing plays out of turn.
g = finish(stand(start("10 10 10 9")));
for (const act of [hit, stand, double, split, dealerStep]) assert.equal(act(g), g);
assert.equal(dealerStep(start("10 10 10 9")).phase, "player");

// Real decks: always ends, net matches the results.
for (let i = 0; i < 5000; i++) {
    let r = deal(100);
    if (canSplit(r) && r.phase === "player") r = split(r);
    while (r.phase === "player") r = value(r.hands[r.active].cards).total < 17 ? hit(r) : stand(r);
    r = finish(r);
    const pay = { bust: -100, lose: -100, push: 0, win: 100, blackjack: 150 };
    assert.equal(r.net, results(r).reduce((s, x) => s + pay[x], 0));
    assert.ok(value(r.dealer).total >= 17 || results(r).every((x) => x === "bust" || x === "blackjack"));
}

console.log("blackjack ok");
