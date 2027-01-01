// The soundtrack, composed and synthesised here: no recordings, so nothing to
// license and nothing to download. A piece is fitted to the clip. Its last bar
// line falls on the arrival, where the closing chord meets the drive report.
import { RATE } from './aac.js';

const TAU = Math.PI * 2;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// Chords are MIDI notes, tonic first. `steps` are sixteenths.
export const TRACKS = {
    neon: {
        name: { zh: '午夜电波', en: 'Midnight Signal' }, hint: { zh: '合成器浪潮', en: 'Synthwave' }, bpm: 104,
        chords: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]],
    },
    terrain: {
        name: { zh: '越过山脊', en: 'Over the Ridge' }, hint: { zh: '史诗弦乐', en: 'Cinematic strings' }, bpm: 84,
        chords: [[38, 57, 62, 65], [46, 58, 62, 65], [41, 57, 60, 65], [36, 55, 60, 64]],
    },
    speed: {
        name: { zh: '红线转速', en: 'Redline' }, hint: { zh: '电子节拍', en: 'Driving electronic' }, bpm: 126,
        chords: [[40, 55, 59, 64], [40, 55, 59, 62], [36, 55, 60, 64], [38, 54, 57, 62]],
    },
    light: {
        name: { zh: '长曝光', en: 'Long Exposure' }, hint: { zh: '空灵氛围', en: 'Ambient' }, bpm: 72,
        chords: [[48, 55, 59, 64, 67], [45, 55, 60, 64, 71], [41, 57, 60, 64, 67], [43, 57, 60, 62, 67]],
    },
    poster: {
        name: { zh: '留白', en: 'White Space' }, hint: { zh: '极简钢琴', en: 'Minimal piano' }, bpm: 92,
        chords: [[48, 55, 60, 64], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62]],
    },
    classic: {
        name: { zh: '周末公路', en: 'Weekend Road' }, hint: { zh: '轻快吉他', en: 'Easy guitar' }, bpm: 108,
        chords: [[43, 55, 59, 62, 67], [40, 55, 59, 64, 67], [36, 55, 60, 64, 67], [38, 57, 62, 66, 69]],
    },
};

/** Repeatable noise, so that the exported file equals what was heard. */
function noise(seed) {
    let s = seed | 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s / 2147483648; };
}

class Mix {
    constructor(seconds) {
        this.n = Math.ceil(seconds * RATE);
        const bus = () => [new Float32Array(this.n), new Float32Array(this.n)];
        this.music = bus(); this.drums = bus(); this.room = bus(); this.echo = bus();
        this.kicks = [];
        this.rnd = noise(7919);
    }

    /** Runs fn(i, t) → sample over a stretch and adds it to the buses. */
    add(t0, len, { bus = this.music, pan = 0, room = 0, echo = 0 }, fn) {
        const a = Math.round(t0 * RATE), n = Math.min(Math.round(len * RATE), this.n - a);
        const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
        const [L, R] = bus, [RL, RR] = this.room, [EL, ER] = this.echo;
        for (let i = 0; i < n; i++) {
            const k = a + i;
            if (k < 0) { fn(i, i / RATE); continue; }
            const s = fn(i, i / RATE), l = s * gl, r = s * gr;
            L[k] += l; R[k] += r;
            if (room) { RL[k] += l * room; RR[k] += r * room; }
            if (echo) { EL[k] += l * echo; ER[k] += r * echo; }
        }
    }

    /** Subtractive voice: band-limited saw or square through a low-pass filter. */
    synth(t, dur, midi, amp, o = {}) {
        const { wave = 'saw', attack = 0.005, release = 0.08, decay = 0, cut = 2000, sweep = 0, sweepTime = 0.15, q = 0.8, detune = 0 } = o;
        const f = hz(midi) * 2 ** (detune / 1200), dp = f / RATE, damp = 1 / q;
        let ph = Math.abs(this.rnd()), s1 = 0, s2 = 0, g = 0, a1 = 0, a2 = 0;
        const blep = p => (p < dp ? (p /= dp, p + p - p * p - 1) : p > 1 - dp ? (p = (p - 1) / dp, p * p + p + p + 1) : 0);
        this.add(t, dur + release, o, (i, x) => {
            ph += dp; if (ph >= 1) ph -= 1;
            let v = 2 * ph - 1 - blep(ph);
            if (wave === 'square') { const p2 = (ph + 0.5) % 1; v = (v - (2 * p2 - 1 - blep(p2))) * 0.8; }
            if (!(i & 15)) {
                const c = Math.min(16000, cut + sweep * Math.exp(-x / sweepTime) + (o.lfo ? o.lfo * Math.sin(x * 0.9 + midi) : 0));
                g = Math.tan(Math.PI * Math.max(40, c) / RATE); a1 = 1 / (1 + g * (g + damp)); a2 = g * a1;
            }
            const v3 = v - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + g * a2 * v3;
            s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
            const env = (x < attack ? x / attack : decay ? Math.exp(-(x - attack) / decay) : 1) * (x > dur ? Math.max(0, 1 - (x - dur) / release) : 1);
            return v2 * env * amp;
        });
    }

