// Things to try, one after another, each showing something new the jellies can do.
// `done` reads the shelf's running totals (see Shelf.stats). `mouse` says it for a mouse, where
// that differs from fingers.
export const GOALS = [
    { text: "Drop in a jelly", done: (s) => s.drops >= 1 },
    { text: "Poke one", done: (s) => s.pokes >= 1 },
    { text: "Throw one", done: (s) => s.throws >= 1 },
    { text: "Stretch one with two fingers", mouse: "Shift-drag one to stretch it", done: (s) => s.stretch >= 1.6 },
    { text: "Knock one dizzy", done: (s) => s.dizzy >= 1 },
    { text: "Make everyone jump", done: (s) => s.jumps >= 1 },
    { text: "Pile them three high", done: (s) => s.tallest >= 3 },
    { text: "Try all three feels", done: (s) => s.feels.size >= 3 },
    { text: "Pull one till it slips", mouse: "Shift-drag one till it slips", done: (s) => s.slips >= 1 },
    { text: "Let one nod off", done: (s) => s.sleeps >= 1 },
    { text: "Fill the shelf", done: (s) => s.full },
];

// Keeps track of which goal is next. `start` is how many were done before (saved between visits).
export class Goals {
    constructor(start = 0) {
        this.index = Number.isInteger(start) ? Math.max(0, Math.min(GOALS.length, start)) : 0;
        this.mouse = false; // whether to word goals for a mouse (the last press was one)
    }

    get current() {
        return GOALS[this.index] ?? null;
    }

    get finished() {
        return this.index >= GOALS.length;
    }

    // Moves past the current goal if it's done; returns the goal just finished, or null.
    check(stats) {
        const goal = this.current;
        if (!goal || !goal.done(stats)) return null;
        this.index++;
        return goal;
    }

    textOf(goal) {
        return (this.mouse && goal.mouse) || goal.text;
    }

    label() {
        return this.finished ? "Every goal done" : `${this.index + 1}/${GOALS.length} · ${this.textOf(this.current)}`;
    }
}
