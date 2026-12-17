import { clamp } from "./maths.js";

const BAR_ROOM = 92; // px left free at the bottom for the toolbar

// Each look's room for a screen size: where the walls and floor are, how big the jellies are,
// and for the jar, where the glass stands.

// A plain room: the whole screen, with the floor a little above the toolbar.
export function shelfRoom(width, height) {
    const floor = height - clamp(height * 0.15, BAR_ROOM, 150);
    return {
        left: 0,
        right: width,
        floor,
        top: 0,
        size: jellySize(width, floor),
    };
}

// The jar stands on a table in the middle: tall on phones, wide on laptops. The room is the whole
// table, so jellies can sit beside the jar too and be lifted in over the rim.
export function jarRoom(width, height) {
    const table = height - clamp(height * 0.13, BAR_ROOM - 8, 130);
    // Room left beside the jar for a jelly or two, so none gets wedged between glass and screen edge.
    const beside = Math.max(width * 0.15, 80);
    const jarWidth = Math.min(width - beside * 2, Math.max(height * 0.62, width * 0.46), 760);
    const glass = clamp(jarWidth * 0.018, 5, 10);
    const left = (width - jarWidth) / 2 + glass;
    const right = (width + jarWidth) / 2 - glass;
    const jar = {
        left,
        right,
        floor: table - glass * 1.6,
        corner: jarWidth * 0.14,
        top: Math.max(56, height * 0.1),
        glass,
    };
    const size = clamp((right - left) * 0.082, 29, 54);
    return {
        left: 0,
        right: width,
        floor: table,
        top: 0,
        jar,
        size,
        start: { left, right, y: jar.top - size * 1.2 }, // the first jellies drop into the jar
    };
}

// The usual jelly radius for a room this big, px.
function jellySize(width, height) {
    return clamp(Math.min(width, height * 1.3) * 0.056, 29, 54);
}
