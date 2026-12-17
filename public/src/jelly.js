import { Body } from "./body.js";
import { Mood } from "./mood.js";
import { shades } from "./colour.js";
import { approach, clamp } from "./maths.js";

export const SIZES = [0.78, 1, 1, 1.25]; // against the room's usual jelly size, picked at random
const FLYING = 420; // px/s on a mid-sized screen, with nothing touching, counts as flying
const BUBBLES = 3;
const POP = 0.25; // a new jelly starts this big and swells to full size
const BREATH = 0.012; // how much bigger it gets breathing in, awake; twice that asleep
const BREATHS = 0.35; // breaths a second awake; asleep, slower
const KNOCK_FADE = 0.1; // seconds: speed lost closer together than this adds up to one knock
const FIRST_FALL = 1.5; // seconds a jelly dropped in has to land before a knock can leave it dizzy

// One jelly creature: its soft body, its mood, and what it looks like.
export class Jelly {
    constructor({ id, shape, radius, size, x, y, colour, colourIndex, random }) {
        this.id = id;
        this.body = new Body({ shape, radius, x, y, grow: POP });
        this.mood = new Mood(random);
        this.size = size; // against the room's usual jelly: under 1 is small, over 1 big
        this.colourIndex = colourIndex;
        this.colour = colour;
        this.shades = shades(colour);
        this.heard = null; // what the sounds last heard from it (see noises.js)
        this.slipped = false; // just sprang out of a finger
        this.breathing = random() * Math.PI * 2;
        this.poked = false;
        this.age = 0;
        this.knock = 0; // speed lost lately, px/s on a mid-sized screen: how hard it hit something
        this.lastSpeed = 0;
        this.wide = 1; // how stretched it looks, eased so the face doesn't flicker
        this.tall = 1;
        // A few bubbles caught inside, as spots on its made shape (in radii).
        this.bubbles = Array.from({ length: BUBBLES }, () => {
            // Below the face, where they won't look like freckles.
            return [(random() - 0.5) * 0.9, 0.38 + random() * 0.25, 0.025 + random() * 0.035];
        });
        // Pencil wobble for the pencil finish: a small shift for each point, three drawings' worth.
        this.jitter = Array.from({ length: 3 }, () =>
            Array.from({ length: this.body.count * 2 }, () => (random() - 0.5) * 2),
        );
    }

    get radius() {
        return this.body.radius;
    }

    update(seconds, scale, look) {
        const body = this.body;
        const [wide, tall] = body.stretch();
        this.wide = approach(this.wide, wide, 20, seconds);
        this.tall = approach(this.tall, tall, 20, seconds);
        const speed = Math.hypot(body.speedX, body.speedY) / scale;
        // A knock is speed lost against something, added up over the moment of the hit, so a soft
        // jelly that stops over a few frames counts as hard as a firm one that stops at once.
        this.age += seconds;
        const lost = body.held ? 0 : Math.max(0, this.lastSpeed - speed);
        this.knock = this.knock * Math.exp(-seconds / KNOCK_FADE) + lost;
        this.lastSpeed = speed;
        this.mood.update(seconds, {
            held: body.held > 0,
            poked: this.poked,
            flying: !body.held && body.touches === 0 && speed > FLYING,
            squashed: Math.min(wide, tall),
            stretched: Math.max(wide, tall),
            bump: body.bump,
            knock: this.age > FIRST_FALL ? this.knock : 0,
            moving: speed,
            look: look ? this.#gaze(look) : null,
        });
        this.poked = false;
        this.#breathe(seconds);
    }

    // Sitting still, it breathes: in and out, slow and deep once asleep.
    #breathe(seconds) {
        const { body, mood } = this;
        const resting = body.resting && !body.held && (mood.feeling === "calm" || mood.feeling === "asleep");
        this.breathing += seconds * Math.PI * 2 * BREATHS * (1 - mood.sleep * 0.4);
        const depth = resting ? BREATH * (1 + mood.sleep) : 0;
        body.breath = approach(body.breath, depth * Math.sin(this.breathing), 4, seconds);
    }

    // Where the eyes should point to see a place, from -1 to 1 each way.
    #gaze([x, y]) {
        const reach = this.radius * 3;
        return [clamp((x - this.body.cx) / reach, -1, 1), clamp((y - this.body.cy) / reach, -1, 1)];
    }
}
