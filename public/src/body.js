import { SHAPES, outline, area } from "./shapes.js";
import { clamp } from "./maths.js";

// A ring crushed hard enough can fold back over itself, and a soft feel is too weak to undo it, so
// a folded jelly pulls back to its shape this much harder until it's smooth again.
const UNFOLD = 0.25;

// One jelly as a ring of points round its edge. Three rules pull the ring back into shape every
// step: keep the shape it was made with (turned to however it lies now), keep the same amount of
// jelly inside, and keep the edge from stretching. How hard each rule pulls is the jelly's feel.
export class Body {
    constructor({ shape, radius, x, y, grow = 1 }) {
        const count = clamp(Math.round(radius * 0.36), 14, 24);
        const points = outline(shape, radius, count);
        this.shape = shape;
        this.radius = radius;
        this.count = count;
        this.face = SHAPES[shape].face;
        this.x = new Float64Array(count);
        this.y = new Float64Array(count);
        this.px = new Float64Array(count); // where each point was a step ago
        this.py = new Float64Array(count);
        this.vx = new Float64Array(count);
        this.vy = new Float64Array(count);
        this.restX = new Float64Array(count); // the shape it was made with, round (0, 0)
        this.restY = new Float64Array(count);
        this.restEdge = new Float64Array(count);
        for (let i = 0; i < count; i++) {
            const [qx, qy] = points[i];
            this.restX[i] = qx;
            this.restY[i] = qy;
            this.x[i] = this.px[i] = x + qx * grow;
            this.y[i] = this.py[i] = y + qy * grow;
            const [nx, ny] = points[(i + 1) % count];
            this.restEdge[i] = Math.hypot(nx - qx, ny - qy);
        }
        this.restArea = area(points);
        this.winding = Math.sign(turning(this.restX, this.restY, count)); // which way round the ring goes
        this.grow = grow; // how big its shape is now, from 0 (just popped in) to 1
        this.breath = 0; // a little extra size, in and out, while it breathes
        this.cx = x;
        this.cy = y;
        this.angle = 0;
        this.speedX = 0; // how fast its middle moves, px/s
        this.speedY = 0;
        this.spin = 0; // radians/s
        this.bump = 0; // how hard it was knocked this frame (change in speed, px/s on a mid-sized screen)
        this.bumpX = 0; // which way the knock pushed it
        this.bumpY = 0;
        this.left = this.right = x;
        this.top = this.bottom = y;
        this.leaving = false;
        this.held = 0; // fingers holding it
        this.wasHeld = false;
        this.touches = 0; // walls and jellies it touched this frame
        this.resting = false;
        this.leaning = 0; // jellies pressing on it this frame
        this.upright = 0;
        this.findMiddle();
        this.findBox();
    }

    findMiddle() {
        let x = 0;
        let y = 0;
        for (let i = 0; i < this.count; i++) {
            x += this.x[i];
            y += this.y[i];
        }
        this.cx = x / this.count;
        this.cy = y / this.count;
    }

    findBox() {
        let left = Infinity;
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        for (let i = 0; i < this.count; i++) {
            const x = this.x[i];
            const y = this.y[i];
            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            if (y > bottom) bottom = y;
        }
        this.left = left;
        this.right = right;
        this.top = top;
        this.bottom = bottom;
    }

    // How big its shape should be now, against its made size.
    get scale() {
        return this.grow * (1 + this.breath);
    }

    get area() {
        let sum = 0;
        const { x, y, count } = this;
        for (let i = 0, j = count - 1; i < count; j = i++) sum += x[j] * y[i] - x[i] * y[j];
        return sum / 2;
    }

    // Pulls every point part of the way towards the made shape, laid over the body where it is
    // now and turned the way it's turned. Also works out that turn for the face. `upright` turns
    // the shape back towards standing a little each step, the way a jelly creature rights itself.
    keepShape(stiffness, upright = 0) {
        if (this.folded()) stiffness = Math.max(stiffness, UNFOLD);
        this.findMiddle();
        const { x, y, restX, restY, count, cx, cy } = this;
        const grow = this.scale;
        let dot = 0;
        let cross = 0;
        for (let i = 0; i < count; i++) {
            const dx = x[i] - cx;
            const dy = y[i] - cy;
            dot += restX[i] * dx + restY[i] * dy;
            cross += restX[i] * dy - restY[i] * dx;
        }
        this.angle = Math.atan2(cross, dot);
        const turn = this.angle * (1 - upright);
        const cos = Math.cos(turn) * grow;
        const sin = Math.sin(turn) * grow;
        for (let i = 0; i < count; i++) {
            const goalX = cx + restX[i] * cos - restY[i] * sin;
            const goalY = cy + restX[i] * sin + restY[i] * cos;
            x[i] += (goalX - x[i]) * stiffness;
            y[i] += (goalY - y[i]) * stiffness;
        }
    }

