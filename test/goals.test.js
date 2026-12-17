import { test } from "node:test";
import assert from "node:assert/strict";
import { GOALS, Goals } from "../public/src/goals.js";

const nothing = () => ({
    drops: 0,
    pokes: 0,
    throws: 0,
    stretch: 1,
    dizzy: 0,
    jumps: 0,
    tallest: 0,
    feels: new Set(["wobbly"]),
    slips: 0,
    sleeps: 0,
    full: false,
});

test("goals go one at a time, in order", () => {
    const goals = new Goals();
    const stats = nothing();
    assert.equal(goals.check(stats), null);
    stats.pokes = 1;
    assert.equal(goals.check(stats), null, "poking comes second");
    stats.drops = 1;
    assert.equal(goals.check(stats).text, "Drop in a jelly");
    assert.equal(goals.check(stats).text, "Poke one");
    assert.equal(goals.label(), `3/${GOALS.length} · Throw one`);
});

test("everything done finishes the list", () => {
    const goals = new Goals();
    const all = {
        ...nothing(),
        drops: 1,
        pokes: 1,
        throws: 1,
        stretch: 2.5,
        dizzy: 1,
        jumps: 1,
        tallest: 3,
        feels: new Set(["bouncy", "wobbly", "firm"]),
        slips: 1,
        sleeps: 1,
        full: true,
    };
    while (goals.check(all));
    assert.ok(goals.finished);
    assert.equal(goals.label(), "Every goal done");
});

test("an odd saved number starts somewhere sensible", () => {
    assert.equal(new Goals(-4).index, 0);
    assert.equal(new Goals(999).index, GOALS.length);
    assert.equal(new Goals(2.5).index, 0);
});
