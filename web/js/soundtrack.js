// Plays the soundtrack alongside the map, and renders it for export.
import { RATE } from './aac.js';

function work(job) {
    const w = new Worker(new URL('./music-worker.js', import.meta.url), { type: 'module' });
    const result = new Promise((ok, fail) => {
        w.onmessage = ({ data }) => { w.terminate(); data.error ? fail(new Error(data.error)) : ok(data); };
        w.onerror = e => { w.terminate(); fail(new Error(e.message || 'music')); };
        w.postMessage(job);
    });
    return { result, cancel: () => w.terminate() };
}

/** AAC frames of a piece for the exported file. */
export const musicForExport = (id, duration, arrival) => work({ id, duration, arrival, encode: true });

export class Soundtrack {
    /** @param {() => void} onState called when sound becomes blocked or allowed */
    constructor(onState) {
        this.onState = onState;
        this.cache = new Map();
        this.level = 0.7;
        // Browsers keep a page silent until the first click or key press.
        const unlock = () => { if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {}); };
        for (const ev of ['pointerup', 'click', 'keydown']) addEventListener(ev, unlock, true);
    }

    get blocked() { return !!this.ctx && this.ctx.state !== 'running'; }

    set volume(v) {
        this.level = v;
        if (this.out) this.out.gain.value = v * v;
    }

    #open() {
        if (this.ctx) return;
        this.ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
        this.out = this.ctx.createGain();
        this.out.gain.value = this.level * this.level;
        this.out.connect(this.ctx.destination);
        this.ctx.onstatechange = () => this.onState();
        this.onState();
    }

    /**
     * Keeps the piece in step; call it on every frame while playing.
     * @returns {number|null} seconds into the piece as heard, null while silent
     */
    follow(id, duration, arrival, at) {
        const key = [id, duration.toFixed(2), arrival.toFixed(2)].join();
        this.#open();
        if (this.key !== key) {
            this.stop();
            this.key = key;
            if (!this.cache.has(key)) this.#render(key, id, duration, arrival);
        }
        const buffer = this.cache.get(key);
        if (!buffer || this.blocked) return null;
        if (this.node) {
            const heard = this.ctx.currentTime - this.zero;
            // A slow picture catches up with the sound; only a jump restarts it.
            if (Math.abs(heard - at) < 3) return heard;
            this.#silence();
        }
        const now = this.ctx.currentTime, node = this.ctx.createBufferSource(), fade = this.ctx.createGain();
        node.buffer = buffer;
        node.connect(fade).connect(this.out);
        fade.gain.setValueAtTime(0, now);
        fade.gain.linearRampToValueAtTime(1, now + (at > 0.1 ? 0.25 : 0.01));
        node.start(now, Math.min(at, buffer.duration));
        Object.assign(this, { node, fade, zero: now - at });
        return at;
    }

    #render(key, id, duration, arrival) {
        this.job?.cancel();
        const job = this.job = work({ id, duration, arrival });
        job.result.then(({ left, right }) => {
            const b = this.ctx.createBuffer(2, left.length, RATE);
            b.copyToChannel(left, 0); b.copyToChannel(right, 1);
            this.cache.set(key, b);
            // A minute of stereo takes 20 MB; keep only the last few.
            while (this.cache.size > 3) this.cache.delete(this.cache.keys().next().value);
        }, e => console.error('music', e));
    }

    #silence() {
        if (!this.node) return;
        const now = this.ctx.currentTime, g = this.fade.gain;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.08);
        this.node.stop(now + 0.1);
        this.node = null;
    }

    stop() { this.#silence(); this.key = null; }
}
