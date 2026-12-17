import { traceOutline, traceInset, enterJelly } from "./trace.js";
import { drawFace } from "./face-art.js";
import { TAU, clamp } from "./maths.js";

// Slow phones drop the small touches (bubbles, the glow inside) before the screen gets blurrier.
// `still` stops the pencil lines shimmering, for people who'd rather less motion.
export const detail = { full: true, still: false };

// The ways a jelly can be drawn. Each takes the jelly and the time, in screen pixels.
export const STYLES = {
    glossy: drawGlossy,
    flat: drawFlat,
};

// See-through gummy: a darker rim where the jelly is thickest to look through, lighter towards
// the top, light gathering at the bottom, a few bubbles and a shine. Drawn without clipping,
// which is slow on phones: the rim is the whole shape, then the inside laid over it.
function drawGlossy(ctx, jelly, time) {
    const { body, shades } = jelly;
    const r = jelly.radius * body.grow;
    ctx.globalAlpha = 0.92;
    traceOutline(ctx, body);
    ctx.fillStyle = shades.deep;
    ctx.fill();
    traceInset(ctx, body, r * 0.12);
    const fill = ctx.createLinearGradient(0, body.top, 0, body.bottom);
    fill.addColorStop(0, shades.light);
    fill.addColorStop(0.55, shades.base);
    fill.addColorStop(1, shades.base);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.save();
    enterJelly(ctx, jelly);
    if (detail.full) drawInside(ctx, jelly, r);
    drawFace(ctx, jelly, shades.ink, time);
    ctx.restore();

    // The shine sits where the light is, up and to the left, whichever way the jelly turns.
    const wide = Math.min(1.3, jelly.wide);
    const tall = Math.min(1.3, jelly.tall);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(body.cx - r * 0.34 * wide, body.cy - r * 0.46 * tall, r * 0.24, r * 0.1, -0.55, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(body.cx - r * 0.62 * wide, body.cy - r * 0.18 * tall, r * 0.045, 0, TAU);
    ctx.fill();
}

// Light gathered at the bottom and a few bubbles, in the jelly's own frame.
function drawInside(ctx, jelly, r) {
    ctx.fillStyle = jelly.shades.glow;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.5, r * 0.5, r * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = Math.max(1, r * 0.02);
    ctx.beginPath();
    for (const [bx, by, size] of jelly.bubbles) {
        ctx.moveTo(bx * r + size * r, by * r);
        ctx.arc(bx * r, by * r, size * r, 0, TAU);
    }
    ctx.stroke();
}

// Flat sticker colours like Herd: one colour, a darker band along the bottom, one shine.
function drawFlat(ctx, jelly, time) {
    const { body, shades } = jelly;
    const r = jelly.radius * body.grow;
    traceOutline(ctx, body);
    ctx.fillStyle = shades.deep;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.translate(-r * 0.05, -r * 0.16);
    traceOutline(ctx, body);
    ctx.fillStyle = shades.base;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(body.cx - r * 0.38, body.cy - r * 0.46, r * 0.17, r * 0.08, -0.6, 0, TAU);
    ctx.fill();

    ctx.save();
    enterJelly(ctx, jelly);
    drawFace(ctx, jelly, shades.ink, time);
    ctx.restore();
}

// Shadows on the floor, drawn under every jelly first. A see-through jelly also throws a little
// of its colour onto the floor, the way light comes through a sweet.
export function drawShadows(ctx, jellies, floor, { colour, tinted }) {
    for (const jelly of jellies) {
        const { body } = jelly;
        const r = jelly.radius;
        const above = floor - body.bottom;
        const near = clamp(1 - above / (r * 5), 0, 1);
        if (near <= 0 || body.leaving) continue;
        const wide = (body.right - body.left) * (0.42 + 0.18 * near);
        ctx.fillStyle = colour;
        ctx.globalAlpha = near;
        ctx.beginPath();
        ctx.ellipse(body.cx, floor + r * 0.03, wide, r * 0.1 * (0.5 + near * 0.5), 0, 0, TAU);
        ctx.fill();
        if (tinted) {
            ctx.fillStyle = jelly.shades.glow;
            ctx.beginPath();
            ctx.ellipse(body.cx + r * 0.15, floor + r * 0.02, wide * 0.5, r * 0.05, 0, 0, TAU);
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1;
}
