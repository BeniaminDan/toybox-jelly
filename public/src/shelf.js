import { World } from "./world.js";
import { FEELS, gentle } from "./feels.js";
import { Walls } from "./walls.js";
import { Jelly, SIZES } from "./jelly.js";
import { isFull, tooMany } from "./fullness.js";
import { Grip } from "./grip.js";
import { clamp, pick } from "./maths.js";
import { shades } from "./colour.js";

const MID_SIZE = 44; // px: a jelly's radius on a mid-sized screen, where speeds are tuned
const SHAPE_MIX = ["round", "round", "drop", "bean", "bean", "pudding", "pudding"]; // picked at random
const REFIT = 0.6; // seconds after the screen stops changing size before the jellies make room
// Speeds in px/s on a mid-sized screen.
const POKE = 320; // how hard a poke pushes in the jelly's side
const HOP = 140; // how fast a poked jelly hops up
const SNAP = 4.2; // radii apart two fingers can pull one jelly before it slips out of one
const THROW = 700; // letting go this fast counts as a throw
const STILL = 30; // slower than this counts as sitting in a pile
const FINGER = 1.25; // radii from a jelly's middle that a tap still picks it
const LAYER = 1.8; // radii: how tall one jelly sits in a pile

// The jellies in their room: dropping new ones in, holding, poking, jumping and clearing them.
export class Shelf {
    #nextId = 0;
    #waits = []; // [seconds left, what to do] for things that happen a moment later
    #resizes = 0;
    #fullBefore = null; // whether the room was full before the screen started changing size
    #trimmed = false; // some just hopped off to make room: it still counts as full

    constructor({ room, colours, random }) {
        this.random = random;
        this.jellies = [];
        this.colours = colours;
        this.world = new World({ walls: new Walls(room), scale: room.size / MID_SIZE });
        this.room = room;
        // Running totals for the things to try.
        this.stats = {
            drops: 0,
            pokes: 0,
            throws: 0,
            stretch: 1,
            dizzy: 0,
            jumps: 0,
            tallest: 0,
            feels: new Set(),
            slips: 0,
            sleeps: 0,
            full: false,
        };
    }

    // `calm` is for people who'd rather less motion.
    setFeel(name, calm = false) {
        const feel = FEELS[name] ? name : "wobbly";
        this.world.feel = calm ? gentle(FEELS[feel]) : FEELS[feel];
        this.stats.feels.add(feel);
    }

    get scale() {
        return this.world.scale;
    }

