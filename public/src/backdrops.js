import { clamp, seeded, TAU } from "./maths.js";

// What's behind the jellies in each look, painted once for each screen size.

export function paintNight(ctx, width, height, room) {
    const sky = ctx.createLinearGradient(0, 0, 0, room.floor);
    sky.addColorStop(0, "#1b1030");
    sky.addColorStop(1, "#2e1a43");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    // A warm lamp glow from above.
    const lamp = ctx.createRadialGradient(width / 2, -height * 0.1, 0, width / 2, -height * 0.1, height * 1.05);
    lamp.addColorStop(0, "rgba(255,190,140,0.32)");
    lamp.addColorStop(1, "rgba(255,190,140,0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, width, height);
    // The moon through a high window.
    const moonX = width * 0.8;
    const moonY = Math.max(90, room.floor * 0.2);
    const moonR = clamp(width * 0.035, 18, 40);
    const halo = ctx.createRadialGradient(moonX, moonY, moonR, moonX, moonY, moonR * 5);
    halo.addColorStop(0, "rgba(255,235,210,0.18)");
    halo.addColorStop(1, "rgba(255,235,210,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - moonR * 5, moonY - moonR * 5, moonR * 10, moonR * 10);
    ctx.fillStyle = "#fbe8cf";
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(220,190,160,0.35)";
    for (const [dx, dy, r] of [
        [-0.3, -0.2, 0.22],
        [0.25, 0.3, 0.16],
        [0.35, -0.3, 0.1],
    ]) {
        ctx.beginPath();
        ctx.arc(moonX + dx * moonR, moonY + dy * moonR, r * moonR, 0, TAU);
        ctx.fill();
    }
    // Dust in the light.
    const random = seeded(7);
    ctx.fillStyle = "rgba(255,225,200,0.35)";
    for (let i = 0; i < 60; i++) {
        const x = width / 2 + (random() - 0.5) * width * 0.9;
        const y = random() * room.floor * 0.85;
        ctx.globalAlpha = 0.2 + random() * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, 0.6 + random() * 1.3, 0, TAU);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The shelf: a lit top and a dark front.
    const lip = 10;
    ctx.fillStyle = "#5a3b5e";
    ctx.fillRect(0, room.floor, width, lip);
    ctx.fillStyle = "#3a2240";
    ctx.fillRect(0, room.floor + lip, width, height - room.floor);
    ctx.fillStyle = "rgba(255,220,200,0.16)";
    ctx.fillRect(0, room.floor, width, 1.5);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, room.floor + lip, width, 4);
}

export function paintKitchen(ctx, width, height, room) {
    ctx.fillStyle = "#f7efe0";
    ctx.fillRect(0, 0, width, room.floor);
    // Square tiles with soft grout lines.
    const tile = clamp(width / 14, 44, 72);
    ctx.strokeStyle = "#eadbc4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = (width / 2) % tile; x < width; x += tile) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, room.floor);
    }
    for (let y = room.floor - tile; y > -tile; y -= tile) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
    }
    ctx.stroke();
    paintWindow(ctx, width, room);
    // A wooden worktop.
    const lip = 12;
    ctx.fillStyle = "#e2b98a";
    ctx.fillRect(0, room.floor, width, lip);
    ctx.fillStyle = "#c79766";
    ctx.fillRect(0, room.floor + lip, width, height - room.floor);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(0, room.floor, width, 1.5);
    ctx.fillStyle = "rgba(90,50,20,0.18)";
    ctx.fillRect(0, room.floor + lip, width, 5);
    const random = seeded(3);
    ctx.strokeStyle = "rgba(120,75,35,0.16)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
        const y = room.floor + lip + 12 + random() * (height - room.floor - lip - 14);
        ctx.beginPath();
        ctx.moveTo(random() * width * 0.3, y);
        ctx.bezierCurveTo(width * 0.4, y + 3, width * 0.6, y - 3, width * (0.7 + random() * 0.3), y);
        ctx.stroke();
    }
}

// A window on the kitchen wall with a bit of sky, and the light it throws across the tiles.
function paintWindow(ctx, width, room) {
    const w = clamp(width * 0.2, 110, 230);
    const h = Math.min(w * 1.15, room.floor * 0.45);
    const x = width - w - Math.max(24, width * 0.08);
    const y = Math.max(70, room.floor * 0.12);
    ctx.fillStyle = "rgba(255,250,235,0.55)";
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - w * 0.6, room.floor);
    ctx.lineTo(x - w * 0.75, room.floor);
    ctx.fill();
    ctx.fillStyle = "#fffdf7";
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 10);
    ctx.fill();
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, "#9fd3ee");
    sky.addColorStop(1, "#d6eef6");
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (const [cx, cy, r] of [
        [0.3, 0.32, 0.1],
        [0.42, 0.28, 0.13],
        [0.55, 0.33, 0.09],
    ]) {
        ctx.beginPath();
        ctx.arc(x + w * cx, y + h * cy, w * r, 0, TAU);
        ctx.fill();
    }
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(x + w / 2 - 4, y, 8, h);
    ctx.fillRect(x, y + h / 2 - 4, w, 8);
    ctx.fillStyle = "#eadbc4";
    ctx.fillRect(x - 14, y + h + 8, w + 28, 8);
}

export function paintSketch(ctx, width, height, room) {
    ctx.fillStyle = "#f8f5ee";
    ctx.fillRect(0, 0, width, height);
    // Squared paper, like the site.
    const square = 24;
    ctx.strokeStyle = "rgba(120,150,190,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (width / 2) % square; x < width; x += square) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
    }
    for (let y = room.floor % square; y < height; y += square) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
    // A hand-drawn floor line, gone over twice, with light shading under it.
    const random = seeded(11);
    for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? "rgba(59,55,66,0.35)" : "rgba(59,55,66,0.8)";
        ctx.lineWidth = pass ? 1 : 1.8;
        ctx.beginPath();
        for (let x = -10; x <= width + 10; x += 18) {
            const y = room.floor + (random() - 0.5) * (pass ? 2.4 : 1.2) + 1;
            x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    ctx.strokeStyle = "rgba(59,55,66,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -height; x < width; x += 7) {
        ctx.moveTo(x, room.floor + 34);
        ctx.lineTo(x + 30, room.floor + 4);
    }
    ctx.stroke();
}
