// Small colour sums for the jellies' shades, worked out once per jelly, not every frame.

export function rgb(hex) {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a, b, t) {
    const [ar, ag, ab] = rgb(a);
    const [br, bg, bb] = rgb(b);
    const part = (x, y) => Math.round(x + (y - x) * t);
    return `#${((1 << 24) | (part(ar, br) << 16) | (part(ag, bg) << 8) | part(ab, bb)).toString(16).slice(1)}`;
}

export function rgba(hex, alpha) {
    const [r, g, b] = rgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
}

// Every shade a jelly of this colour is drawn with.
export function shades(colour) {
    return {
        base: colour,
        light: mix(colour, "#ffffff", 0.45),
        deep: mix(colour, "#2a0f2e", 0.28),
        glow: rgba(mix(colour, "#ffffff", 0.3), 0.32),
        ink: mix(colour, "#1d0c22", 0.82),
        cheek: rgba(mix(colour, "#ff3d6e", 0.55), 0.55),
        tongue: mix(colour, "#ff6f91", 0.6),
    };
}
