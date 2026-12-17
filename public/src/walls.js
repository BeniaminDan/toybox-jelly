import { Glass } from "./glass.js";

// The room the jellies live in: a floor, two side walls and an open top, and maybe a jar's glass
// standing in it. Points that end up outside are put back on the edge, and lose some of their
// sliding along it, which is what lets a pile stand.
export class Walls {
    constructor({ left, right, floor, jar = null }) {
        this.left = left;
        this.right = right;
        this.floor = floor;
        this.glass = jar && new Glass(jar);
    }

    // Puts every point of a body back inside, and returns how many touched.
    confine(body, friction) {
        const { left, right, floor } = this;
        const { x, y, px, py, count } = body;
        let touched = 0;
        for (let i = 0; i < count; i++) {
            let nx = 0;
            let ny = 0;
            if (y[i] > floor) {
                y[i] = floor;
                ny = -1;
            }
            if (x[i] < left) {
                x[i] = left;
                nx = 1;
            } else if (x[i] > right) {
                x[i] = right;
                nx = -1;
            }
            if (nx === 0 && ny === 0) continue;
            touched++;
            // Friction: take back part of the slide along the wall this step.
            const length = Math.hypot(nx, ny);
            const tx = -ny / length;
            const ty = nx / length;
            const slide = (x[i] - px[i]) * tx + (y[i] - py[i]) * ty;
            x[i] -= tx * slide * friction;
            y[i] -= ty * slide * friction;
        }
        if (this.glass) touched += this.glass.keepOut(body, friction);
        return touched;
    }

    // Whether a place is inside the room, `margin` clear of the walls and any glass.
    holds(x, y, margin = 0) {
        if (x < this.left + margin || x > this.right - margin || y > this.floor - margin) return false;
        return !this.glass?.near(x, y, margin);
    }
}