    /** Several detuned voices spread over the stereo field. */
    wide(t, dur, midi, amp, o) {
        for (const d of [-1, 0, 1]) this.synth(t, dur, midi, amp / 2, { ...o, detune: d * (o.spread || 9), pan: d * 0.7 });
    }

    sub(t, dur, midi, amp, o = {}) {
        const w = TAU * hz(midi);
        this.add(t, dur + 0.06, o, (i, x) => (Math.sin(w * x) + 0.25 * Math.sin(2 * w * x)) * amp * Math.min(1, x / 0.01) * Math.min(1, Math.max(0, (dur + 0.06 - x) / 0.06)));
    }

    /** Struck string: partials that die away faster the higher they are. */
    piano(t, midi, amp, o = {}) {
        const f = hz(midi), life = 2.6 * 2 ** ((60 - midi) / 18), P = [];
        for (let k = 1; k <= 9 && f * k < 9000; k++) {
            // Each partial is a decaying resonator, far cheaper than sin and exp.
            const w = TAU * f * k * Math.sqrt(1 + 0.0004 * k * k) / RATE, r = Math.exp(-(1 + 0.55 * (k - 1)) / life / RATE);
            const a = (1 / k ** 1.25) * (k === 7 ? 0.3 : 1);
            P.push([2 * r * Math.cos(w), r * r, 0, -a * Math.sin(w) / r]);
        }
        const len = Math.min(o.len || 9, life * 3);
        this.add(t, len, { pan: (midi - 64) / 45, room: 0.3, ...o }, (i, x) => {
            let v = 0;
            for (const p of P) { const y = p[0] * p[2] - p[1] * p[3]; p[3] = p[2]; p[2] = y; v += y; }
            return amp * (v * Math.min(1, x / 0.003) + (x < 0.03 ? this.rnd() * 0.12 * (1 - x / 0.03) : 0)) * Math.min(1, (len - x) / 0.1);
        });
    }

    /** Glassy bell (two-operator FM). */
    bell(t, midi, amp, o = {}) {
        const w = TAU * hz(midi), life = o.life || 1.6;
        this.add(t, life * 4, { room: 0.6, echo: 0.3, ...o }, (i, x) =>
            amp * Math.sin(w * x + 1.6 * Math.exp(-x / (life * 0.25)) * Math.sin(w * 3.5 * x)) * Math.exp(-x / life) * Math.min(1, x / 0.002));
    }

    /** Plucked string (Karplus–Strong). */
    pluck(t, midi, amp, o = {}) {
        const period = RATE / hz(midi) - 0.5, size = Math.floor(period), frac = period - size;
        const buf = new Float32Array(size + 1), bright = o.bright || 0.55;
        let prev = 0;
        for (let i = 0; i <= size; i++) { prev += bright * (this.rnd() - prev); buf[i] = prev; }
        let p = 0, last = 0, avg = 0;
        const loss = 0.5 ** (1 / (hz(midi) * (o.life || 0.9)));
        this.add(t, o.len || 3, { room: 0.18, ...o }, () => {
            const cur = buf[p], next = buf[(p + 1) % (size + 1)];
            const v = cur + (next - cur) * (1 - frac);
            avg = (v + last) / 2; last = v;
            buf[p] = avg * loss;
            p = (p + 1) % (size + 1);
            return v * amp * 1.9;
        });
    }

