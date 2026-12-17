import { clamp } from "./maths.js";

const REACH = 0.9; // radii: how far round the finger the jelly is held
const HOLD = 0.35; // how hard the held part follows the finger each step
const FASTEST = 0.6; // radii a step the held part can follow the finger; a faster flick catches up after
// Radii the held part is pulled at most ahead of where it is, so a finger pushed into a wall or
// a pile presses the jelly against it rather than crushing it flat.
const LEASH = 1;

// A finger holding a jelly. The part under the finger follows it closely and the rest is
// dragged along by the jelly's own shape, so a jelly held at the edge stretches from that spot.
export class Grip {
    constructor(body, x, y, jelly = null) {
        this.body = body;
        this.jelly = jelly; // the creature whose body it holds
        this.x = x;
        this.y = y;
        this.points = [];
        this.weights = [];
        this.offsetX = [];
        this.offsetY = [];
        for (let i = 0; i < body.count; i++) {
            const distance = Math.hypot(body.x[i] - x, body.y[i] - y) / (body.radius * REACH);
            const weight = Math.exp(-distance * distance);
            if (weight < 0.06) continue;
            this.points.push(i);
            this.weights.push(clamp(weight, 0, 1));
            this.offsetX.push(body.x[i] - x);
            this.offsetY.push(body.y[i] - y);
        }
        // Where the finger is in this physics step, sliding from the last place to the new one.
        this.fromX = this.stepX = x;
        this.fromY = this.stepY = y;
    }

    moveTo(x, y) {
        this.x = x;
        this.y = y;
    }

    // Called once a frame before the steps, so the finger glides between frames.
    startFrame() {
        this.fromX = this.stepX;
        this.fromY = this.stepY;
    }

    // Any faster, the held part could plough so deep into another jelly in one step that it gets
    // pushed out the far side, and the two end up stuck through each other.
    pull(share) {
        const { body } = this;
        const toX = this.fromX + (this.x - this.fromX) * share - this.stepX;
        const toY = this.fromY + (this.y - this.fromY) * share - this.stepY;
        const most = body.radius * FASTEST;
        const slow = Math.min(1, most / (Math.hypot(toX, toY) || 1));
        this.stepX += toX * slow;
        this.stepY += toY * slow;
        // Where the held part has got to: the finger's place as the jelly sees it.
        let atX = 0;
        let atY = 0;
        let total = 0;
        for (let n = 0; n < this.points.length; n++) {
            const i = this.points[n];
            const weight = this.weights[n];
            atX += (body.x[i] - this.offsetX[n]) * weight;
            atY += (body.y[i] - this.offsetY[n]) * weight;
            total += weight;
        }
        atX /= total;
        atY /= total;
        const aheadX = this.stepX - atX;
        const aheadY = this.stepY - atY;
        const leash = body.radius * LEASH;
        const short = Math.min(1, leash / (Math.hypot(aheadX, aheadY) || 1));
        const goalX = atX + aheadX * short;
        const goalY = atY + aheadY * short;
        for (let n = 0; n < this.points.length; n++) {
            const i = this.points[n];
            const pull = this.weights[n] * HOLD;
            body.x[i] += (goalX + this.offsetX[n] - body.x[i]) * pull;
            body.y[i] += (goalY + this.offsetY[n] - body.y[i]) * pull;
        }
    }
}
