const MOST = 24; // marks on screen at once
const LIFE = 0.3; // seconds a mark lasts
const HARD = 750; // px/s change in speed in one frame, on a mid-sized screen, that leaves marks
const GAP = 0.25; // seconds between one jelly's marks

// Cartoon impact lines where a jelly lands hard: three short strokes fanning out from the spot
// it hit, gone in a moment.
export class Marks {
    #marks = [];
    #lastMark = new WeakMap(); // when each jelly last left marks

    // Looks for hard landings this frame and leaves marks where they hit.
    notice(jellies, time) {
        for (const jelly of jellies) {
            const { body } = jelly;
            if (body.bump < HARD || time - (this.#lastMark.get(jelly) ?? -GAP) < GAP) continue;
            this.#lastMark.set(jelly, time);
            // The knock pushed the jelly one way, so it hit something on the other side.
            const length = Math.hypot(body.bumpX, body.bumpY) || 1;
            const nx = -body.bumpX / length;
            const ny = -body.bumpY / length;
            if (this.#marks.length >= MOST) this.#marks.shift();
            this.#marks.push({
                x: body.cx + nx * jelly.radius * 0.95,
                y: body.cy + ny * jelly.radius * 0.95,
                angle: Math.atan2(ny, nx),
                size: jelly.radius,
                age: 0,
            });
        }
    }

    update(seconds) {
        for (const mark of this.#marks) mark.age += seconds;
        while (this.#marks.length && this.#marks[0].age > LIFE) this.#marks.shift();
    }

    draw(ctx, colour) {
        if (!this.#marks.length) return;
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineCap = "round";
        for (const { x, y, angle, size, age } of this.#marks) {
            const t = age / LIFE;
            ctx.globalAlpha = 1 - t;
            ctx.lineWidth = Math.max(1.2, size * 0.05);
            ctx.beginPath();
            for (const spread of [-0.9, 0, 0.9]) {
                // Lines point back out from the spot, sideways to the hit and a little away.
                const a = angle + Math.PI + spread;
                const from = size * (0.25 + t * 0.25);
                const to = from + size * 0.22;
                const sideX = Math.cos(angle + Math.PI / 2) * spread * size * 0.35;
                const sideY = Math.sin(angle + Math.PI / 2) * spread * size * 0.35;
                ctx.moveTo(x + sideX + Math.cos(a) * from, y + sideY + Math.sin(a) * from);
                ctx.lineTo(x + sideX + Math.cos(a) * to, y + sideY + Math.sin(a) * to);
            }
            ctx.stroke();
        }
        ctx.restore();
    }
}
