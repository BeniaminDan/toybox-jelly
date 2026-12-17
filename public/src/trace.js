// Draws a jelly's edge as one smooth curve: from the middle of each side to the next, bending
// round each point, so the ring of points never shows as corners.
export function traceOutline(ctx, body, jitter = null, amount = 0) {
    const { x, y, count } = body;
    const px = (i) => x[i] + (jitter ? jitter[i * 2] * amount : 0);
    const py = (i) => y[i] + (jitter ? jitter[i * 2 + 1] * amount : 0);
    ctx.beginPath();
    ctx.moveTo((px(count - 1) + px(0)) / 2, (py(count - 1) + py(0)) / 2);
    for (let i = 0; i < count; i++) {
        const j = i + 1 < count ? i + 1 : 0;
        ctx.quadraticCurveTo(px(i), py(i), (px(i) + px(j)) / 2, (py(i) + py(j)) / 2);
    }
    ctx.closePath();
}

// The same edge drawn a set distance inside itself, for a rim without clipping (clipping is
// slow on phones).
export function traceInset(ctx, body, inset) {
    const { x, y, count, cx, cy } = body;
    const ix = (i) => {
        const d = Math.hypot(x[i] - cx, y[i] - cy) || 1;
        return cx + (x[i] - cx) * Math.max(0.3, 1 - inset / d);
    };
    const iy = (i) => {
        const d = Math.hypot(x[i] - cx, y[i] - cy) || 1;
        return cy + (y[i] - cy) * Math.max(0.3, 1 - inset / d);
    };
    ctx.beginPath();
    ctx.moveTo((ix(count - 1) + ix(0)) / 2, (iy(count - 1) + iy(0)) / 2);
    for (let i = 0; i < count; i++) {
        const j = i + 1 < count ? i + 1 : 0;
        ctx.quadraticCurveTo(ix(i), iy(i), (ix(i) + ix(j)) / 2, (iy(i) + iy(j)) / 2);
    }
    ctx.closePath();
}

// Moves the drawing onto a jelly's own frame: its middle at (0, 0), turned and stretched with it.
export function enterJelly(ctx, jelly, stretchLimit = 0.35) {
    const body = jelly.body;
    const low = 1 - stretchLimit;
    const high = 1 + stretchLimit;
    ctx.translate(body.cx, body.cy);
    ctx.rotate(body.angle);
    ctx.scale(Math.min(high, Math.max(low, jelly.wide)), Math.min(high, Math.max(low, jelly.tall)));
}
