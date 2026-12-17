import { test } from "node:test";
import assert from "node:assert/strict";
import { World } from "../public/src/world.js";
import { Walls } from "../public/src/walls.js";
import { Body } from "../public/src/body.js";
import { FEELS, FEEL_NAMES } from "../public/src/feels.js";
import { SHAPE_NAMES } from "../public/src/shapes.js";
import { seeded } from "../public/src/maths.js";
import { Grip } from "../public/src/grip.js";

const FRAME = 1 / 60;

function room() {
    return new World({ walls: new Walls({ left: 0, right: 900, floor: 600 }), scale: 1 });
}

function run(world, seconds) {
    for (let t = 0; t < seconds; t += FRAME) world.update(FRAME);
}

function pointsInsideOthers(world) {
    let count = 0;
    for (const a of world.bodies) {
        for (const b of world.bodies) {
            if (a === b) continue;
            for (let i = 0; i < a.count; i++) if (b.contains(a.x[i], a.y[i])) count++;
        }
    }
    return count;
}

for (const feel of FEEL_NAMES) {
    test(`a pile of jellies settles and they stay apart (${feel})`, () => {
        const world = room();
        world.feel = FEELS[feel];
        const random = seeded(4);
        for (let k = 0; k < 18; k++) {
            const shape = SHAPE_NAMES[k % SHAPE_NAMES.length];
            world.add(new Body({ shape, radius: 35 + random() * 20, x: 150 + random() * 600, y: -k * 90 }));
            run(world, 0.2);
        }
        run(world, 8);
        let points = 0;
        let speed = 0;
        for (const body of world.bodies) {
            for (let i = 0; i < body.count; i++) speed += Math.hypot(body.vx[i], body.vy[i]);
            points += body.count;
            assert.ok(Math.abs(body.area / body.restArea - 1) < 0.06, "keeps its amount");
            assert.ok(body.bottom <= 600.5 && body.left >= -0.5 && body.right <= 900.5, "stays in the room");
        }
        assert.ok(speed / points < 15, `settles (average ${speed / points} px/s)`);
        assert.ok(pointsInsideOthers(world) < world.bodies.length * 2, "jellies don't sink into each other");
    });
}

test("a jelly thrown as hard as it goes doesn't pass through the wall or floor", () => {
    const world = room();
    const body = world.add(new Body({ shape: "round", radius: 25, x: 450, y: 300 }));
    body.nudge(20000, 20000);
    for (let t = 0; t < 1; t += FRAME) {
        world.update(FRAME);
        assert.ok(body.right <= 900.5 && body.bottom <= 600.5);
    }
});

test("a jelly knocked over on its own stands itself back up", () => {
    const world = room();
    const body = world.add(new Body({ shape: "bean", radius: 40, x: 450, y: 540 }));
    body.nudge(0, 0, 9);
    run(world, 5);
    assert.ok(Math.abs(body.angle) < 0.05, `angle ${body.angle}`);
});

test("a long pause between frames doesn't fling anything", () => {
    const world = room();
    const body = world.add(new Body({ shape: "round", radius: 40, x: 450, y: 560 }));
    run(world, 2);
    world.update(5);
    assert.ok(Math.hypot(body.speedX, body.speedY) < 400);
});

// How far the deepest point of any jelly sits inside another, in the other's radii.
function deepest(world) {
    let worst = 0;
    for (const a of world.bodies) {
        for (const b of world.bodies) {
            if (a === b) continue;
            for (let i = 0; i < a.count; i++) {
                if (!b.contains(a.x[i], a.y[i])) continue;
                let nearest = Infinity;
                for (let j = 0; j < b.count; j++) {
                    const k = (j + 1) % b.count;
                    const ex = b.x[k] - b.x[j];
                    const ey = b.y[k] - b.y[j];
                    const t = Math.max(
                        0,
                        Math.min(1, ((a.x[i] - b.x[j]) * ex + (a.y[i] - b.y[j]) * ey) / (ex * ex + ey * ey || 1e-9)),
                    );
                    nearest = Math.min(nearest, Math.hypot(a.x[i] - b.x[j] - ex * t, a.y[i] - b.y[j] - ey * t));
                }
                worst = Math.max(worst, nearest / b.radius);
            }
        }
    }
    return worst;
}

test("a jelly pushed deep inside another comes back out", () => {
    const cases = [
        ["round", "drop", -0.3, -0.2],
        ["round", "bean", -0.3, -0.2],
        ["bean", "round", 0, 0],
        ["pudding", "pudding", -0.3, 0],
    ];
    for (const [big, small, dx, dy] of cases) {
        const world = room();
        world.feel = FEELS.firm;
        world.add(new Body({ shape: big, radius: 55, x: 450, y: 545 }));
        world.add(new Body({ shape: small, radius: 30, x: 450 + dx * 55, y: 545 + dy * 55 }));
        run(world, 3);
        assert.ok(deepest(world) < 0.1, `${small} inside ${big}: ${deepest(world).toFixed(2)}`);
    }
});

test("a jelly dragged fast through a pile leaves none stuck in another", () => {
    const world = room();
    const random = seeded(9);
    for (let k = 0; k < 14; k++) {
        const shape = SHAPE_NAMES[k % SHAPE_NAMES.length];
        world.add(new Body({ shape, radius: 32 + random() * 16, x: 300 + random() * 300, y: 300 - k * 60 }));
        run(world, 0.15);
    }
    run(world, 3);
    const body = world.bodies.reduce((top, other) => (other.cy < top.cy ? other : top));
    const grip = new Grip(body, body.cx, body.cy);
    world.grips.add(grip);
    body.held++;
    // Back and forth through the pile at the floor, far faster than a hand moves.
    for (let t = 0; t < 1; t += FRAME) {
        grip.moveTo(450 + Math.sin(t * 30) * 250, 570);
        world.update(FRAME);
    }
    world.grips.delete(grip);
    body.held--;
    run(world, 3);
    assert.ok(deepest(world) < 0.1, `deepest ${deepest(world).toFixed(2)}`);
});

test("a jelly squashed into a corner by a held one doesn't sink into it", () => {
    const world = room();
    world.feel = FEELS.firm;
    world.add(new Body({ shape: "round", radius: 34, x: 40, y: 566 }));
    const held = world.add(new Body({ shape: "round", radius: 55, x: 400, y: 545 }));
    run(world, 1);
    const grip = new Grip(held, held.cx, held.cy);
    world.grips.add(grip);
    held.held++;
    let worst = 0;
    for (let t = 0; t < 2; t += FRAME) {
        const k = Math.min(1, t / 0.5);
        grip.moveTo(400 - 480 * k, 545 + 120 * k); // past the wall and under the floor
        world.update(FRAME);
        if (t > 1) worst = Math.max(worst, deepest(world));
    }
    assert.ok(worst < 0.25, `while held, ${worst.toFixed(2)} deep`);
    world.grips.delete(grip);
    held.held--;
    run(world, 3);
    assert.ok(deepest(world) < 0.1, `after letting go, ${deepest(world).toFixed(2)} deep`);
});

test("two jellies sunk right into each other in a corner come apart", () => {
    const world = new World({ walls: new Walls({ left: 0, right: 900, floor: 600 }), scale: 1 });
    world.feel = FEELS.firm;
    world.add(new Body({ shape: "pudding", radius: 55, x: 55, y: 545 }));
    world.add(new Body({ shape: "round", radius: 40, x: 50, y: 550 }));
    run(world, 4);
    assert.ok(deepest(world) < 0.1, `${deepest(world).toFixed(2)} deep`);
});
