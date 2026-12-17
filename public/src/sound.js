const QUIET = 0.0001; // fades go down to this, never to 0, which audio ramps can't reach
const MOST_SOUNDS = 12; // playing at once
const LEVEL = 0.8;
// A calm scale (major pentatonic on C), so any jellies landing together sound like a tune.
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0];

const range = (low, high) => low + Math.random() * (high - low);

// The jellies' sounds, all made here, no recordings: bloops when they land, each colour on its
// own note, a squelch when squeezed, giggles when poked, a boing when dazed and a pop as one appears.
export class JellySound {
    #audio = null;
    #master = null;
    #noise = null;
    #playing = 0;
    on = false;

    set(on) {
        this.on = on;
        if (on) this.wake();
        else this.#master?.gain.setTargetAtTime(QUIET, this.#audio.currentTime, 0.15);
    }

    // Browsers only start audio after a tap, so every tap tries to wake it up.
    wake() {
        if (!this.on) return;
        try {
            if (!this.#audio) this.#build();
            this.#audio.resume();
            this.#master.gain.setTargetAtTime(LEVEL, this.#audio.currentTime, 0.1);
        } catch {
            this.#audio = null; // no audio here: the toy works silently
        }
    }

    #build() {
        const audio = (this.#audio = new AudioContext());
        const limiter = audio.createDynamicsCompressor();
        // Only the loudest moments are held back, when a whole pile lands at once.
        limiter.threshold.value = -8;
        limiter.knee.value = 6;
        limiter.ratio.value = 12;
        this.#master = audio.createGain();
        this.#master.gain.value = QUIET;
        this.#master.connect(limiter).connect(audio.destination);
        const length = audio.sampleRate;
        this.#noise = audio.createBuffer(1, length, audio.sampleRate);
        const data = this.#noise.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }

    // The note for a jelly: its colour picks the step of the scale, its size the octave.
    static note(step, size) {
        const octave = size > 1.12 ? 0.5 : size < 0.9 ? 2 : 1;
        return SCALE[step % SCALE.length] * octave;
    }

    // A soft round bloop: the note drops a little as the jelly squashes, louder for a harder landing.
    bloop(note, strength, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const length = 0.16 + strength * 0.14;
        const tone = this.#tone("sine", now, length);
        tone.frequency.setValueAtTime(note * 1.45, now);
        tone.frequency.exponentialRampToValueAtTime(note, now + 0.05);
        tone.frequency.exponentialRampToValueAtTime(note * 0.92, now + length);
        this.#out(tone, now, 0.004, length, 0.1 + strength * 0.22, pan);
        if (strength > 0.45) this.squelch(strength * 0.6, pan, 0.08);
    }

    // Wet noise closing down, like jelly squeezed through fingers.
    squelch(strength, pan, seconds = 0.18) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const filter = this.#audio.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 3;
        filter.frequency.setValueAtTime(range(1400, 2000), now);
        filter.frequency.exponentialRampToValueAtTime(range(300, 450), now + seconds);
        this.#out(this.#noiseFor(now, seconds).connect(filter), now, 0.01, seconds, 0.25 + strength * 0.35, pan);
    }

    // A tiny pop as a new jelly appears.
    pop(note, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const tone = this.#tone("sine", now, 0.09);
        tone.frequency.setValueAtTime(note * 1.5, now);
        tone.frequency.exponentialRampToValueAtTime(note * 3, now + 0.07);
        this.#out(tone, now, 0.003, 0.09, 0.14, pan);
    }

    // Three or four little "he" sounds, each a bit lower, quick and bright.
    giggle(note, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const count = 3 + Math.floor(Math.random() * 2);
        const top = note * range(2.6, 3.2);
        for (let k = 0; k < count; k++) {
            const at = now + k * range(0.085, 0.11);
            const tone = this.#tone("triangle", at, 0.07);
            const pitch = top * (1 - k * 0.07);
            tone.frequency.setValueAtTime(pitch * 1.12, at);
            tone.frequency.exponentialRampToValueAtTime(pitch * 0.9, at + 0.06);
            this.#out(tone, at, 0.008, 0.07, 0.13, pan);
        }
    }

    // A cartoon boing for a jelly knocked silly.
    boing(note, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const length = 0.6;
        const tone = this.#tone("sine", now, length);
        const base = note * 0.75;
        tone.frequency.setValueAtTime(base * 0.6, now);
        tone.frequency.exponentialRampToValueAtTime(base, now + 0.08);
        const wobble = this.#audio.createOscillator();
        wobble.frequency.value = 13;
        const depth = this.#audio.createGain();
        depth.gain.setValueAtTime(base * 0.18, now);
        depth.gain.exponentialRampToValueAtTime(base * 0.02, now + length);
        wobble.connect(depth).connect(tone.frequency);
        wobble.start(now);
        wobble.stop(now + length + 0.05);
        this.#out(tone, now, 0.01, length, 0.16, pan);
    }

    // A rising "wheee" for a jelly thrown high.
    whee(note, pan) {
        if (!this.#ready()) return;
        const now = this.#audio.currentTime;
        const length = 0.42;
        const tone = this.#tone("triangle", now, length);
        tone.frequency.setValueAtTime(note * 2, now);
        tone.frequency.exponentialRampToValueAtTime(note * 4.2, now + length);
        this.#out(tone, now, 0.04, length, 0.09, pan);
    }

    #ready() {
        return this.#audio && this.on && this.#playing < MOST_SOUNDS;
    }

    #tone(type, start, seconds) {
        const tone = this.#audio.createOscillator();
        tone.type = type;
        this.#count(tone, start, seconds);
        return tone;
    }

    #noiseFor(start, seconds) {
        const source = this.#audio.createBufferSource();
        source.buffer = this.#noise;
        source.loop = true;
        this.#count(source, start, seconds, Math.random() * 0.8);
        return source;
    }

    #count(source, start, seconds, offset = 0) {
        this.#playing++;
        source.onended = () => this.#playing--;
        source.start(start, offset);
        source.stop(start + seconds + 0.05);
    }

    // A source shaped by a quick rise and a fall to quiet, placed left or right.
    #out(source, start, rise, seconds, level, pan) {
        const gain = this.#audio.createGain();
        gain.gain.setValueAtTime(QUIET, start);
        gain.gain.linearRampToValueAtTime(level, start + rise);
        gain.gain.exponentialRampToValueAtTime(QUIET, start + seconds);
        const panner = this.#audio.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        source.connect(gain).connect(panner).connect(this.#master);
    }
}