    kick(t, amp = 1, { deep = 48, len = 0.32, click = 0.25, duck = true } = {}) {
        if (duck) this.kicks.push(t);
        let ph = 0;
        this.add(t, len, { bus: this.drums, room: 0.03 }, (i, x) => {
            ph += TAU * (deep + 150 * Math.exp(-x / 0.028)) / RATE;
            return amp * (Math.sin(ph) * Math.exp(-x / (len * 0.42)) + (x < 0.004 ? this.rnd() * click : 0)) * Math.min(1, (len - x) / 0.03);
        });
    }

    /** Filtered noise burst: snare, clap, hats, shaker, crash. */
    hiss(t, len, amp, { low = 0, high = 0.5, decay = len / 4, attack = 0.001, ...o } = {}) {
        let a = 0, b = 0;
        this.add(t, len, { bus: this.drums, ...o }, (i, x) => {
            const n = this.rnd();
            a += high * (n - a); b += low * (a - b);
            return amp * (a - b) * Math.min(1, x / attack) * Math.exp(-x / decay) * Math.min(1, (len - x) / 0.01);
        });
    }
    snare(t, amp = 1, room = 0.35) {
        this.hiss(t, 0.3, amp * 0.9, { low: 0.12, high: 0.7, decay: 0.07, room });
        this.add(t, 0.16, { bus: this.drums, room: room / 2 }, (i, x) => amp * 0.45 * Math.sin(TAU * (185 * x + 2.2 * (1 - Math.exp(-x / 0.02)))) * Math.exp(-x / 0.05));
    }
    clap(t, amp = 1) { for (const d of [0, 0.011, 0.022]) this.hiss(t + d, d < 0.02 ? 0.012 : 0.25, amp * 0.8, { low: 0.15, high: 0.5, decay: d < 0.02 ? 0.006 : 0.06, room: 0.3 }); }
    hat(t, amp = 1, open = false) { this.hiss(t, open ? 0.22 : 0.06, amp * 0.5, { low: 0.75, high: 0.98, decay: open ? 0.07 : 0.016, pan: 0.25 }); }
    crash(t, amp = 1) { this.hiss(t, 3, amp * 0.4, { low: 0.55, high: 0.9, decay: 0.75, room: 0.4, pan: -0.2 }); }
    riser(t, len, amp = 1) {
        let a = 0;
        this.add(t, len, { bus: this.drums, room: 0.3 }, (i, x) => { const k = x / len; a += (0.02 + 0.5 * k * k) * (this.rnd() - a); return amp * 0.35 * a * k * k; });
    }
    /** Big skin drum for the mountains. */
    taiko(t, amp = 1, deep = 62) {
        let ph = 0;
        this.add(t, 1.1, { bus: this.drums, room: 0.45 }, (i, x) => {
            ph += TAU * (deep + 45 * Math.exp(-x / 0.05)) / RATE;
            return amp * (Math.sin(ph) * Math.exp(-x / 0.26) + (x < 0.05 ? this.rnd() * 0.16 * (1 - x / 0.05) : 0)) * Math.min(1, (1.1 - x) / 0.05);
        });
    }

