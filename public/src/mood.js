import { clamp, approach } from "./maths.js";

// Seconds each feeling lasts once something sets it off.
const GIGGLE = 0.9;
const OUCH = 0.35;
const DIZZY = 2.4;
const WAKE = 0.6;
const DOZE_AFTER = 14; // seconds left alone before nodding off
// How hard things have to be, in px/s on a mid-sized screen.
const OUCH_BUMP = 520; // change in speed in one frame that makes it wince
const DAZE = 950; // speed lost in one hit (see Jelly.knock) that leaves it seeing stars
const STIR = 140; // change in speed in one frame that wakes a sleeper
const RESTLESS = 40; // moving faster than this doesn't count as sitting still

// The eyes and mouth for each feeling, and how pink it goes.
const FACES = {
    calm: ["open", "smile"],
    held: ["wide", "o"],
    strained: ["squeeze", "o"],
    flying: ["happy", "open"],
    squashed: ["squeeze", "flat"],
    giggling: ["happy", "grin"],
    ouch: ["squeeze", "flat"],
    dizzy: ["dizzy", "wavy"],
    asleep: ["shut", "sleep"],
    waking: ["wide", "o"],
};
const BLUSH = { held: 0.6, strained: 0.9, giggling: 1, flying: 0.5, waking: 0.5 };

// What a jelly feels from moment to moment, worked out from what happens to it. Faces are drawn
// from this: which eyes, which mouth, how pink the cheeks are and where it's looking.
export class Mood {
    #until = 0; // time left on the current short feeling
    #still = 0; // seconds without being touched or moved much
    #blinkIn;
    #wander = 0;

    constructor(random) {
        this.random = random;
        this.feeling = "calm";
        this.eyes = "open";
        this.mouth = "smile";
        this.blush = 0;
        this.blink = 0; // 0 open, 1 shut
        this.lookX = 0; // -1 to 1, where the eyes point
        this.lookY = 0;
        this.sleep = 0; // 0 awake, 1 fast asleep
        this.#blinkIn = 1 + random() * 3;
        // A little of each jelly's own character.
        this.eyeGap = 0.24 + random() * 0.1;
        this.eyeSize = 0.85 + random() * 0.35;
        this.shy = random() < 0.35; // blushes more easily
    }

    // `what` says what happened to the jelly this frame: held, poked, flying, squashed and
    // stretched (against its made shape, 1 is not at all), bump (change of speed this frame),
    // knock (speed lost in a hit), moving (speed), and look (a place to watch, or null).
    update(seconds, what) {
        this.#until = Math.max(0, this.#until - seconds);
        const busy = what.held || what.poked || what.bump > STIR || what.moving > RESTLESS;
        this.#still = busy ? 0 : this.#still + seconds;

        if (this.feeling === "asleep" && busy) this.#set("waking", WAKE);
        else if (what.poked) this.#set("giggling", GIGGLE);
        else if (what.knock > DAZE) this.#set("dizzy", DIZZY);
        else if (what.bump > OUCH_BUMP && this.feeling !== "dizzy") this.#set("ouch", OUCH);

        if (this.#until === 0) {
            if (what.held) this.feeling = what.squashed < 0.72 || what.stretched > 1.45 ? "strained" : "held";
            else if (what.flying) this.feeling = "flying";
            else if (what.squashed < 0.74) this.feeling = "squashed";
            else if (this.#still > DOZE_AFTER) this.feeling = "asleep";
            else this.feeling = "calm";
        }
        this.sleep = approach(this.sleep, this.feeling === "asleep" ? 1 : 0, 1.5, seconds);
        this.#face(seconds, what);
    }

    #set(feeling, seconds) {
        this.feeling = feeling;
        this.#until = seconds;
    }

    #face(seconds, what) {
        [this.eyes, this.mouth] = FACES[this.feeling];
        const pink = BLUSH[this.feeling] ?? 0;
        this.blush = approach(this.blush, clamp(pink * (this.shy ? 1.3 : 1), 0, 1), 6, seconds);

        // Blinks now and then while the eyes are open.
        this.#blinkIn -= seconds;
        if (this.#blinkIn <= 0) {
            this.#blinkIn = 1.5 + this.random() * 4;
            this.blink = 1;
        }
        this.blink = Math.max(0, this.blink - seconds * 7);

        // Watches whatever's interesting, or lets its gaze drift.
        let lookX;
        let lookY;
        if (what.look) [lookX, lookY] = what.look;
        else {
            this.#wander += seconds * 0.3;
            lookX = Math.sin(this.#wander * 1.7) * 0.5;
            lookY = Math.sin(this.#wander * 1.1) * 0.3;
        }
        this.lookX = approach(this.lookX, clamp(lookX, -1, 1), 8, seconds);
        this.lookY = approach(this.lookY, clamp(lookY, -1, 1), 8, seconds);
    }
}
