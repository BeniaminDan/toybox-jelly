import { test } from "node:test";
import assert from "node:assert/strict";
import { Mood } from "../public/src/mood.js";
import { seeded } from "../public/src/maths.js";

const calm = {
    held: false,
    poked: false,
    flying: false,
    squashed: 1,
    stretched: 1,
    bump: 0,
    knock: 0,
    moving: 0,
    look: null,
};

function live(mood, seconds, what = {}) {
    for (let t = 0; t < seconds; t += 1 / 60) mood.update(1 / 60, { ...calm, ...what });
}

test("a poke makes it giggle, then it calms down", () => {
    const mood = new Mood(seeded(1));
    live(mood, 0.1, { poked: true });
    assert.equal(mood.feeling, "giggling");
    assert.equal(mood.eyes, "happy");
    live(mood, 2);
    assert.equal(mood.feeling, "calm");
});

test("a hard knock leaves it dizzy for a while", () => {
    const mood = new Mood(seeded(1));
    mood.update(1 / 60, { ...calm, bump: 2000, knock: 2000 });
    assert.equal(mood.feeling, "dizzy");
    live(mood, 1);
    assert.equal(mood.feeling, "dizzy");
    live(mood, 2);
    assert.notEqual(mood.feeling, "dizzy");
});

test("left alone it falls asleep, and a knock wakes it", () => {
    const mood = new Mood(seeded(1));
    live(mood, 16);
    assert.equal(mood.feeling, "asleep");
    live(mood, 3);
    assert.ok(mood.sleep > 0.9);
    mood.update(1 / 60, { ...calm, bump: 300 });
    assert.equal(mood.feeling, "waking");
});

test("held and pulled hard, it strains", () => {
    const mood = new Mood(seeded(1));
    live(mood, 0.2, { held: true });
    assert.equal(mood.feeling, "held");
    live(mood, 0.2, { held: true, stretched: 2 });
    assert.equal(mood.feeling, "strained");
});

test("its eyes follow what it watches", () => {
    const mood = new Mood(seeded(1));
    live(mood, 1, { look: [1, -0.5] });
    assert.ok(mood.lookX > 0.95 && mood.lookY < -0.45);
});
