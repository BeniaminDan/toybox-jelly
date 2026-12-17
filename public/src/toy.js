import { Pointer } from "./pointer.js";
import { Shelf } from "./shelf.js";
import { makeBar } from "./toy-bar.js";
import { Ask } from "./ask.js";
import { SCENES } from "./scenes.js";
import { STYLES, drawShadows, detail } from "./jelly-art.js";
import { drawPencil } from "./pencil-art.js";
import { drawExtras } from "./extras-art.js";
import { offscreen } from "./canvas.js";
import { JellySound } from "./sound.js";
import { listen } from "./noises.js";
import { Goals } from "./goals.js";
import { Marks } from "./marks.js";

const MOVE = 8; // px a finger moves before a tap becomes a drag
const TAP = 0.3; // seconds: a press shorter than this that didn't move is a poke
const START = 5; // jellies dropped in at the start
const WATCH = 7; // radii: how near a finger or a busy jelly has to be for a jelly to watch it
const BUSY = 220; // px/s on a mid-sized screen: a jelly moving this fast catches the others' eyes
const GOALS_KEY = "jelly:goals";
const LESS_MOTION = matchMedia("(prefers-reduced-motion: reduce)");
const FINISHES = { ...STYLES, pencil: drawPencil }; // the ways a jelly can be drawn

// The whole toy: the shelf of jellies, its look, the toolbar, and fingers on the screen.
export class JellyToy {
    #presses = new Map();
    #pointer = null; // where the mouse or last finger is, for the jellies to watch
    #back = null; // the look painted once, behind the jellies and in front of them
    #front = null;
    #shownCount = "";
    #shownGoal = "";

    constructor(host, canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.width = 0;
        this.height = 0;
        this.time = 0;
        this.shelf = null;
        this.goals = new Goals(readSaved());
        this.marks = new Marks();
        this.ask = new Ask(host);
        this.sound = new JellySound();
        this.bar = makeBar(this, host);
        this.sound.set(this.bar.get("sound") === true);
        new Pointer(canvas, {
            press: (p) => this.#press(p),
            drag: (p) => this.#drag(p),
            release: (p, cancelled) => this.#release(p, cancelled),
            hover: (p) => (this.#pointer = p && [p.x, p.y]),
        });
    }

    get scene() {
        return SCENES[this.bar.get("look")] ?? SCENES.night;
    }

    // The jellies stay put when the screen changes; the room is laid out again round them.
    resize(width, height) {
        this.width = width;
        this.height = height;
        const room = this.scene.room(width, height);
        if (this.shelf) this.shelf.setRoom(room);
        else this.#start(room);
        this.#paintScene();
    }

    #start(room) {
        this.shelf = new Shelf({ room, colours: this.scene.colours, random: Math.random });
        this.setFeel(this.bar.get("feel"));
        LESS_MOTION.addEventListener("change", () => this.setFeel(this.bar.get("feel")));
        const start = room.start ?? { left: room.left, right: room.right, y: room.top + room.size * 1.6 };
        for (let i = 0; i < START; i++) {
            this.shelf.later(0.25 + i * 0.32, () => {
                const x = start.left + (start.right - start.left) * (0.2 + Math.random() * 0.6);
                this.shelf.drop(x, start.y, false);
            });
        }
    }

    setFeel(feel) {
        this.shelf.setFeel(feel, LESS_MOTION.matches);
        detail.still = LESS_MOTION.matches;
    }

    // A new look keeps every jelly: they drop into the new room, drawn the way that look suits
    // best (pencil on paper). The Jellies choice can change that after.
    setLook() {
        this.shelf.setColours(this.scene.colours);
        this.bar.set("style", this.scene.finish);
        this.resize(this.width, this.height);
    }

    askToClear() {
        this.ask.show("Clear the shelf?", "Every jelly hops away. You can drop in new ones after.", {
            yesLabel: "Clear it",
            noLabel: "Keep them",
            yes: () => this.shelf.clear(),
        });
    }