    /** Echo, reverb, pumping, loudness and the final fade. */
    master(beat, { pump = 0, fade = 1.5, air = 0.5 }) {
        const n = this.n, [L, R] = this.music, [DL, DR] = this.drums, [EL, ER] = this.echo, [RL, RR] = this.room;
        // Ping-pong echo on dotted eighths.
        const d = Math.round(beat * 0.75 * RATE);
        for (let i = d; i < n; i++) {
            const l = EL[i - d] * 0.45, r = ER[i - d] * 0.45;
            EL[i] += r; ER[i] += l;
            L[i] += r; R[i] += l; RL[i] += r * 0.3; RR[i] += l * 0.3;
        }
        reverb(RL, 0); reverb(RR, 23);
        if (pump) {
            const k = this.kicks.sort((a, b) => a - b);
            let j = -1;
            for (let i = 0; i < n; i++) {
                const t = i / RATE;
                while (j + 1 < k.length && k[j + 1] <= t) j++;
                if (j < 0) continue;
                const g = 1 - pump * Math.exp(-(t - k[j]) / (beat * 0.28));
                L[i] *= g; R[i] *= g; RL[i] *= g; RR[i] *= g;
            }
        }
        // Mix down without rumble, then find the loudness of the busy parts.
        const block = Math.round(0.4 * RATE), levels = [];
        for (const [a, dr, rv] of [[L, DL, RL], [R, DR, RR]]) {
            let x1 = 0, y = 0, bass = 0, body = 0;
            for (let i = 0; i < n; i++) {
                const v = a[i] + dr[i] + rv[i];
                y = 0.9965 * (y + v - x1); x1 = v;
                // Small speakers: less bass, more above 900 Hz.
                bass += 0.0156 * (y - bass); body += 0.12 * (y - body);
                a[i] = y - 0.35 * bass + air * (y - body);
            }
        }
        for (let b = 0; b + block <= n; b += block) {
            let e = 0;
            for (let i = b; i < b + block; i++) e += L[i] * L[i] + R[i] * R[i];
            levels.push(Math.sqrt(e / block / 2));
        }
        levels.sort((a, b) => b - a);
        const loud = levels[Math.floor(levels.length * 0.2)] || 1, gain = 0.17 / Math.max(loud, 1e-4);
        const fadeN = Math.min(n, Math.round(fade * RATE));
        for (const ch of [L, R]) {
            for (let i = 0; i < n; i++) {
                const v = ch[i] * gain, m = Math.abs(v);
                // Linear up to 0.6, then a soft knee that never passes 0.88.
                const s = m < 0.6 ? v : Math.sign(v) * (0.6 + 0.28 * Math.tanh((m - 0.6) / 0.28));
                const left = n - 1 - i;
                ch[i] = s * Math.min(1, i / 200) * (left < fadeN ? Math.sin(left / fadeN * Math.PI / 2) ** 2 : 1);
            }
        }
        return [L, R];
    }
}

/** Schroeder reverb, in place; `skew` decorrelates left from right. */
function reverb(x, skew) {
    const n = x.length, y = new Float32Array(n);
    for (const len of [1557, 1617, 1491, 1422, 1277, 1356]) {
        const b = new Float32Array(len + skew);
        let p = 0, lp = 0;
        for (let i = 0; i < n; i++) {
            const o = b[p];
            lp = o * 0.72 + lp * 0.28;
            b[p] = x[i] + lp * 0.86;
            if (++p === b.length) p = 0;
            y[i] += o * 0.16;
        }
    }
    for (const len of [225, 556, 441, 341]) {
        const b = new Float32Array(len + skew);
        let p = 0;
        for (let i = 0; i < n; i++) { const o = b[p], v = y[i]; b[p] = v + o * 0.5; y[i] = o - v * 0.5; if (++p === b.length) p = 0; }
    }
    x.set(y);
}

