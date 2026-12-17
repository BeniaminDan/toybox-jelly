import { JellySound } from "./sound.js";

const LAND = 150; // px/s change in speed in one frame that makes a bloop
const HARD = 1300; // and that's as loud as it gets
const GAP = 0.12; // seconds between one jelly's bloops, so a settling pile doesn't buzz
const WHEE = 1.2; // seconds between one jelly's wheees

// Listens to what the jellies do each frame and plays the matching sound. It listens even
// with the sound off, so turning it on doesn't play old news.
export function listen(sound, jellies, width, time) {
    for (const jelly of jellies) {
        const heard = (jelly.heard ??= { feeling: jelly.mood.feeling, bloop: 0, whee: -WHEE });
        const note = JellySound.note(jelly.colourIndex, jelly.size);
        const pan = (jelly.body.cx / width) * 2 - 1;
        const feeling = jelly.mood.feeling;
        if (jelly.slipped) {
            sound.boing(note * 1.5, pan);
            jelly.slipped = false;
        }
        if (feeling !== heard.feeling) {
            if (feeling === "giggling") sound.giggle(note, pan);
            else if (feeling === "dizzy") sound.boing(note, pan);
            else if (feeling === "strained") sound.squelch(0.5, pan);
            else if (feeling === "flying" && time - heard.whee > WHEE && jelly.body.speedY < 0) {
                sound.whee(note, pan);
                heard.whee = time;
            }
            heard.feeling = feeling;
        }
        const bump = jelly.body.bump;
        if (bump > LAND && time - heard.bloop > GAP) {
            sound.bloop(note, Math.min(1, (bump - LAND) / (HARD - LAND)), pan);
            heard.bloop = time;
        }
    }
}
