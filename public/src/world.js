import { FEELS } from "./feels.js";
import { pressApart } from "./contacts.js";
import { approach } from "./maths.js";

const STEP = 1 / 240; // seconds per physics step: small steps keep fast throws from passing through
const MOST_STEPS = 8; // per frame; a very slow frame plays in slow motion rather than all at once
const GRAVITY = 2300; // px/s² on a mid-sized screen
const AIR = 0.05; // per second, how much speed the air takes
const TOP_SPEED = 2800; // px/s on a mid-sized screen, once let go
const CONTACT_PASSES = 2; // rounds of pushing jellies apart each step, for piles
const GROW = 9; // how quickly a new jelly swells to full size
// A resting jelly turns itself back upright like a spring (per second squared, per radian of
// lean), with just enough slowing that it doesn't rock. Much weaker when others lean on it, so a
// pile doesn't fidget.
const UPRIGHT = 70;
const UPRIGHT_IN_PILE = 8;

// All the jellies, the room they're in and the fingers holding them, stepped forward in time.
export class World {
    #spare = 0; // time left over from the last frame, less than a step

    constructor({ walls, scale }) {
        this.bodies = [];
        this.grips = new Set();
        this.feel = FEELS.wobbly;
        this.setRoom(walls, scale);
    }

    // A new room, and how big things are in it (1 on a mid-sized screen).
    setRoom(walls, scale) {
        this.walls = walls;
        this.scale = scale;
        this.gravity = GRAVITY * scale;
    }

    add(body) {
        this.bodies.push(body);
        return body;
    }

    remove(body) {
        this.bodies.splice(this.bodies.indexOf(body), 1);
        for (const grip of this.grips) if (grip.body === body) this.grips.delete(grip);
    }

    update(seconds) {
        for (const body of this.bodies) {
            body.resting = body.touches > 0 && !body.held;
            body.upright = !body.resting ? 0 : body.leaning > 0 ? UPRIGHT_IN_PILE : UPRIGHT;
            body.touches = 0;
            body.leaning = 0;
            body.lastSpeedX = body.speedX;
            body.lastSpeedY = body.speedY;
            body.grow = approach(body.grow, 1, GROW, seconds);
            if (body.grow > 0.999) body.grow = 1;
        }
        for (const grip of this.grips) grip.startFrame();
        this.#spare += seconds;
        const steps = Math.min(MOST_STEPS, Math.floor(this.#spare / STEP));
        this.#spare = Math.min(this.#spare - steps * STEP, STEP);
        for (let s = 0; s < steps; s++) this.#step(STEP, (s + 1) / steps);
        for (const body of this.bodies) this.#measure(body, steps * STEP);
    }

    #step(h, share) {
        const { bodies, feel, walls } = this;
        const fall = this.gravity * h;
        for (const body of bodies) {
            const { x, y, px, py, vx, vy, count } = body;
            for (let i = 0; i < count; i++) {
                vy[i] += fall;
                px[i] = x[i];
                py[i] = y[i];
                x[i] += vx[i] * h;
                y[i] += vy[i] * h;
            }
        }
        for (const grip of this.grips) grip.pull(share);
        for (const body of bodies) {
            body.keepShape(feel.shape);
            body.keepArea(feel.area);
            body.keepEdges(feel.edges);
            body.findBox();
        }
        for (const body of bodies) {
            if (body.leaving) continue;
            body.touches += walls.confine(body, feel.friction);
        }
        // Pushing one pair apart can push one of them into a third, so a pile takes a few rounds.
        // Only the first counts touches and rubs with friction.
        for (let pass = 0; pass < CONTACT_PASSES; pass++) {
            if (pass > 0) for (const body of bodies) body.findBox();
            this.#pressApart(pass === 0 ? feel.stick : 0, pass === 0);
        }
        // Jellies pushed apart may have pushed one another into a wall: put them back.
        for (const body of bodies) if (!body.leaving) walls.confine(body, 0);
        const fade = Math.exp(-feel.fade * h);
        const air = Math.exp(-AIR * h);
        const top = TOP_SPEED * this.scale;
        for (const body of bodies) {
            const { x, y, px, py, vx, vy, count } = body;
            for (let i = 0; i < count; i++) {
                vx[i] = ((x[i] - px[i]) / h) * air;
                vy[i] = ((y[i] - py[i]) / h) * air;
            }
            calmWobble(body, fade, top, h);
        }
    }

    #pressApart(friction, counting) {
        const { bodies, walls } = this;
        for (let a = 0; a < bodies.length; a++) {
            if (bodies[a].leaving) continue;
            for (let b = a + 1; b < bodies.length; b++) {
                if (bodies[b].leaving) continue;
                const depth = pressApart(bodies[a], bodies[b], friction, walls);
                if (depth === 0 || !counting) continue;
                bodies[a].touches++;
                bodies[b].touches++;
                bodies[a].leaning++;
                bodies[b].leaning++;
            }
        }
    }

    // How fast each jelly moves and spins, and how hard it was knocked this frame.
    #measure(body, seconds) {
        body.findMiddle();
        body.findBox();
        findMotion(body);
        // A finger moving it, or just letting go, isn't a knock.
        const handled = body.held > 0 || body.wasHeld;
        body.wasHeld = body.held > 0;
        body.bumpX = body.speedX - body.lastSpeedX;
        body.bumpY = body.speedY - (body.lastSpeedY + this.gravity * seconds);
        body.bump = seconds <= 0 || handled ? 0 : Math.hypot(body.bumpX, body.bumpY) / this.scale;
    }
}

// How the jelly moves as a whole: its middle's speed and how fast it turns.
function findMotion(body) {
    const { x, y, vx, vy, count, cx, cy } = body;
    let speedX = 0;
    let speedY = 0;
    for (let i = 0; i < count; i++) {
        speedX += vx[i];
        speedY += vy[i];
    }
    speedX /= count;
    speedY /= count;
    let turn = 0;
    let spread = 0;
    for (let i = 0; i < count; i++) {
        const rx = x[i] - cx;
        const ry = y[i] - cy;
        turn += rx * (vy[i] - speedY) - ry * (vx[i] - speedX);
        spread += rx * rx + ry * ry;
    }
    body.speedX = speedX;
    body.speedY = speedY;
    body.spin = spread > 0 ? turn / spread : 0;
}

// Lets the wobble die down without slowing the jelly's flight or spin, caps its speed, and
// turns a resting jelly back towards upright.
function calmWobble(body, fade, top, h) {
    body.findMiddle();
    findMotion(body);
    const { speedX, speedY, spin } = body;
    const fast = Math.hypot(speedX, speedY);
    const slow = fast > top && !body.held ? top / fast : 1; // a finger may move it as fast as it likes
    const spring = body.upright;
    const turn = spin + (-spring * body.angle - 2 * Math.sqrt(spring) * spin) * h;
    const { x, y, vx, vy, count, cx, cy } = body;
    for (let i = 0; i < count; i++) {
        const rx = x[i] - cx;
        const ry = y[i] - cy;
        // The wobble is whatever the point does beyond moving and turning with the whole jelly.
        const wobbleX = vx[i] - (speedX - spin * ry);
        const wobbleY = vy[i] - (speedY + spin * rx);
        vx[i] = speedX * slow - turn * ry + wobbleX * fade;
        vy[i] = speedY * slow + turn * rx + wobbleY * fade;
    }
}