    // A new room for the screen or the look. Jellies stay; any left outside, or where a jar's glass
    // now stands, drop back in from above. Once the screen stops changing, a full room stays full:
    // more jellies drop in if it got bigger, and the top few hop off if it got too small for them.
    setRoom(room) {
        this.#fullBefore ??= this.full || this.#trimmed;
        this.room = room;
        this.world.setRoom(new Walls(room), room.size / MID_SIZE);
        const walls = this.world.walls;
        let above = 0;
        for (const jelly of this.jellies) {
            const { body } = jelly;
            const clear =
                walls.holds(body.cx, body.cy, jelly.radius * 0.5) && !walls.glass?.near(body.cx, body.cy, jelly.radius);
            if (body.leaving || clear) continue;
            const r = jelly.radius;
            const x = clamp(body.cx, room.left + r * 1.1, room.right - r * 1.1);
            const y = room.top - r * 1.5 - above;
            above += r * 2.4;
            move(body, x - body.cx, y - body.cy);
            jelly.age = 0; // a fall it didn't ask for doesn't make it dizzy
        }
        const resize = ++this.#resizes;
        this.later(REFIT, () => resize === this.#resizes && this.#refit());
    }

    #refit() {
        const wasFull = this.#fullBefore;
        this.#fullBefore = null;
        const going = tooMany(this.present, this.room);
        for (const jelly of going) this.later(this.random() * 0.4, () => this.#hopAway(jelly));
        this.#trimmed = going.length > 0;
        if (!going.length && wasFull) this.#topUp();
    }

    // Drops jellies in from the top, one at a time, until the room is full again.
    #topUp() {
        const { left, right, top, size } = this.room;
        const x = left + size + (right - left - size * 2) * this.random();
        if (this.drop(x, top + size * 1.2, false)) this.later(0.18, () => this.#topUp());
    }

    setColours(colours) {
        this.colours = colours;
        for (const jelly of this.jellies) {
            jelly.colour = colours[jelly.colourIndex % colours.length];
            jelly.shades = shades(jelly.colour);
        }
    }

    // The jellies still here, not hopping away.
    get present() {
        return this.jellies.filter((jelly) => !jelly.body.leaving);
    }

    get full() {
        return isFull(this.present, this.room);
    }

    // A new jelly pops in at a place in the room. Returns it, or null if the room is full.
    // `byHand` is false for the ones the toy drops in by itself.
    drop(x, y, byHand = true) {
        if (this.full) return null;
        if (byHand) this.stats.drops++;
        const { room, random } = this;
        const size = pick(SIZES, random);
        const radius = room.size * size;
        const colourIndex = this.#nextId % this.colours.length;
        const jelly = new Jelly({
            id: this.#nextId++,
            shape: pick(SHAPE_MIX, random),
            radius,
            size,
            colourIndex,
            x: clamp(x, room.left + radius, room.right - radius),
            y: Math.min(y, room.floor - radius),
            colour: this.colours[colourIndex],
            random,
        });
        this.jellies.push(jelly);
        this.world.add(jelly.body);
        return jelly;
    }

    // The jelly under a place, the one drawn on top first, with a little room round the edge for fingers.
    jellyAt(x, y) {
        for (let i = this.jellies.length - 1; i >= 0; i--) {
            const jelly = this.jellies[i];
            if (!jelly.body.leaving && jelly.body.contains(x, y)) return jelly;
        }
        let best = null;
        let nearest = Infinity;
        for (const jelly of this.jellies) {
            if (jelly.body.leaving) continue;
            const distance = Math.hypot(jelly.body.cx - x, jelly.body.cy - y) / jelly.radius;
            if (distance < FINGER && distance < nearest) {
                best = jelly;
                nearest = distance;
            }
        }
        return best;
    }

    grab(jelly, x, y) {
        const grip = new Grip(jelly.body, x, y, jelly);
        jelly.body.held++;
        this.world.grips.add(grip);
        return grip;
    }

    letGo(grip) {
        if (!this.world.grips.delete(grip)) return;
        const { body } = grip;
        body.held = Math.max(0, body.held - 1);
        if (Math.hypot(body.speedX, body.speedY) > THROW * this.scale) this.stats.throws++;
    }

    // A quick tap: the side gives in, the jelly hops a little and giggles.
    poke(jelly, x, y) {
        const { body } = jelly;
        const push = POKE * this.scale;
        for (let i = 0; i < body.count; i++) {
            const distance = Math.hypot(body.x[i] - x, body.y[i] - y) / jelly.radius;
            const weight = Math.exp(-distance * distance);
            const dx = body.cx - body.x[i];
            const dy = body.cy - body.y[i];
            const length = Math.hypot(dx, dy) || 1;
            body.vx[i] += (dx / length) * push * weight;
            body.vy[i] += (dy / length) * push * weight;
        }
        body.nudge(0, -HOP * this.scale);
        jelly.poked = true;
        this.stats.pokes++;
    }

    // Everyone jumps, not quite all at once.
    jump() {
        this.stats.jumps++;
        for (const jelly of this.jellies) {
            if (jelly.body.leaving) continue;
            this.later(this.random() * 0.25, () => {
                const s = this.scale;
                const { random } = this;
                const { body } = jelly;
                // Up to a hop's speed, not on top of it: pressing Jump again and again mustn't
                // send them ever higher, to come down too fast to land cleanly.
                const hop = -(650 + random() * 450) * s;
                body.nudge((random() - 0.5) * 360 * s, Math.min(0, hop - body.speedY), (random() - 0.5) * 6);
            });
        }
    }

    // Every jelly hops off the shelf and out of sight.
    clear() {
        this.#trimmed = false;
        for (const grip of [...this.world.grips]) this.letGo(grip);
        for (const jelly of this.jellies) {
            if (!jelly.body.leaving) this.later(this.random() * 0.4, () => this.#hopAway(jelly));
        }
    }

    #hopAway(jelly) {
        const { body } = jelly;
        if (body.leaving) return;
        for (const grip of [...this.world.grips]) if (grip.body === body) this.letGo(grip);
        const s = this.scale;
        const side = body.cx < (this.room.left + this.room.right) / 2 ? -1 : 1;
        body.leaving = true;
        body.nudge(side * (260 + this.random() * 420) * s, -(950 + this.random() * 450) * s, side * 4);
    }

    later(seconds, what) {
        this.#waits.push([seconds, what]);
    }

    update(seconds, look) {
        for (let i = this.#waits.length - 1; i >= 0; i--) {
            const wait = this.#waits[i];
            wait[0] -= seconds;
            if (wait[0] > 0) continue;
            this.#waits.splice(i, 1);
            wait[1]();
        }
        this.#slipOverstretched();
        this.world.update(seconds);
        for (const jelly of this.jellies) jelly.update(seconds, this.scale, look(jelly));
        this.#removeGone();
        this.#count();
    }

    // Keeps the running totals that need a look at every jelly.
    #count() {
        const { stats, room } = this;
        let tallest = 0;
        for (const jelly of this.jellies) {
            const { body, mood } = jelly;
            if (body.leaving) continue;
            if (body.held) stats.stretch = Math.max(stats.stretch, jelly.wide, jelly.tall);
            if (mood.feeling === "dizzy") stats.dizzy = 1;
            if (mood.feeling === "asleep") stats.sleeps = 1;
            // How many jellies high this one sits, if it's sitting still in a pile.
            const still = !body.held && Math.hypot(body.speedX, body.speedY) < STILL * this.scale;
            if (still && body.touches > 0) tallest = Math.max(tallest, (room.floor - body.top) / (room.size * LAYER));
        }
        stats.tallest = Math.max(stats.tallest, Math.floor(tallest));
        stats.full ||= this.full;
    }