// Each score plays one bar. c: {m mix, t bar start, b beat, s sixteenth, ch chord,
// i bar, left bars to go, level 0…3 how far the piece has built up}
const SCORES = {
    neon({ m, t, b, s, ch, i, left, level }) {
        for (const n of ch.slice(1)) m.wide(t, b * 4, n, level ? 0.055 : 0.1, { cut: 700 + 350 * level, lfo: 200, attack: 0.15, release: 0.3, room: 0.35 });
        if (level) for (let k = 0; k < 8; k++) m.synth(t + k * 2 * s, s * 1.5, ch[0] - (k % 2 ? 0 : 12), 0.3, { cut: 260, sweep: 900, sweepTime: 0.07, q: 1.3 });
        const arp = [1, 2, 3, 2, 1, 3, 2, 3];
        for (let k = 0; k < 16; k++) m.synth(t + k * s, s * 0.7, ch[arp[k % 8]] + (k % 4 === 3 ? 24 : 12), level ? 0.07 : 0.11, { wave: 'square', cut: 900 + 500 * level, sweep: 1600, decay: 0.12, pan: k % 2 ? 0.5 : -0.5, echo: 0.5 });
        if (level) { for (let k = 0; k < 4; k++) m.kick(t + k * b, 0.75); for (let k = 0; k < 8; k++) m.hat(t + k * 2 * s, k % 2 ? 0.35 : 0.18); }
        if (level > 1 || (level && left === 1)) { m.snare(t + b, 0.55, 0.6); m.snare(t + 3 * b, 0.55, 0.6); }
        if (level > 1) {
            const tune = [[[0, 3, 6], [6, 2, 4], [10, 3, 6]], [[0, 3, 4], [4, 2, 4], [8, 1, 8]], [[0, 3, 6], [6, 2, 4], [10, 3, 6]], [[0, 2, 8], [8, 3, 4], [12, 2, 4]]][i % 4];
            for (const [at, n, len] of tune) m.wide(t + at * s, len * s * 0.9, ch[n] + 12, 0.075, { cut: 2600, sweep: 1500, attack: 0.02, release: 0.15, room: 0.4, echo: 0.4, spread: 6 });
        }
    },
    terrain({ m, t, b, s, ch, i, left, level }) {
        for (const n of ch.slice(1)) m.wide(t, b * 4, n, level ? 0.07 : 0.1, { cut: 800 + 420 * level, lfo: 150, attack: 0.5, release: 0.7, room: 0.6, spread: 12 });
        m.wide(t, b * 4, ch[0], 0.1, { cut: 420, attack: 0.25, release: 0.5, room: 0.4, spread: 7 });
        if (level) for (let k = 0; k < 8; k++) m.wide(t + k * 2 * s, s * 0.9, ch[[1, 2, 3, 2, 1, 3, 2, 3][k]] + (level > 1 ? 12 : 0), k % 4 ? 0.06 : 0.09, { cut: 1500, sweep: 900, attack: 0.012, decay: 0.16, release: 0.1, room: 0.5 });
        if (level) { m.taiko(t, 0.8, 55); m.taiko(t + 2.5 * b, 0.45, 70); }
        if (level > 1) for (const [k, a] of [[1, 0.3], [1.5, 0.35], [3, 0.55], [3.5, 0.4], [3.75, 0.45]]) m.taiko(t + k * b, a, 78);
        if (level > 1 && i % 4 === 0) m.crash(t, 0.35);
        const tune = [[[0, 3, 2], [2, 2, 2]], [[0, 3, 3], [3, 2, 1]], [[0, 3, 2], [2, 1, 2]], [[0, 2, 4]]][i % 4];
        if (level) for (const [at, n, len] of tune) m.wide(t + at * b, len * b * 0.96, ch[n] + (level > 1 ? 12 : 0), 0.1, { cut: 1100, attack: 0.09, release: 0.35, room: 0.7, spread: 5 });
        if (left === 1) for (let k = 0; k < 8; k++) m.taiko(t + 2 * b + k * s, 0.2 + k * 0.06, 84);
    },
    speed({ m, t, b, s, ch, i, left, level }) {
        const root = ch[0] - (ch[0] < 40 ? 0 : 12);
        for (let k = 0; k < 4; k++) m.kick(t + k * b, level ? 0.9 : 0.55, { deep: 50, len: 0.26 });
        for (let k = 0; k < 16; k++) {
            if (k % 4) m.synth(t + k * s, s * 0.8, root + (k % 8 === 6 ? 12 : 0), 0.34, { cut: 220 + 130 * level, sweep: 1000, sweepTime: 0.05, q: 1.8 });
            if (level) m.hat(t + k * s, k % 4 === 2 ? 0.45 : 0.2, k % 4 === 2);
        }
        const acid = [0, 0, 12, 0, 3, 0, 12, 10, 0, 7, 0, 12, 0, 3, 7, 10];
        const open = 500 + 900 * level + 450 * (i % 4);
        for (let k = 0; k < 16; k++) if (level || k % 2 === 0) m.synth(t + k * s, s * 0.6, 40 + 12 + acid[k], 0.085, { cut: open * 0.5, sweep: open, sweepTime: 0.06, q: 5, decay: 0.14, pan: 0.3 * Math.sin(k), echo: 0.35 });
        if (level) { m.clap(t + b, 0.6); m.clap(t + 3 * b, 0.6); }
        if (level > 1) for (const k of [0, 3, 6, 10, 13]) for (const n of ch.slice(1)) m.wide(t + k * s, s * 1.3, n + 12, 0.055, { cut: 1800, sweep: 2600, decay: 0.14, room: 0.4, echo: 0.25 });
        if (left === 1) for (let k = 0; k < 8; k++) m.snare(t + 2 * b + k * s, 0.15 + k * 0.045, 0.2);
    },
    light({ m, t, b, s, ch, i, level }) {
        for (const n of ch.slice(1)) m.wide(t, b * 4, n, 0.05, { cut: 520 + 160 * level, lfo: 180, attack: 1.1, release: 1.4, room: 0.8, spread: 8 });
        m.sub(t, b * 4, ch[0] - 12, 0.16, { room: 0.1 });
        const fall = [[0, 4], [3, 3], [6, 2], [10, 4], [13, 1]], rise = [[0, 1], [4, 2], [7, 3], [10, 4], [14, 3]];
        for (const [k, n] of (i % 2 ? rise : fall).slice(0, 3 + level)) m.bell(t + k * s, ch[n] + 24, 0.07, { pan: Math.sin(k * 2 + i) * 0.7, echo: 0.6, life: 1.8 });
        if (level > 1) for (let k = 2; k < 16; k += 4) m.bell(t + k * s, ch[1 + (k >> 2) % 4] + 36, 0.02, { pan: k % 8 === 2 ? 0.8 : -0.8, life: 0.7 });
        if (level) m.kick(t, 0.35, { deep: 42, len: 0.5, click: 0, duck: false });
    },
    poster({ m, t, b, s, ch, i, left, level }) {
        m.piano(t, ch[0] - 12, 0.2); m.piano(t, ch[0], 0.13);
        const arp = [1, 2, 3, 2, 1, 3, 2, 3];
        for (let k = 0; k < 8; k++) m.piano(t + k * 2 * s + (k % 2 ? 0.008 : 0), ch[arp[k]] + (level > 1 && k % 4 === 3 ? 12 : 0), k ? 0.1 : 0.13, { len: 2.5 });
        const tune = [[[0, 3], [6, 2], [12, 3]], [[0, 2], [8, 3]], [[0, 3], [6, 2], [10, 1]], [[0, 2], [8, 1], [12, 2]]][i % 4];
        if (level) for (const [at, n] of tune) m.piano(t + at * s, ch[n] + 12, 0.19, { room: 0.45 });
        if (level > 1) { for (const n of ch.slice(1)) m.wide(t, b * 4, n, 0.03, { cut: 700, attack: 0.6, release: 0.8, room: 0.6 }); m.sub(t, b * 3.8, ch[0] - 12, 0.1); }
        if (left === 1) m.piano(t + 14 * s, ch[2] + 24, 0.1);
    },
    classic({ m, t, b, s, ch, i, left, level }) {
        m.pluck(t, ch[0], 0.24, { life: 1.1 }); m.pluck(t + 2 * b, ch[0] + (level ? 7 : 12), 0.19, { life: 0.9 });
        const pick = [1, 3, 2, 4, 2, 3, 1, 4];
        for (let k = 0; k < 8; k++) m.pluck(t + k * 2 * s + (k % 2 ? 0.012 : 0), ch[pick[k]], k % 2 ? 0.14 : 0.18, { pan: -0.35 + (k % 2) * 0.1, life: 0.6, len: 1.8 });
        if (level) for (const [k, a] of [[0, 0.1], [6, 0.08], [10, 0.09], [14, 0.07]]) ch.slice(1).forEach((n, j) => m.pluck(t + k * s + (k % 4 ? 4 - j : j) * 0.011, n, a, { pan: 0.45, bright: 0.75, life: 0.45, len: 1.2 }));
        if (level) { m.kick(t, 0.5, { len: 0.22, duck: false }); m.kick(t + 2.5 * b, 0.35, { len: 0.22, duck: false }); m.clap(t + b, 0.22); m.clap(t + 3 * b, 0.22); }
        for (let k = 0; k < 16; k++) if (level) m.hiss(t + k * s, 0.07, k % 4 === 2 ? 0.16 : 0.08, { low: 0.5, high: 0.9, attack: 0.012, decay: 0.02, pan: 0.5 });
        const tune = [[[0, 4], [3, 3], [6, 4], [10, 3], [12, 2]], [[0, 3], [6, 4], [8, 3]], [[0, 4], [3, 3], [6, 2], [10, 3], [12, 4]], [[0, 3], [4, 2], [8, 3], [12, 4]]][i % 4];
        if (level > 1) for (const [at, n] of tune) m.bell(t + at * s, ch[n] + 12, 0.06, { life: 0.5, room: 0.3, pan: 0.15 });
        if (left === 1) m.riser(t + 2 * b, 2 * b, 0.35);
    },
};

