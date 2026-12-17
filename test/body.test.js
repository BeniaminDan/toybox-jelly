import { test } from "node:test";
import assert from "node:assert/strict";
import { Body } from "../public/src/body.js";
import { FEELS } from "../public/src/feels.js";

test("a squashed jelly gets its amount back and bulges out", () => {
    const body = new Body({ shape: "round", radius: 40, x: 0, y: 0 });
    for (let i = 0; i < body.count; i++) body.y[i] *= 0.5;
    assert.ok(body.area < body.restArea * 0.6);
    for (let k = 0; k < 20; k++) body.keepArea(1);
    assert.ok(Math.abs(body.area / body.restArea - 1) < 0.01);
});

test("keeping its shape finds how far it has turned", () => {
    const body = new Body({ shape: "bean", radius: 40, x: 100, y: 100 });
    const turn = 0.7;
    for (let i = 0; i < body.count; i++) {
        const dx = body.x[i] - 100;
        const dy = body.y[i] - 100;
        body.x[i] = 100 + dx * Math.cos(turn) - dy * Math.sin(turn);
        body.y[i] = 100 + dx * Math.sin(turn) + dy * Math.cos(turn);
    }
    body.keepShape(0);
    assert.ok(Math.abs(body.angle - turn) < 1e-9);
});

test("a jelly knows which places are inside it", () => {
    const body = new Body({ shape: "round", radius: 40, x: 50, y: 50 });
    assert.ok(body.contains(50, 50));
    assert.ok(body.contains(80, 50));
    assert.ok(!body.contains(95, 50));
    assert.ok(!body.contains(85, 85));
});

test("a new jelly starts small, already in its own shape", () => {
    const body = new Body({ shape: "round", radius: 40, x: 0, y: 0, grow: 0.25 });
    assert.ok(Math.abs(body.area / (body.restArea * 0.0625) - 1) < 1e-9);
});

test("a ring folded over itself pulls back smooth", () => {
    const body = new Body({ shape: "round", radius: 50, x: 0, y: 0 });
    assert.ok(!body.folded());
    // Fold one point back past its neighbour.
    body.x[3] = body.x[1];
    body.y[3] = body.y[1];
    assert.ok(body.folded());
    for (let step = 0; step < 60 && body.folded(); step++) body.keepShape(FEELS.wobbly.shape);
    assert.ok(!body.folded());
});
