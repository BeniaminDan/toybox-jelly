import { test } from "node:test";
import assert from "node:assert/strict";
import { Shelf } from "../public/src/shelf.js";
import { SCENES } from "../public/src/scenes.js";
import { seeded } from "../public/src/maths.js";

const FRAME = 1 / 60;
const look = () => null;

function shelfFor(width, height, scene = "night") {
    const room = SCENES[scene].room(width, height);
    return new Shelf({ room, colours: SCENES[scene].colours, random: seeded(2) });
}

function run(shelf, seconds) {
    for (let t = 0; t < seconds; t += FRAME) shelf.update(FRAME, look);
}

test("the shelf fills up, then says no to more", () => {
    const shelf = shelfFor(390, 740);
    let dropped = 0;
    while (shelf.drop(195, 100)) {
        dropped++;
        run(shelf, 0.15);
        assert.ok(dropped < 100);
    }
    assert.ok(dropped >= 12 && dropped <= 60, `holds ${dropped}`);
});

test("clearing sends every jelly off, and then there's room again", () => {
    const shelf = shelfFor(1200, 750);
    for (let k = 0; k < 8; k++) shelf.drop(200 + k * 100, 200);
    run(shelf, 2);
    shelf.clear();
    run(shelf, 4);
    assert.equal(shelf.jellies.length, 0);
    assert.equal(shelf.world.bodies.length, 0);
    assert.ok(shelf.drop(600, 200));
});

test("a smaller room keeps every jelly, dropping those left outside back in", () => {
    const shelf = shelfFor(1200, 750);
    for (let k = 0; k < 10; k++) shelf.drop(100 + k * 110, 200);
    run(shelf, 3);
    shelf.setRoom(SCENES.jar.room(1200, 750));
    run(shelf, 4);
    const { walls } = shelf.world;
    assert.equal(shelf.jellies.length, 10);
    for (const { body, radius } of shelf.jellies) {
        assert.ok(walls.holds(body.cx, body.cy), "inside the room");
        assert.ok(!walls.glass.near(body.cx, body.cy, radius * 0.5), "not stuck on the glass");
    }
});

test("a jelly pulled too far by two fingers slips out of one", () => {
    const shelf = shelfFor(1200, 750);
    const jelly = shelf.drop(600, 500);
    run(shelf, 1);
    const { cx, cy } = jelly.body;
    const left = shelf.grab(jelly, cx - 10, cy);
    const right = shelf.grab(jelly, cx + 10, cy);
    for (let k = 1; k <= 30; k++) {
        left.moveTo(cx - 10 - k * 8, cy);
        right.moveTo(cx + 10 + k * 8, cy);
        run(shelf, FRAME);
    }
    assert.equal(jelly.body.held, 1);
    assert.equal(jelly.slipped, true);
    shelf.letGo(left);
    assert.equal(jelly.body.held, 0);
});

test("a poke makes the jelly giggle", () => {
    const shelf = shelfFor(1200, 750);
    const jelly = shelf.drop(600, 500);
    run(shelf, 1);
    shelf.poke(jelly, jelly.body.cx + 20, jelly.body.cy);
    run(shelf, 0.1);
    assert.equal(jelly.mood.feeling, "giggling");
});

test("pressing Jump again and again doesn't send them ever higher", () => {
    const shelf = shelfFor(1200, 750);
    for (let k = 0; k < 10; k++) shelf.drop(200 + k * 80, 200);
    run(shelf, 3);
    let fastest = 0;
    for (let k = 0; k < 10; k++) {
        shelf.jump();
        for (let t = 0; t < 0.12; t += FRAME) {
            shelf.update(FRAME, look);
            for (const body of shelf.world.bodies) fastest = Math.max(fastest, -body.speedY);
        }
    }
    assert.ok(fastest < 1800 * shelf.scale, `rose at ${Math.round(fastest)} px/s`);
});

// How much of the smaller of two jellies lies inside the other, at worst, from 0 to 1.
function worstOverlap(shelf) {
    const bodies = shelf.world.bodies.filter((body) => !body.leaving);
    let worst = 0;
    for (const [n, a] of bodies.entries()) {
        for (const b of bodies.slice(n + 1)) {
            const left = Math.max(a.left, b.left);
            const right = Math.min(a.right, b.right);
            const top = Math.max(a.top, b.top);
            const bottom = Math.min(a.bottom, b.bottom);
            let both = 0;
            for (let y = top + 1; y < bottom; y += 2) {
                for (let x = left + 1; x < right; x += 2) if (a.contains(x, y) && b.contains(x, y)) both++;
            }
            worst = Math.max(worst, (both * 4) / Math.min(a.area, b.area));
        }
    }
    return worst;
}