// The chord that lands on the arrival and rings through the report.
const ENDINGS = {
    neon(m, t, b, ch, len) {
        m.crash(t, 0.9); m.kick(t, 1, { len: 0.6, duck: false }); m.sub(t, len, ch[0] - 12, 0.25);
        for (const n of ch.slice(1)) m.wide(t, len, n, 0.09, { cut: 900, sweep: 2600, sweepTime: 1, attack: 0.01, release: 0.3, room: 0.5 });
        for (let k = 0; k * b / 2 < len; k++) m.synth(t + k * b / 2, 0.1, ch[1 + k % 3] + 24, 0.06 * 0.85 ** k, { wave: 'square', cut: 2200, decay: 0.15, echo: 0.6 });
    },
    terrain(m, t, b, ch, len) {
        m.taiko(t, 1.2, 48); m.taiko(t + 0.02, 0.7, 70); m.crash(t, 0.8);
        for (const n of [ch[0] - 12, ch[0], ...ch.slice(1), ch[1] + 12, ch[3] + 12]) m.wide(t, len, n, 0.085, { cut: 1700, attack: 0.03, release: 0.4, room: 0.7, spread: 10 });
    },
    speed(m, t, b, ch, len) {
        m.kick(t, 1.1, { len: 0.7, duck: false }); m.crash(t, 1); m.sub(t, Math.min(len, 2 * b), ch[0] - 12, 0.35);
        for (const n of ch.slice(1)) m.wide(t, len, n + 12, 0.07, { cut: 300, sweep: 5000, sweepTime: 0.7, attack: 0.004, release: 0.3, room: 0.6, echo: 0.4 });
    },
    light(m, t, b, ch, len) {
        m.sub(t, len, ch[0] - 12, 0.2);
        for (const n of ch.slice(1)) m.wide(t, len, n, 0.06, { cut: 900, attack: 0.3, release: 0.5, room: 0.9 });
        ch.slice(1).forEach((n, k) => m.bell(t + k * b / 4, n + 24, 0.1, { life: 2.6, pan: k * 0.4 - 0.6 }));
    },
    poster(m, t, b, ch) {
        [ch[0] - 12, ch[0], ch[1], ch[2], ch[3], ch[2] + 12].forEach((n, k) => m.piano(t + k * 0.035, n, 0.19, { room: 0.5 }));
        m.piano(t + 2 * b, ch[3] + 12, 0.1, { room: 0.6 }); m.piano(t + 3 * b, ch[2] + 24, 0.08, { room: 0.6 });
    },
    classic(m, t, b, ch) {
        m.kick(t, 0.6, { duck: false }); m.crash(t, 0.3);
        ch.forEach((n, k) => m.pluck(t + k * 0.03, n, 0.26, { life: 1.8, len: 5, room: 0.35 }));
        m.bell(t, ch[4] + 12, 0.08, { life: 1.2 }); m.bell(t + b, ch[3] + 12, 0.05, { life: 1.2 }); m.bell(t + 2 * b, ch[4] + 24, 0.05, { life: 1.6 });
    },
};

