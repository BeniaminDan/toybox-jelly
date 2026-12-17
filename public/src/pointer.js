// Turns pointer events on the canvas into press, drag and release, each with a place in screen
// pixels and the pointer's id, so several fingers can each hold a jelly. A mouse that moves
// without pressing is reported too, for the jellies to watch.
export class Pointer {
    constructor(canvas, { press, drag, release, hover }) {
        const down = new Set();
        const place = (event) => {
            const box = canvas.getBoundingClientRect();
            return {
                x: event.clientX - box.left,
                y: event.clientY - box.top,
                id: event.pointerId,
                mouse: event.pointerType === "mouse",
                shift: event.shiftKey,
            };
        };

        canvas.addEventListener("pointerdown", (event) => {
            down.add(event.pointerId);
            press(place(event));
            try {
                canvas.setPointerCapture(event.pointerId);
            } catch {
                // Fine without: the pointer just stops being tracked outside the canvas.
            }
        });
        canvas.addEventListener("pointermove", (event) => {
            if (down.has(event.pointerId)) drag(place(event));
            else if (event.pointerType === "mouse") hover(place(event));
        });
        const end = (cancelled) => (event) => {
            if (!down.delete(event.pointerId)) return;
            release(place(event), cancelled);
        };
        canvas.addEventListener("pointerup", end(false));
        canvas.addEventListener("pointercancel", end(true));
        // If the browser takes the pointer away without an up, the jelly mustn't stay held.
        canvas.addEventListener("lostpointercapture", end(true));
        canvas.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hover(null));
    }
}
