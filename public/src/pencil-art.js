import { traceOutline, enterJelly } from "./trace.js";
import { drawFace } from "./face-art.js";
import { RATIO } from "./canvas.js";
import { detail } from "./jelly-art.js";

const BOIL = 6; // times a second the pencil lines are drawn again, like a flip book
const HATCH = 9; // px between hatching strokes

const hatches = new Map(); // a pattern of coloured pencil strokes for each colour and sharpness, made once

// Coloured pencil: hatching in the jelly's colour, a wobbly outline in the look's line colour
// (graphite on paper, chalky on the night shelf) that shimmers a little, like hand-drawn cartoons.
export function drawPencil(ctx, jelly, time, line) {
    const { body } = jelly;
    const frame = detail.still ? 0 : Math.floor(time * BOIL) % jelly.jitter.length;
    const jitter = jelly.jitter[frame];
    const wobble = Math.max(0.8, jelly.radius * 0.025);

    traceOutline(ctx, body, jitter, wobble);
    const pattern = hatchFor(ctx, jelly.colour);
    pattern.setTransform(
        new DOMMatrix()
            .translate(body.cx, body.cy)
            .rotate((body.angle * 180) / Math.PI)
            .scale(1 / RATIO),
    );
    ctx.fillStyle = pattern;
    ctx.fill();

    ctx.strokeStyle = line;
    ctx.lineJoin = "round";
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    if (detail.full) {
        // A second, lighter line slightly off the first, the way a pencil goes over an edge twice.
        traceOutline(ctx, body, jelly.jitter[(frame + 1) % jelly.jitter.length], wobble * 1.6);
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    enterJelly(ctx, jelly);
    drawFace(ctx, jelly, line, time);
    ctx.restore();
}

function hatchFor(ctx, colour) {
    const key = `${colour} ${RATIO}`;
    let pattern = hatches.get(key);
    if (pattern) return pattern;
    const size = Math.round(HATCH * 4 * RATIO);
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const pen = tile.getContext("2d");
    // A light wash of the colour under the strokes, in the same tile so it's one fill.
    pen.fillStyle = colour;
    pen.globalAlpha = 0.22;
    pen.fillRect(0, 0, size, size);
    pen.strokeStyle = colour;
    pen.lineCap = "round";
    pen.lineWidth = 1.3 * RATIO;
    pen.globalAlpha = 0.75;
    // Strokes at a slant, a little uneven, wrapping so the tile repeats without a seam.
    const step = size / 4;
    const unevenness = [0, 1, -0.5, 0.6];
    for (let k = -4; k < 8; k++) {
        const along = k * step + unevenness[(k + 8) % 4] * RATIO;
        pen.beginPath();
        pen.moveTo(along, size);
        pen.lineTo(along + size, 0);
        pen.stroke();
    }
    pattern = ctx.createPattern(tile, "repeat");
    hatches.set(key, pattern);
    return pattern;
}
