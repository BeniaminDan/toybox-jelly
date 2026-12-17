import { TAU } from "./maths.js";
import { rgb } from "./colour.js";

// Draws a jelly's face from its mood, in the jelly's own frame (see enterJelly), in `ink`.
export function drawFace(ctx, jelly, ink, time) {
    const { mood } = jelly;
    const r = jelly.radius * jelly.body.grow;
    const [faceX, faceY] = jelly.body.face;
    ctx.save();
    ctx.translate(faceX * r, faceY * r);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1.4, r * 0.05);

    // The look in the face's own frame, so eyes still point the right way when it's upside down.
    const cos = Math.cos(-jelly.body.angle);
    const sin = Math.sin(-jelly.body.angle);
    const lookX = mood.lookX * cos - mood.lookY * sin;
    const lookY = mood.lookX * sin + mood.lookY * cos;

    const gap = mood.eyeGap * r;
    const size = 0.115 * r * mood.eyeSize;
    // Light eyes (chalk on the night shelf) get a dark shine, which reads as a pupil.
    const [red, green, blue] = rgb(ink);
    const shine = red + green + blue > 540 ? "rgba(27,16,48,0.9)" : "rgba(255,255,255,0.9)";
    for (const side of [-1, 1]) drawEye(ctx, mood, side * gap, 0, size, side, lookX, lookY, time, shine);
    drawMouth(ctx, mood, 0, 0.2 * r, r, jelly.shades.tongue, time);
    if (mood.blush > 0.02) {
        ctx.globalAlpha *= mood.blush;
        ctx.fillStyle = jelly.shades.cheek;
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(side * (gap + size * 0.9), size * 1.7, size * 1.1, size * 0.6, 0, 0, TAU);
            ctx.fill();
        }
    }
    ctx.restore();
}

function drawEye(ctx, mood, x, y, size, side, lookX, lookY, time, shine) {
    const shut = Math.max(mood.blink, mood.sleep);
    switch (mood.eyes) {
        case "happy": // ^
            arc(ctx, x, y + size * 0.5, size, Math.PI * 1.15, Math.PI * 1.85);
            return;
        case "shut": // a sleepy curve
            arc(ctx, x, y - size * 0.4, size * 0.9, Math.PI * 0.15, Math.PI * 0.85);
            return;
        case "squeeze": // > <
            ctx.beginPath();
            ctx.moveTo(x - side * size * 0.8, y - size * 0.8);
            ctx.lineTo(x + side * size * 0.6, y);
            ctx.lineTo(x - side * size * 0.8, y + size * 0.8);
            ctx.stroke();
            return;
        case "dizzy":
            drawSpiral(ctx, x, y, size * 1.1, time * 9 * side);
            return;
    }
    const wide = mood.eyes === "wide" ? 1.3 : 1;
    const open = Math.max(0.08, 1 - shut);
    const ex = x + lookX * size * 0.45;
    const ey = y + lookY * size * 0.4;
    ctx.beginPath();
    ctx.ellipse(ex, ey, size * 0.8 * wide, size * wide * open, 0, 0, TAU);
    ctx.fill();
    if (open > 0.4) {
        // The shine that makes them look alive.
        const fill = ctx.fillStyle;
        ctx.fillStyle = shine;
        ctx.beginPath();
        ctx.arc(ex - size * 0.28 * wide, ey - size * 0.38 * wide, size * 0.28 * wide, 0, TAU);
        ctx.fill();
        ctx.fillStyle = fill;
    }
}

function drawMouth(ctx, mood, x, y, r, tongue, time) {
    const w = r * 0.13;
    switch (mood.mouth) {
        case "smile":
            arc(ctx, x, y - w * 0.6, w, Math.PI * 0.2, Math.PI * 0.8);
            return;
        case "o":
            ctx.beginPath();
            ctx.ellipse(x, y + w * 0.1, w * 0.4, w * 0.5, 0, 0, TAU);
            ctx.fill();
            return;
        case "sleep":
            ctx.beginPath();
            ctx.ellipse(x, y, w * 0.25, w * (0.22 + 0.08 * Math.sin(time * 2)), 0, 0, TAU);
            ctx.fill();
            return;
        case "flat":
            ctx.beginPath();
            ctx.moveTo(x - w * 0.6, y);
            ctx.lineTo(x + w * 0.6, y);
            ctx.stroke();
            return;
        case "wavy":
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
                const px = x - w + (i / 6) * w * 2;
                const py = y + Math.sin(i * Math.PI + time * 6) * w * 0.18;
                i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
            }
            ctx.stroke();
            return;
        case "open":
        case "grin": {
            const tall = mood.mouth === "open" ? 1.1 : 0.75;
            ctx.beginPath();
            ctx.moveTo(x - w * 0.85, y - w * 0.15);
            ctx.quadraticCurveTo(x, y - w * 0.3, x + w * 0.85, y - w * 0.15);
            ctx.quadraticCurveTo(x + w * 0.7, y + w * tall, x, y + w * tall);
            ctx.quadraticCurveTo(x - w * 0.7, y + w * tall, x - w * 0.85, y - w * 0.15);
            ctx.fill();
            const ink = ctx.fillStyle;
            ctx.fillStyle = tongue;
            ctx.beginPath();
            ctx.ellipse(x, y + w * tall * 0.72, w * 0.45, w * 0.26 * tall, 0, Math.PI, TAU);
            ctx.fill();
            ctx.fillStyle = ink;
            return;
        }
    }
}

function arc(ctx, x, y, radius, from, to) {
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.stroke();
}

function drawSpiral(ctx, x, y, size, turn) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const angle = turn + t * TAU * 1.6;
        const px = x + Math.cos(angle) * size * t;
        const py = y + Math.sin(angle) * size * t;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
}
