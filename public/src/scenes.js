import { shelfRoom, jarRoom } from "./rooms.js";
import { paintNight, paintKitchen, paintSketch } from "./backdrops.js";
import { paintJarBack, paintJarFront } from "./jar-art.js";

const CANDY = ["#ff6f91", "#ffb547", "#ffd84d", "#6fd08c", "#4fc3e8", "#9b8cff", "#ff8a5c", "#f58fd6"];
const PENCILS = ["#e8505b", "#f4a259", "#f2c94c", "#5bb381", "#3fa7d6", "#8e6fd8", "#ee7cb4"];

// Where the jellies live. Each look lays out its room for a screen size, paints what's behind
// the jellies once, and can paint something in front of them (the jar's glass).
export const SCENES = {
    night: {
        mark: "#f6ecff", // what floats round the jellies (z's, stars) is drawn in this
        label: "Night",
        finish: "glossy", // how the jellies are drawn when this look is picked
        colours: CANDY,
        shadow: { colour: "rgba(8,2,14,0.55)", tinted: true }, // tinted: their colour shines through onto it
        room: shelfRoom,
        paintBack: paintNight,
    },
    kitchen: {
        mark: "#6b4f3a",
        label: "Kitchen",
        finish: "glossy",
        colours: CANDY,
        shadow: { colour: "rgba(110,70,30,0.28)", tinted: true },
        room: shelfRoom,
        paintBack: paintKitchen,
    },
    jar: {
        mark: "#6b4f3a",
        label: "Jar",
        finish: "glossy",
        colours: CANDY,
        shadow: { colour: "rgba(90,55,25,0.25)", tinted: true },
        room: jarRoom,
        paintBack: paintJarBack,
        paintFront: paintJarFront,
    },
    sketch: {
        mark: "#3b3742",
        label: "Paper",
        finish: "pencil",
        colours: PENCILS,
        shadow: { colour: "rgba(59,55,66,0.22)", tinted: false },
        room: shelfRoom,
        paintBack: paintSketch,
    },
};

export const SCENE_NAMES = Object.keys(SCENES);