function drag(shelf, jelly, path, seconds) {
    const grip = shelf.grab(jelly, jelly.body.cx, jelly.body.cy);
    const [startX, startY] = [jelly.body.cx, jelly.body.cy];
    let from = [startX, startY];
    for (const to of path) {
        for (let t = 0; t < seconds; t += FRAME) {
            const k = Math.min(1, t / seconds);
            grip.moveTo(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k);
            shelf.update(FRAME, look);
        }
        from = to;
    }
    shelf.letGo(grip);
}

test("jellies dragged into a full pile and let go don't stay overlapped", () => {
    for (const feel of ["wobbly", "firm"]) {
        const shelf = shelfFor(1500, 820);
        shelf.setFeel(feel, false);
        const random = seeded(4);
        while (!shelf.full) {
            shelf.drop(150 + 1200 * random(), 120);
            run(shelf, 0.25);
        }
        run(shelf, 2);
        for (let round = 0; round < 5; round++) {
            const jellies = shelf.jellies.filter((jelly) => !jelly.body.leaving);
            const pick = () => jellies[Math.floor(random() * jellies.length)];
            const [jelly, into] = [pick(), pick()];
            drag(shelf, jelly, [[into.body.cx, into.body.cy + 20]], 0.2 + random() * 0.6);
            run(shelf, 2.5);
            assert.ok(worstOverlap(shelf) < 0.05, `${feel}: ${worstOverlap(shelf).toFixed(2)} of one inside another`);
        }
    }
});

// A jelly whose ring crosses a side of the jar below the rim is threaded on the glass.
function threaded(body, glass) {
    for (const wallX of [glass.leftX, glass.rightX]) {
        for (let j = 0; j < body.count; j++) {
            const k = (j + 1) % body.count;
            if (body.x[j] > wallX === body.x[k] > wallX) continue;
            const t = (wallX - body.x[j]) / (body.x[k] - body.x[j]);
            const crossY = body.y[j] + (body.y[k] - body.y[j]) * t;
            if (crossY > glass.top + glass.half + 2 && crossY < glass.cornerY) return true;
        }
    }
    return false;
}

test("a jelly pulled down over the jar's rim doesn't end up stuck in the glass", () => {
    for (const side of [-1, 1]) {
        const shelf = shelfFor(1500, 820, "jar");
        const glass = shelf.world.walls.glass;
        const wallX = side < 0 ? glass.leftX : glass.rightX;
        const jelly = shelf.drop(wallX + side * 120, 150);
        run(shelf, 2);
        drag(
            shelf,
            jelly,
            [
                [wallX, glass.top - 10],
                [wallX, shelf.room.floor - 30],
            ],
            0.4,
        );
        run(shelf, 2);
        assert.ok(!threaded(jelly.body, glass));
    }
});

test("a jelly pushed under the jar isn't squashed flat beneath it", () => {
    const shelf = shelfFor(1500, 820, "jar");
    const glass = shelf.world.walls.glass;
    const jelly = shelf.drop(glass.leftX - 100, 600);
    run(shelf, 2);
    drag(shelf, jelly, [[750, shelf.room.floor - 5]], 0.5);
    run(shelf, 2);
    const { body } = jelly;
    assert.ok(body.right < glass.leftX + glass.bend, "it stays beside the jar");
    assert.ok(body.area > body.restArea * 0.8, "and keeps its size");
});

test("a full shelf stays full when the screen changes size, without crowding", () => {
    const shelf = shelfFor(1100, 700);
    while (shelf.drop(550, 100)) run(shelf, 0.15);
    run(shelf, 2);
    const here = () => shelf.jellies.filter((jelly) => !jelly.body.leaving).length;
    const before = here();
    shelf.setRoom(SCENES.night.room(1600, 950));
    run(shelf, 6);
    assert.ok(shelf.full && here() > before, `${before} then ${here()}`);
    shelf.setRoom(SCENES.night.room(700, 500));
    run(shelf, 3);
    const after = here();
    let more = 0;
    while (shelf.drop(350, 100)) more++;
    assert.ok(after < before && more <= 1, `${before} then ${after}, with room for ${more} more`);
    shelf.setRoom(SCENES.night.room(1600, 950));
    run(shelf, 10);
    assert.ok(shelf.full, "and fills up again when it grows back");
});
