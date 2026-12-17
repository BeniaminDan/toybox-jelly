import { clamp } from "./maths.js";

// The glass jar, painted once for each screen size: the wall, table and back of the glass behind
// the jellies, and the shine and rim of the glass in front of them.

// The jar's outline: straight sides and rounded bottom corners, open at the top.
function jarPath(ctx, jar, grow = 0) {
    const { glass, corner } = jar;
    const left = jar.left - glass - grow;
    const right = jar.right + glass + grow;
    const bottom = jar.floor + glass * 1.6 + grow;
    const top = jar.top - grow;
    const round = corner + glass + grow;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom - round);
    ctx.arcTo(left, bottom, left + round, bottom, round);
    ctx.lineTo(right - round, bottom);
    ctx.arcTo(right, bottom, right, bottom - round, round);
    ctx.lineTo(right, top);
}

export function paintJarBack(ctx, width, height, room) {
    const { jar } = room;
    ctx.fillStyle = "#f1e2c8";
    ctx.fillRect(0, 0, width, room.floor);
    // Soft stripes of wallpaper.
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    const stripe = clamp(width / 18, 28, 54);
    for (let x = (width / 2) % (stripe * 2); x < width; x += stripe * 2) ctx.fillRect(x, 0, stripe, room.floor);
    // The table.
    ctx.fillStyle = "#c48f5e";
    ctx.fillRect(0, room.floor, width, height - room.floor);
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(0, room.floor, width, 1.5);
    // The jar's shadow on the wall and table, then the back of the glass.
    ctx.save();
    ctx.translate(jar.glass * 2.2, jar.glass * 1.2);
    jarPath(ctx, jar);
    ctx.fillStyle = "rgba(110,70,35,0.14)";
    ctx.fill();
    ctx.restore();
    jarPath(ctx, jar);
    const tint = ctx.createLinearGradient(jar.left, 0, jar.right, 0);
    tint.addColorStop(0, "rgba(255,255,255,0.32)");
    tint.addColorStop(0.5, "rgba(235,248,250,0.12)");
    tint.addColorStop(1, "rgba(255,255,255,0.26)");
    ctx.fillStyle = tint;
    ctx.fill();
}

export function paintJarFront(ctx, width, height, { jar }) {
    const { glass } = jar;
    ctx.lineJoin = "round";
    jarPath(ctx, jar);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = glass * 1.2;
    ctx.stroke();
    jarPath(ctx, jar, glass * 0.6);
    ctx.strokeStyle = "rgba(120,150,160,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Long reflections down the glass.
    const shineX = jar.left + (jar.right - jar.left) * 0.1;
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    ctx.beginPath();
    ctx.roundRect(shineX, jar.top + glass * 4, glass * 1.6, (jar.floor - jar.top) * 0.62, glass);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.roundRect(shineX + glass * 2.8, jar.top + glass * 6, glass * 0.7, (jar.floor - jar.top) * 0.4, glass);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.roundRect(
        jar.right - glass * 3.5,
        jar.top + (jar.floor - jar.top) * 0.5,
        glass,
        (jar.floor - jar.top) * 0.3,
        glass,
    );
    ctx.fill();
    // The thick rim at the mouth of the jar.
    const rim = glass * 2.6;
    ctx.fillStyle = "rgba(235,245,248,0.75)";
    ctx.strokeStyle = "rgba(120,150,160,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(jar.left - glass * 2.2, jar.top - rim, jar.right - jar.left + glass * 4.4, rim, rim / 2);
    ctx.fill();
    ctx.stroke();
}