    // Pushes the edge out or in along its normals until the jelly holds as much as it should,
    // so a squashed jelly bulges out at the sides.
    keepArea(stiffness) {
        const { x, y, count } = this;
        const target = this.restArea * this.scale ** 2;
        const error = this.area - target;
        let sum = 0;
        for (let i = 0; i < count; i++) {
            const next = (i + 1) % count;
            const prev = (i + count - 1) % count;
            const gx = (y[next] - y[prev]) / 2;
            const gy = (x[prev] - x[next]) / 2;
            sum += gx * gx + gy * gy;
        }
        if (sum < 1e-9) return;
        const scale = (-error / sum) * stiffness;
        // Each point moves along the area's slope there; worked out from the old places first.
        let firstX = x[0];
        let firstY = y[0];
        let prevX = x[count - 1];
        let prevY = y[count - 1];
        for (let i = 0; i < count; i++) {
            const next = i + 1 < count ? i + 1 : 0;
            const nextX = next === 0 ? firstX : x[next];
            const nextY = next === 0 ? firstY : y[next];
            const ownX = x[i];
            const ownY = y[i];
            x[i] += ((nextY - prevY) / 2) * scale;
            y[i] += ((prevX - nextX) / 2) * scale;
            prevX = ownX;
            prevY = ownY;
        }
    }

    keepEdges(stiffness) {
        const { x, y, restEdge, count } = this;
        const grow = this.scale;
        for (let i = 0; i < count; i++) {
            const j = i + 1 < count ? i + 1 : 0;
            const dx = x[j] - x[i];
            const dy = y[j] - y[i];
            const length = Math.hypot(dx, dy) || 1e-6;
            const push = ((length - restEdge[i] * grow) / length) * 0.5 * stiffness;
            x[i] += dx * push;
            y[i] += dy * push;
            x[j] -= dx * push;
            y[j] -= dy * push;
        }
    }

    // Whether the ring has doubled back on itself somewhere: one side turning more than a right
    // angle the wrong way into the next. A dent from a neighbour pressing in turns far less.
    folded() {
        const { x, y, count, winding } = this;
        for (let i = 0; i < count; i++) {
            const prev = i > 0 ? i - 1 : count - 1;
            const next = i + 1 < count ? i + 1 : 0;
            const ax = x[i] - x[prev];
            const ay = y[i] - y[prev];
            const bx = x[next] - x[i];
            const by = y[next] - y[i];
            if (ax * bx + ay * by < 0 && (ax * by - ay * bx) * winding < 0) return true;
        }
        return false;
    }

    // Whether a place is inside the jelly's edge.
    contains(px, py) {
        if (px < this.left || px > this.right || py < this.top || py > this.bottom) return false;
        const { x, y, count } = this;
        let inside = false;
        for (let i = 0, j = count - 1; i < count; j = i++) {
            if (y[i] > py !== y[j] > py && px < ((x[j] - x[i]) * (py - y[i])) / (y[j] - y[i]) + x[i]) inside = !inside;
        }
        return inside;
    }

    // Gives the whole jelly a push, as if thrown, keeping its wobble.
    nudge(speedX, speedY, spin = 0) {
        for (let i = 0; i < this.count; i++) {
            this.vx[i] += speedX - spin * (this.y[i] - this.cy);
            this.vy[i] += speedY + spin * (this.x[i] - this.cx);
        }
    }

    // How it's stretched or squashed now, along its own sideways and upright, against its made shape.
    stretch() {
        const cos = Math.cos(-this.angle);
        const sin = Math.sin(-this.angle);
        let wide = 0;
        let tall = 0;
        let restWide = 0;
        let restTall = 0;
        for (let i = 0; i < this.count; i++) {
            const dx = this.x[i] - this.cx;
            const dy = this.y[i] - this.cy;
            const lx = dx * cos - dy * sin;
            const ly = dx * sin + dy * cos;
            wide += lx * lx;
            tall += ly * ly;
            restWide += this.restX[i] ** 2;
            restTall += this.restY[i] ** 2;
        }
        const grow = Math.max(this.scale, 0.05);
        return [Math.sqrt(wide / restWide) / grow, Math.sqrt(tall / restTall) / grow];
    }
}

// The ring's turns added up: positive one way round, negative the other.
function turning(x, y, count) {
    let sum = 0;
    for (let i = 0; i < count; i++) {
        const prev = i > 0 ? i - 1 : count - 1;
        const next = i + 1 < count ? i + 1 : 0;
        sum += (x[i] - x[prev]) * (y[next] - y[i]) - (y[i] - y[prev]) * (x[next] - x[i]);
    }
    return sum;
}
