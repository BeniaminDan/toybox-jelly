// How each feel behaves. Shape, area and edges are how hard the jelly pulls back into shape each
// physics step (240 a second), from 0 (not at all) to 1 (straight back); fade is how fast a
// wobble dies down, per second; friction is how much it grips the walls and stick how much it
// grips other jellies, from 0 to 1.
export const FEELS = {
    bouncy: { shape: 0.06, area: 0.9, edges: 0.4, fade: 0.5, friction: 0.25, stick: 0.2 },
    wobbly: { shape: 0.022, area: 0.7, edges: 0.25, fade: 1.6, friction: 0.45, stick: 0.35 },
    firm: { shape: 0.3, area: 0.9, edges: 0.6, fade: 6, friction: 0.5, stick: 0.45 },
};

export const FEEL_NAMES = Object.keys(FEELS);

// For people who'd rather less motion: wobbles die down a lot sooner.
export const gentle = (feel) => ({ ...feel, fade: feel.fade * 3 + 3 });
