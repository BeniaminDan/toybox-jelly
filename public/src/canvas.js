// How many canvas pixels per screen pixel. Starts as sharp as the screen allows (up to 2) and
// can be lowered when a phone struggles to keep up.
export let RATIO = Math.min(2, globalThis.devicePixelRatio || 1);

export function lowerRatio() {
    if (RATIO <= 1) return false;
    RATIO = Math.max(1, RATIO - 0.25);
    return true;
}

// A canvas off the page for things painted once, at the same sharpness as the toy.
export function offscreen(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * RATIO));
    canvas.height = Math.max(1, Math.round(height * RATIO));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    return { canvas, ctx };
}