    #paintScene() {
        const { scene, width, height } = this;
        const room = this.shelf.room;
        this.#back = offscreen(width, height);
        scene.paintBack(this.#back.ctx, width, height, room);
        this.#front = null;
        if (scene.paintFront) {
            this.#front = offscreen(width, height);
            scene.paintFront(this.#front.ctx, width, height, room);
        }
    }

    frame(seconds) {
        this.time += seconds;
        this.shelf.update(seconds, (jelly) => this.#lookFor(jelly));
        listen(this.sound, this.shelf.jellies, this.width, this.time);
        this.marks.update(seconds);
        if (!detail.still) this.marks.notice(this.shelf.jellies, this.time);
        this.#draw();
        this.#report();
    }

    #draw() {
        const { ctx, width, height, scene, shelf } = this;
        ctx.drawImage(this.#back.canvas, 0, 0, width, height);
        drawShadows(ctx, shelf.jellies, shelf.room.floor, scene.shadow);
        const draw = FINISHES[this.bar.get("style")] ?? FINISHES.glossy;
        for (const jelly of shelf.jellies) {
            draw(ctx, jelly, this.time, scene.mark);
            drawExtras(ctx, jelly, scene.mark, this.time);
        }
        this.marks.draw(ctx, scene.mark);
        if (this.#front) ctx.drawImage(this.#front.canvas, 0, 0, width, height);
    }

    // What a jelly watches: a finger or the mouse when it's near, a jelly being carried, or a
    // neighbour on the move.
    #lookFor(jelly) {
        const { body } = jelly;
        const near = this.#pointer;
        if (near && Math.hypot(near[0] - body.cx, near[1] - body.cy) < jelly.radius * WATCH) return near;
        for (const press of this.#presses.values()) {
            if (press.grip && press.grip.jelly !== jelly) return [press.x, press.y];
        }
        let watched = null;
        let nearest = jelly.radius * WATCH;
        const busy = BUSY * this.shelf.scale;
        for (const other of this.shelf.jellies) {
            const { cx, cy, speedX, speedY } = other.body;
            if (other === jelly || Math.abs(speedX) + Math.abs(speedY) < busy) continue;
            const distance = Math.hypot(cx - body.cx, cy - body.cy);
            if (distance < nearest) {
                nearest = distance;
                watched = other.body;
            }
        }
        return watched && [watched.cx, watched.cy];
    }

    #press(p) {
        this.sound.wake();
        this.#pointer = [p.x, p.y];
        this.goals.mouse = p.mouse;
        const press = { ...p, startX: p.x, startY: p.y, at: this.time, moved: false, grip: null, pin: null };
        this.#presses.set(p.id, press);
        const jelly = this.shelf.jellyAt(p.x, p.y);
        if (jelly) press.grip = this.shelf.grab(jelly, p.x, p.y);
        else if (this.shelf.world.walls.holds(p.x, p.y) || p.y < this.shelf.room.top) this.#drop(p.x, p.y);
    }

    #drag(p) {
        this.#pointer = [p.x, p.y];
        const press = this.#presses.get(p.id);
        if (!press) return;
        press.x = p.x;
        press.y = p.y;
        if (Math.hypot(p.x - press.startX, p.y - press.startY) > MOVE) press.moved = true;
        press.grip?.moveTo(p.x, p.y);
        if (press.shift && press.moved && press.grip && !press.pin) this.#pin(press);
    }

    // With Shift held, a mouse stretches a jelly the way two fingers do: once it starts to drag,
    // the far side of the jelly is held where it is.
    #pin(press) {
        const { jelly } = press.grip;
        const { cx, cy } = jelly.body;
        const away = Math.hypot(press.x - press.startX, press.y - press.startY);
        const reach = jelly.radius * 0.7;
        const x = cx - ((press.x - press.startX) / away) * reach;
        const y = cy - ((press.y - press.startY) / away) * reach;
        press.pin = this.shelf.grab(jelly, x, y);
    }

    #release(p, cancelled) {
        const press = this.#presses.get(p.id);
        this.#presses.delete(p.id);
        if (!press?.grip) return;
        this.shelf.letGo(press.grip);
        if (press.pin) this.shelf.letGo(press.pin);
        const quick = this.time - press.at < TAP;
        if (!cancelled && !press.moved && quick) this.shelf.poke(press.grip.jelly, p.x, p.y);
    }

    #drop(x, y) {
        const jelly = this.shelf.drop(x, y);
        if (!jelly) return this.bar.toast("The shelf is full. Tap Clear to start again.");
        this.sound.pop(JellySound.note(jelly.colourIndex, jelly.size), (x / this.width) * 2 - 1);
    }

    // Keeps the bar's count up to date and moves the goals along.
    #report() {
        const count = this.shelf.present.length;
        const text = count === 0 ? "No jellies" : count === 1 ? "1 jelly" : `${count} jellies`;
        if (text !== this.#shownCount) this.bar.set("count", (this.#shownCount = text));
        const done = this.goals.check(this.shelf.stats);
        if (done) {
            this.bar.toast(this.goals.finished ? "Every goal done. Well played!" : `Done: ${this.goals.textOf(done)}`);
            save(this.goals.index);
        }
        const goal = this.goals.label();
        if (goal !== this.#shownGoal) this.bar.set("goal", (this.#shownGoal = goal));
    }
}

function readSaved() {
    try {
        return Number(localStorage.getItem(GOALS_KEY)) || 0;
    } catch {
        return 0;
    }
}

function save(index) {
    try {
        localStorage.setItem(GOALS_KEY, String(index));
    } catch {
        // Fine: the goals just start over next time.
    }
}
