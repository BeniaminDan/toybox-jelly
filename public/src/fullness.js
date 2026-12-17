import { SIZES } from "./jelly.js";

const FILL = 0.3; // of the room's area that a full room's jellies take up
const MOST = 60; // jellies, even on the biggest screens, to stay smooth
const MEAN_AREA = SIZES.reduce((sum, size) => sum + size * size, 0) / SIZES.length; // of the usual jelly's

// A room is full once its jellies take up a share of it. Jellies keep their size when the screen
// changes, so it goes by how much room they take, not how many there are.
export function isFull(jellies, room) {
    return jellies.length >= MOST || taken(jellies) + usual(room) / 2 > space(room);
}

// The jellies to send away so the rest fit the room: the ones on top, never one being held.
export function tooMany(jellies, room) {
    let over = taken(jellies) - space(room);
    if (over <= 0 && jellies.length <= MOST) return [];
    const order = [...jellies].sort((a, b) => Math.sign(a.body.held) - Math.sign(b.body.held) || a.body.cy - b.body.cy);
    const going = [];
    for (const jelly of order) {
        if (over <= 0 && jellies.length - going.length <= MOST) break;
        going.push(jelly);
        over -= jelly.body.restArea;
    }
    return going;
}

function space({ left, right, top, floor }) {
    return (right - left) * (floor - top) * FILL;
}

// How much room a jelly of the usual size takes, px².
function usual(room) {
    return Math.PI * room.size ** 2 * MEAN_AREA;
}

function taken(jellies) {
    return jellies.reduce((sum, jelly) => sum + jelly.body.restArea, 0);
}