    // A jelly pulled too far between two fingers slips out of the last one to grab it and
    // springs back.
    #slipOverstretched() {
        if (this.world.grips.size < 2) return;
        const grips = [...this.world.grips];
        for (let a = 0; a < grips.length; a++) {
            for (let b = a + 1; b < grips.length; b++) {
                const one = grips[a];
                const two = grips[b];
                if (one.body !== two.body) continue;
                if (Math.hypot(one.x - two.x, one.y - two.y) < one.jelly.radius * SNAP) continue;
                this.letGo(two);
                two.jelly.slipped = true;
                this.stats.slips++;
            }
        }
    }

    // Jellies that have left the screen for good.
    #removeGone() {
        const { room } = this;
        for (let i = this.jellies.length - 1; i >= 0; i--) {
            const jelly = this.jellies[i];
            const { body } = jelly;
            const gone = body.leaving && body.top > room.floor + room.size * 6;
            if (!gone) continue;
            this.jellies.splice(i, 1);
            this.world.remove(body);
        }
    }
}

// Shifts a whole jelly, keeping how it moves.
function move(body, dx, dy) {
    for (let i = 0; i < body.count; i++) {
        body.x[i] += dx;
        body.y[i] += dy;
        body.px[i] += dx;
        body.py[i] += dy;
    }
    body.findMiddle();
    body.findBox();
}
