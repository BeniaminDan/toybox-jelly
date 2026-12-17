// Jellies pressing on each other. Any point of one jelly that has ended up inside another is
// pushed back out through the nearest edge, and that edge is pushed the other way, so both give a
// little. A point held against a wall can't give, so the other jelly gives all of it. Friction
// then takes back part of how they slid past each other, so piles can stand.

const PINNED = 0.5; // px from a wall that counts as pressed on it
const RESCUE = 0.03; // radii a step that two jellies sunk middle-deep into each other are slid apart

// Separates two jellies; returns how deep the deepest point was, 0 if they weren't touching.
export function pressApart(a, b, friction, walls) {
    if (a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top) return 0;
    const one = pushOut(a, b, friction, walls);
    const two = pushOut(b, a, friction, walls);
    if (one + two > 0 && (b.contains(a.cx, a.cy) || a.contains(b.cx, b.cy))) slideApart(a, b);
    return Math.max(one, two);
}

// The last resort, whatever got them there: one jelly's middle is inside the other, too deep for
// pushing points out to undo. Both slide apart whole, a little each step, until they're free.
function slideApart(a, b) {
    let dx = a.cx - b.cx;
    let dy = a.cy - b.cy;
    const length = Math.hypot(dx, dy);
    if (length < 1e-6) {
        dx = 0;
        dy = -1;
    } else {
        dx /= length;
        dy /= length;
    }
    const step = Math.min(a.radius, b.radius) * RESCUE;
    shift(a, dx * step, dy * step);
    shift(b, -dx * step, -dy * step);
}

function shift(body, dx, dy) {
    for (let i = 0; i < body.count; i++) {
        body.x[i] += dx;
        body.y[i] += dy;
    }
}

// Pushes the parts of `a` that are inside `b` out through b's nearest edge on a's side. Taking
// the nearest edge of all would send a deep point out through b's far side, and the two would
// end up threaded through each other and stuck. The middle of each side is checked as well as
// its ends: a side can cut right across the other jelly with both ends resting on its edge.
function pushOut(a, b, friction, walls) {
    const towardX = a.cx - b.cx;
    const towardY = a.cy - b.cy;
    const { x, y, count } = a;
    let deepest = 0;
    for (let i = 0; i < count; i++) {
        const k = i + 1 < count ? i + 1 : 0;
        if (b.contains(x[i], y[i])) {
            deepest = Math.max(deepest, resolve(a, i, k, 0, b, friction, towardX, towardY, walls));
        }
        if (b.contains((x[i] + x[k]) / 2, (y[i] + y[k]) / 2)) {
            deepest = Math.max(deepest, resolve(a, i, k, 0.5, b, friction, towardX, towardY, walls));
        }
    }
    return deepest;
}

// Moves the spot `s` of the way along a's side i-k out onto b's nearest edge j-k on a's side.
function resolve(a, i, n, s, b, friction, towardX, towardY, walls) {
    const { x: bx, y: by, count, cx: middleX, cy: middleY } = b;
    const x = a.x[i] + (a.x[n] - a.x[i]) * s;
    const y = a.y[i] + (a.y[n] - a.y[i]) * s;
    let best = Infinity;
    let edge = 0;
    let along = 0;
    let qx = 0;
    let qy = 0;
    for (let j = 0; j < count; j++) {
        const k = j + 1 < count ? j + 1 : 0;
        const ex = bx[k] - bx[j];
        const ey = by[k] - by[j];
        // Edges facing away from a don't count (twice the midpoint, to skip dividing).
        if ((bx[j] + bx[k] - 2 * middleX) * towardX + (by[j] + by[k] - 2 * middleY) * towardY < 0) continue;
        const lengthSq = ex * ex + ey * ey || 1e-9;
        let t = ((x - bx[j]) * ex + (y - by[j]) * ey) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = bx[j] + ex * t;
        const cy = by[j] + ey * t;
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d < best) {
            best = d;
            edge = j;
            along = t;
            qx = cx;
            qy = cy;
        }
    }
    if (best === Infinity) return 0;
    const j = edge;
    const k = j + 1 < count ? j + 1 : 0;
    const t = along;
    // Each of the four ends moves by its share of the push, so momentum is kept; anything
    // pressed on a wall stays put.
    let mine = free(walls, a.x[i], a.y[i]) * (1 - s);
    let next = free(walls, a.x[n], a.y[n]) * s;
    let first = free(walls, bx[j], by[j]) * (1 - t);
    let second = free(walls, bx[k], by[k]) * t;
    let give = mine * mine + next * next + first * first + second * second;
    if (give < 0.2) {
        // Everything here is pressed on a wall: share it out as usual and let the walls sort it.
        mine = 1 - s;
        next = s;
        first = 1 - t;
        second = t;
        give = mine * mine + next * next + first * first + second * second;
    }
    const depth = Math.sqrt(best);
    const dx = (qx - x) / give;
    const dy = (qy - y) / give;
    move(a, i, dx * mine, dy * mine);
    move(a, n, dx * next, dy * next);
    move(b, j, -dx * first, -dy * first);
    move(b, k, -dx * second, -dy * second);
    // Friction along the edge.
    if (depth > 1e-6 && friction > 0) {
        const nx = (qx - x) / depth;
        const ny = (qy - y) / depth;
        const moveX = slid(a.x, a.px, i, n, s) - slid(bx, b.px, j, k, t);
        const moveY = slid(a.y, a.py, i, n, s) - slid(by, b.py, j, k, t);
        const normal = moveX * nx + moveY * ny;
        const slideX = ((moveX - normal * nx) * friction) / give;
        const slideY = ((moveY - normal * ny) * friction) / give;
        move(a, i, -slideX * mine, -slideY * mine);
        move(a, n, -slideX * next, -slideY * next);
        move(b, j, slideX * first, slideY * first);
        move(b, k, slideX * second, slideY * second);
    }
    return depth;
}

// How far the spot `t` of the way along side j-k has moved this step, along one axis.
function slid(now, before, j, k, t) {
    return (now[j] - before[j]) * (1 - t) + (now[k] - before[k]) * t;
}

// 1 for a point that can move, 0 for one pressed on a wall.
function free(walls, x, y) {
    return walls.holds(x, y, PINNED) ? 1 : 0;
}

function move(body, i, dx, dy) {
    body.x[i] += dx;
    body.y[i] += dy;
}
