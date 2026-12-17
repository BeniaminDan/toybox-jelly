export const TAU = Math.PI * 2;

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// Moves `value` towards `target`, quicker the larger `rate` is, the same however long the frame.
export const approach = (value, target, rate, seconds) => target + (value - target) * Math.exp(-rate * seconds);

// The same numbers every time for the same seed, so tests can check what happens.
export function seeded(seed) {
    let state = seed >>> 0 || 1;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const pick = (list, random) => list[Math.floor(random() * list.length)];
