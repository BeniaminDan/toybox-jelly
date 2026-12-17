// A glass jar standing in the room: two side walls, rounded bottom corners and a bottom, all as
// thick as the glass, open at the top. Jellies can sit inside it or outside it, and get in or
// out only over the rim. `left`, `right` and `floor` are the inside of the glass.
export class Glass {
    constructor({ left, right, floor, top, corner, glass }) {
        this.half = glass / 2;
        this.top = top;
        this.leftX = left - this.half; // the middle of the glass on each side
        this.rightX = right + this.half;
        this.bottomY = floor + this.half;
        this.bend = corner + this.half; // radius of the middle of the glass round each corner
        this.cornerY = floor - corner; // where the sides start to bend
        this.leftBend = left + corner;
        this.rightBend = right - corner;
    }

    // Puts every point of a body that has got into the glass back on its side, and returns how
    // many touched it. Once a jelly's middle is below the rim, the whole jelly is in the jar or
    // out of it, so it can't end up threaded on the glass. Until then each point keeps to the side
    // it was on last step, which also stops a fast point jumping right through.
    keepOut(body, friction) {
        const { x, y, px, py, count } = body;
        const { half } = this;
        const whole = body.cy > this.top ? this.#inside(body.cx, body.cy) : null;
        let touched = 0;
        for (let i = 0; i < count; i++) {
            if (y[i] < this.top - half - 1) continue;
            const inside = whole ?? this.#inside(px[i], py[i]);
            if (!inside && (x[i] < this.leftX - half - 1 || x[i] > this.rightX + half + 1)) continue;
            let nx = 0;
            let ny = 0;
            if (y[i] < this.top) {
                // Over the rim: the rounded top edge of either wall.
                const wall = Math.abs(x[i] - this.leftX) < Math.abs(x[i] - this.rightX) ? this.leftX : this.rightX;
                const dx = x[i] - wall;
                const dy = y[i] - this.top;
                const distance = Math.hypot(dx, dy);
                if (distance >= half || distance < 1e-6) continue;
                nx = dx / distance;
                ny = dy / distance;
                x[i] = wall + nx * half;
                y[i] = this.top + ny * half;
            } else if (y[i] <= this.cornerY || !inside) {
                // Beside a side. The jar stands square on the table, so outside its rounded corners
                // a point pressed in under them goes back out sideways rather than into the gap.
                const left = Math.abs(x[i] - this.leftX) < Math.abs(x[i] - this.rightX);
                const wall = left ? this.leftX : this.rightX;
                const side = left === inside ? 1 : -1;
                if ((x[i] - wall) * side >= half) continue;
                nx = side;
                x[i] = wall + side * half;
            } else if (x[i] > this.leftBend && x[i] < this.rightBend) {
                // On the bottom.
                if (y[i] <= this.bottomY - half) continue;
                ny = -1;
                y[i] = this.bottomY - half;
            } else {
                // In a bottom corner.
                const middle = x[i] <= this.leftBend ? this.leftBend : this.rightBend;
                const dx = x[i] - middle;
                const dy = y[i] - this.cornerY;
                const distance = Math.hypot(dx, dy) || 1e-6;
                const reach = this.bend - half;
                if (distance <= reach) continue;
                nx = -dx / distance;
                ny = -dy / distance;
                x[i] = middle + (dx / distance) * reach;
                y[i] = this.cornerY + (dy / distance) * reach;
            }
            touched++;
            // Friction: take back part of the slide along the glass this step.
            const slide = (x[i] - px[i]) * -ny + (y[i] - py[i]) * nx;
            x[i] -= -ny * slide * friction;
            y[i] -= nx * slide * friction;
        }
        touched += this.#offRim(body, this.leftX) + this.#offRim(body, this.rightX);
        return touched;
    }

    // The rim is thinner than the gaps between a jelly's points, so a jelly coming down on it
    // could close round it and slide down the glass like a knife through butter. Instead the
    // underside of the jelly is lifted to sit on the rim, and it tips off one side or the other.
    #offRim(body, rimX) {
        const rimY = this.top;
        if (!body.contains(rimX, rimY)) return 0;
        const { x, y, count } = body;
        let edge = -1;
        let along = 0;
        let below = Infinity;
        for (let j = 0; j < count; j++) {
            const k = j + 1 < count ? j + 1 : 0;
            if (x[j] > rimX === x[k] > rimX) continue;
            const t = (rimX - x[j]) / (x[k] - x[j]);
            const crossY = y[j] + (y[k] - y[j]) * t;
            if (crossY > rimY && crossY < below) {
                below = crossY;
                edge = j;
                along = t;
            }
        }
        if (edge < 0) return 0;
        const k = edge + 1 < count ? edge + 1 : 0;
        const lift = below - rimY + this.half;
        const share = 1 / ((1 - along) ** 2 + along ** 2);
        y[edge] -= lift * share * (1 - along);
        y[k] -= lift * share * along;
        return 1;
    }

    // Whether a place is inside the jar, within the inner face of the glass.
    #inside(x, y) {
        if (y <= this.cornerY) return x > this.leftX && x < this.rightX;
        if (x > this.leftBend && x < this.rightBend) return y < this.bottomY;
        const middle = x <= this.leftBend ? this.leftBend : this.rightBend;
        return Math.hypot(x - middle, y - this.cornerY) < this.bend;
    }

    // Whether a place is in the glass or within `margin` of it.
    near(x, y, margin) {
        const reach = this.half + margin;
        if (x < this.leftX - reach || x > this.rightX + reach || y < this.top - reach) return false;
        if (y < this.top)
            return (
                Math.min(Math.hypot(x - this.leftX, y - this.top), Math.hypot(x - this.rightX, y - this.top)) < reach
            );
        if (y <= this.cornerY) return Math.min(Math.abs(x - this.leftX), Math.abs(x - this.rightX)) < reach;
        if (x > this.leftBend && x < this.rightBend) return Math.abs(y - this.bottomY) < reach;
        const middle = x <= this.leftBend ? this.leftBend : this.rightBend;
        return Math.abs(Math.hypot(x - middle, y - this.cornerY) - this.bend) < reach;
    }
}
