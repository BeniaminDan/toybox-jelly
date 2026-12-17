import { TAU, clamp } from "./maths.js";

// The body shapes a jelly can have, each as a radius for every direction round its middle (0 is
// to the right, a quarter turn is straight down) and where its face sits, in radii from the middle.
export const SHAPES = {
    round: { radius: () => 1, face: [0, -0.08] },
    // A drop with a soft point on top that wobbles about.
    drop: { radius: (a) => 1 + 0.5 * Math.max(0, -Math.sin(a)) ** 7, face: [0, 0.14] },
    bean: { radius: (a) => ellipse(a, 0.78, 1.22), face: [0, -0.3] },
    // A wobbly pudding: wide, flat on the bottom and a little narrower at the top.
    pudding: { radius: (a) => pudding(a), face: [0, 0.08] },
};

export const SHAPE_NAMES = Object.keys(SHAPES);

function ellipse(angle, width, height) {
    const c = Math.cos(angle) / width;
    const s = Math.sin(angle) / height;
    return 1 / Math.hypot(c, s);
}

function pudding(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const width = 1.32 - 0.16 * Math.max(0, -s); // narrower at the top
    const height = 0.82;
    // A rounded box: closer to a square the higher the power.
    const power = 3.2;
    return 1 / ((Math.abs(c) / width) ** power + (Math.abs(s) / height) ** power) ** (1 / power);
}

// The outline of a shape as `count` points spread evenly along its edge, going clockwise on screen,
// scaled so it covers the same area as a circle of the given radius, centred on (0, 0).
export function outline(shape, radius, count) {
    const fine = 360;
    const path = [];
    for (let i = 0; i < fine; i++) {
        const angle = (i / fine) * TAU;
        const r = SHAPES[shape].radius(angle);
        path.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    }
    const spaced = spreadEvenly(path, count);
    const scale = radius / Math.sqrt(Math.abs(area(spaced)) / Math.PI);
    const [cx, cy] = middle(spaced);
    return spaced.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]);
}

// Picks `count` points along a closed path at equal distances apart.
function spreadEvenly(path, count) {
    const lengths = [0];
    for (let i = 0; i < path.length; i++) {
        const [ax, ay] = path[i];
        const [bx, by] = path[(i + 1) % path.length];
        lengths.push(lengths[i] + Math.hypot(bx - ax, by - ay));
    }
    const total = lengths[path.length];
    const points = [];
    let segment = 0;
    for (let k = 0; k < count; k++) {
        const along = (k / count) * total;
        while (lengths[segment + 1] < along) segment++;
        const t = clamp((along - lengths[segment]) / (lengths[segment + 1] - lengths[segment]), 0, 1);
        const [ax, ay] = path[segment];
        const [bx, by] = path[(segment + 1) % path.length];
        points.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
    return points;
}

// Area of a closed outline; positive when it goes clockwise on screen (y pointing down).
export function area(points) {
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        sum += ax * by - bx * ay;
    }
    return sum / 2;
}

function middle(points) {
    let x = 0;
    let y = 0;
    for (const [px, py] of points) {
        x += px;
        y += py;
    }
    return [x / points.length, y / points.length];
}
