import { createToybar, registerControl } from "../vendor/toybar/index.js";
import { menuHeading } from "./menu-heading.js";
import { SCENES, SCENE_NAMES } from "./scenes.js";

registerControl("heading", menuHeading);

const HELP = [
    "Tap an empty spot to drop in a jelly.",
    "Drag a jelly to carry it, and let go while moving to throw it.",
    "Hold one with two fingers to stretch it (with a mouse, hold Shift and drag). Tap one to poke it.",
    "Jump makes everyone hop. Leave them alone for a while and they nod off.",
    "Look picks the place and how the jellies are drawn.",
    "Work through the things to try one by one.",
];

const items = () => [
    {
        type: "choice",
        id: "feel",
        value: "wobbly",
        options: [
            { value: "bouncy", label: "Bouncy" },
            { value: "wobbly", label: "Wobbly" },
            { value: "firm", label: "Firm" },
        ],
    },
    { type: "action", id: "jump", label: "Jump", key: "j" },
    { type: "action", id: "clear", label: "Clear" },
    { type: "sep" },
    {
        type: "menu",
        label: "Look",
        items: [
            { type: "heading", label: "Place" },
            {
                type: "choice",
                id: "look",
                value: "night",
                options: SCENE_NAMES.map((value) => ({ value, label: SCENES[value].label })),
            },
            { type: "heading", label: "Jellies" },
            {
                type: "choice",
                id: "style",
                value: "glossy",
                options: [
                    { value: "glossy", label: "Glossy" },
                    { value: "flat", label: "Flat" },
                    { value: "pencil", label: "Pencil" },
                ],
            },
        ],
    },
    { type: "readout", id: "goal", value: "", variant: "tag", remember: false },
    { type: "readout", id: "count", value: "", variant: "tag", remember: false },
];

// The toolbar and what each control does.
export function makeBar(toy, host) {
    const bar = createToybar(host, {
        name: "Jelly",
        hint: "Tap to **drop a jelly**",
        help: HELP,
        backdrop: toy.canvas,
        remember: true,
        readAddress: true,
        system: ["home", "sound", "help", "fullscreen", "share"],
        items: items(),
    });
    bar.on("feel", (feel) => toy.setFeel(feel));
    bar.on("look", () => toy.setLook());
    bar.on("jump", () => toy.shelf.jump());
    bar.on("clear", () => toy.askToClear());
    bar.on("sound", (on) => toy.sound.set(on));
    document.fonts.ready.then(() => document.documentElement.classList.add("font-ready"));
    return bar;
}
