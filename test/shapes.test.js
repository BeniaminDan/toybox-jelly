import { test } from "node:test";
import assert from "node:assert/strict";
import { SHAPE_NAMES, outline, area } from "../public/src/shapes.js";

test("every shape covers the area of a circle of its radius, centred, going clockwise", () => {
    for (const shape of SHAPE_NAMES) {
        const points = outline(shape, 40, 18);
        assert.equal(points.length, 18);
        assert.ok(Math.abs(area(points) - Math.PI * 1600) < 1, shape);
        const middleX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
        const middleY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
        assert.ok(Math.abs(middleX) < 1e-9 && Math.abs(middleY) < 1e-9, shape);
    }
});

test("points are spread evenly along the edge", () => {
    for (const shape of SHAPE_NAMES) {
        const points = outline(shape, 40, 20);
        const gaps = points.map(([x, y], i) => {
            const [nx, ny] = points[(i + 1) % points.length];
            return Math.hypot(nx - x, ny - y);
        });
        assert.ok(Math.max(...gaps) / Math.min(...gaps) < 1.15, shape);
    }
});
