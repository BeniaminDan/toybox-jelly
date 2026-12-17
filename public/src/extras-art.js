import { TAU } from "./maths.js";

// What floats round a jelly, drawn upright in the room in a colour that shows on the scene:
// z's over a sleeper, stars over a dizzy one, a drop of sweat on one pulled hard.
export function drawExtras(ctx, jelly, mark, time) {
    drawSnore(ctx, jelly, mark, time);
    drawStars(ctx, jelly, mark, time);
    drawSweat(ctx, jelly, time);
}

function drawSnore(ctx, jelly, ink, time) {
    const sleep = (jelly.mood.sleep - 0.6) / 0.4;
    if (sleep <= 0) return;
    const r = jelly.radius;
    const { cx, cy } = jelly.body;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, r * 0.035);
    ctx.lineJoin = "round";
    for (let k = 0; k < 2; k++) {
        const t = (time * 0.45 + k * 0.5 + jelly.id * 0.37) % 1;
        const size = r * (0.1 + t * 0.08);
        const zx = cx + r * (0.35 + t * 0.3);
        const zy = cy - r * (0.55 + t * 0.55);
        ctx.globalAlpha = Math.sin(t * Math.PI) * sleep;
        ctx.beginPath();
        ctx.moveTo(zx - size / 2, zy - size / 2);
        ctx.lineTo(zx + size / 2, zy - size / 2);
        ctx.lineTo(zx - size / 2, zy + size / 2);
        ctx.lineTo(zx + size / 2, zy + size / 2);
        ctx.stroke();
    }
    ctx.restore();
}

// Little gold stars circling over a dizzy jelly's head.
function drawStars(ctx, jelly, ink, time) {
    if (jelly.mood.feeling !== "dizzy") return;
    const r = jelly.radius;
    const { cx, top } = jelly.body;
    ctx.save();
    ctx.fillStyle = "#ffd23f";
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, r * 0.02);
    ctx.lineJoin = "round";
    for (let k = 0; k < 3; k++) {
        const angle = time * 4 + (k * Math.PI * 2) / 3;
        const x = cx + Math.cos(angle) * r * 0.55;
        const y = top - r * 0.12 + Math.sin(angle) * r * 0.14;
        // Stars behind the head (the far side of the circle) are smaller.
        star(ctx, x, y, r * (0.08 + 0.04 * Math.sin(angle)));
    }
    ctx.restore();
}

function star(ctx, x, y, size) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const reach = i % 2 ? size * 0.4 : size;
        const angle = (i / 8) * TAU - Math.PI / 2;
        const px = x + Math.cos(angle) * reach;
        const py = y + Math.sin(angle) * reach;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

// A drop of sweat on the side of a jelly pulled hard.
function drawSweat(ctx, jelly, time) {
    if (jelly.mood.feeling !== "strained") return;
    const r = jelly.radius;
    const { cx, cy } = jelly.body;
    const x = cx + r * 0.55;
    const y = cy - r * 0.45 + Math.sin(time * 9) * r * 0.03;
    const size = r * 0.11;
    ctx.save();
    ctx.fillStyle = "#8fd3ff";
    ctx.strokeStyle = "rgba(20,60,100,0.6)";
    ctx.lineWidth = Math.max(1, r * 0.025);
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.6);
    ctx.quadraticCurveTo(x + size, y, x, y + size);
    ctx.quadraticCurveTo(x - size, y, x, y - size * 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}