/**
 * @param {string} id        key of TRACKS
 * @param {number} duration  whole length in seconds
 * @param {number} arrival   when the drive ends and the report appears
 * @returns {[Float32Array, Float32Array]} stereo samples at RATE
 */
export function renderMusic(id, duration, arrival) {
    const track = TRACKS[id], m = new Mix(duration);
    // Stretch the tempo a little so that whole bars fill the time to arrival.
    const bars = Math.max(2, Math.round(arrival * track.bpm / 240)), bar = arrival / bars, b = bar / 4;
    for (let i = 0; i < bars; i++) {
        const left = bars - i, f = i / bars;
        // Quiet start, fuller after a fifth, everything from the middle on.
        // In long pieces every fourth phrase drops back to let it breathe.
        const rest = bars > 20 && f > 0.5 && f < 0.85 && (i >> 2) % 4 === 3;
        const level = i < Math.min(4, Math.max(1, Math.round(bars * 0.2))) ? 0 : f < 0.45 || rest ? 1 : 2;
        SCORES[id]({ m, t: i * bar, b, s: b / 4, ch: track.chords[(4 - left % 4) % 4], i, left, level });
    }
    if (bars > 3 && !['light', 'poster', 'classic'].includes(id)) m.riser(arrival - bar, bar, 0.8);
    const tail = duration - arrival;
    if (tail > 0.05) ENDINGS[id](m, arrival, b, track.chords[0], tail);
    return m.master(b, { pump: { neon: 0.45, speed: 0.6 }[id] || 0, air: { neon: 1.4, speed: 1.3, terrain: 1.3, poster: 0.8 }[id] || 0.2, fade: Math.min(2, Math.max(0.4, tail * 0.5)) });
}
