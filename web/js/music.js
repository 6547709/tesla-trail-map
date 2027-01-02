// The soundtrack, composed and synthesised here: no recordings, so nothing to
// license and nothing to download. A piece is fitted to the clip. Its last bar
// line falls on the arrival, where the closing chord meets the drive report.
import { RATE } from './aac.js';

const TAU = Math.PI * 2;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// Chords are MIDI notes, tonic first. Every piece has a beat from the first bar
// and a drop; `pump` is how far the kick ducks the rest, `air` lifts the treble.
export const TRACKS = {
    neon: {
        name: { zh: '霓虹追击', en: 'Neon Pursuit' }, hint: { zh: '合成器狂飙', en: 'Outrun synth' }, bpm: 122, pump: 0.5, air: 1.3,
        chords: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]],
    },
    terrain: {
        name: { zh: '雷霆山脊', en: 'Thunder Ridge' }, hint: { zh: '史诗战鼓', en: 'Epic war drums' }, bpm: 132, pump: 0.3, air: 1.3,
        chords: [[38, 57, 62, 65], [46, 58, 62, 65], [41, 57, 60, 65], [36, 55, 60, 64]],
    },
    speed: {
        name: { zh: '红线转速', en: 'Redline' }, hint: { zh: '电子节拍', en: 'Driving electronic' }, bpm: 126, pump: 0.6, air: 1.3,
        chords: [[40, 55, 59, 64], [40, 55, 59, 62], [36, 55, 60, 64], [38, 54, 57, 62]],
    },
    light: {
        name: { zh: '光速穿越', en: 'Light Speed' }, hint: { zh: '高能 Trance', en: 'Uplifting trance' }, bpm: 138, pump: 0.6, air: 1,
        chords: [[47, 59, 62, 66], [43, 59, 62, 67], [50, 57, 62, 66], [45, 57, 61, 64]],
    },
    poster: {
        name: { zh: '黑白切分', en: 'Offbeat' }, hint: { zh: 'Tech House 律动', en: 'Tech house groove' }, bpm: 125, pump: 0.5, air: 1.2,
        chords: [[43, 58, 62, 65], [43, 58, 62, 67], [39, 58, 63, 67], [41, 57, 60, 65]],
    },
    classic: {
        name: { zh: '热浪公路', en: 'Heatwave Highway' }, hint: { zh: '钢琴浩室', en: 'Piano house' }, bpm: 124, pump: 0.5, air: 0.9,
        chords: [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 60, 65, 69]],
    },
    sunset: {
        name: { zh: '落日漂移', en: 'Sunset Drift' }, hint: { zh: '复古电音', en: 'Retro electro' }, bpm: 128, pump: 0.55, air: 1.1,
        chords: [[40, 55, 59, 64], [48, 55, 60, 64], [43, 55, 59, 62], [38, 57, 62, 66]],
    },
    lava: {
        name: { zh: '熔岩漂移', en: 'Magma Drift' }, hint: { zh: '重低音 Phonk', en: 'Heavy drift phonk' }, bpm: 144, pump: 0.45, air: 0.9,
        chords: [[42, 54, 57, 61], [42, 54, 57, 61], [38, 54, 57, 62], [40, 56, 59, 64]],
    },
    matrix: {
        name: { zh: '代码洪流', en: 'Code Torrent' }, hint: { zh: '鼓打贝斯', en: 'Drum and bass' }, bpm: 174, pump: 0.4, air: 1,
        chords: [[40, 55, 59, 64], [43, 55, 59, 62], [48, 55, 60, 64], [45, 57, 60, 64]],
    },
};

/** Whole bars that fill the time to arrival; the tempo stretches a little. */
const barLength = (id, arrival) => arrival / Math.max(2, Math.round(arrival * TRACKS[id].bpm / 240));

/** 1 on every beat, falling to 0 before the next: lets the picture pulse along. */
export function beatPulse(id, arrival, t) {
    const beat = barLength(id, arrival) / 4;
    if (t < 0) return 0;
    if (t >= arrival) return Math.exp(-(t - arrival) * 1.6);
    return Math.exp(-(t % beat) / beat * 3.2);
}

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

    /** Detuned stack for big chords and leads. */
    super(t, dur, midi, amp, o) {
        [[-14, -0.8], [-6, 0.5], [0, 0], [7, -0.5], [13, 0.8]].forEach(([d, pan]) => this.synth(t, dur, midi, amp * 0.42, { ...o, detune: d, pan }));
    }
    /** Overdriven gliding bass drum tone, the floor of phonk. */
    boom(t, dur, midi, amp, drive = 3) {
        const f = hz(midi);
        let ph = 0;
        this.add(t, dur, {}, (i, x) => {
            ph += TAU * f * (1 + 1.2 * Math.exp(-x / 0.025)) / RATE;
            return amp * Math.tanh(drive * Math.sin(ph)) * Math.exp(-x / (dur * 0.9)) * Math.min(1, x / 0.003, (dur - x) / 0.02);
        });
    }
    /** Pitched cowbell: two squares through a band-pass. */
    cowbell(t, midi, amp, o = {}) {
        const f = hz(midi), g = Math.tan(Math.PI * Math.min(9000, f * 2.2) / RATE), a1 = 1 / (1 + g * (g + 0.9)), a2 = g * a1;
        let p1 = 0, p2 = 0, s1 = 0, s2 = 0;
        this.add(t, 0.42, { room: 0.18, echo: 0.2, ...o }, (i, x) => {
            p1 = (p1 + f / RATE) % 1; p2 = (p2 + f * 1.502 / RATE) % 1;
            const v = Math.tanh(4 * Math.sin(TAU * p1)) + 0.7 * Math.tanh(4 * Math.sin(TAU * p2));
            const v3 = v - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + g * a2 * v3;
            s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
            return amp * Math.tanh(1.6 * v1) * (0.55 * Math.exp(-x / 0.03) + 0.45 * Math.exp(-x / 0.12)) * Math.min(1, x / 0.001, (0.42 - x) / 0.02);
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
    tom(t, amp, f, pan = 0) {
        let ph = 0;
        this.add(t, 0.3, { bus: this.drums, room: 0.25, pan }, (i, x) => { ph += TAU * f * (1 + 0.6 * Math.exp(-x / 0.03)) / RATE; return amp * Math.sin(ph) * Math.exp(-x / 0.09) * Math.min(1, (0.3 - x) / 0.02); });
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

// Tunes as [step, MIDI note, length in steps], one list per chord.
const TUNES = {
    neon: [[[0, 69, 3], [3, 72, 3], [6, 76, 4], [10, 74, 2], [12, 72, 4]], [[0, 72, 3], [3, 69, 3], [6, 77, 4], [10, 76, 2], [12, 72, 4]],
        [[0, 76, 3], [3, 79, 3], [6, 76, 4], [10, 74, 2], [12, 72, 4]], [[0, 74, 3], [3, 71, 3], [6, 79, 4], [10, 74, 2], [12, 71, 4]]],
    terrain: [[[0, 62, 4], [4, 65, 2], [6, 69, 10]], [[0, 74, 4], [4, 72, 4], [8, 70, 8]], [[0, 69, 4], [4, 72, 4], [8, 69, 8]], [[0, 67, 6], [6, 69, 2], [8, 64, 8]]],
    light: [[[0, 78, 6], [6, 76, 4], [10, 74, 6]], [[0, 74, 6], [6, 71, 4], [10, 74, 6]], [[0, 81, 6], [6, 78, 4], [10, 76, 6]], [[0, 76, 6], [6, 73, 4], [10, 69, 6]]],
    poster: [[[2, 67, 1], [5, 70, 1], [8, 67, 1], [11, 65, 1]], [[2, 67, 1], [5, 70, 1], [8, 74, 1], [13, 70, 1]], [[2, 67, 1], [5, 70, 1], [8, 75, 1], [11, 74, 1]], [[2, 69, 1], [5, 72, 1], [8, 69, 1], [14, 65, 1]]],
    classic: [[[0, 79, 3], [3, 76, 3], [6, 72, 2], [8, 76, 2], [10, 79, 5]], [[0, 79, 3], [3, 74, 3], [6, 71, 2], [8, 74, 2], [10, 79, 5]],
        [[0, 81, 3], [3, 76, 3], [6, 72, 2], [8, 76, 2], [10, 81, 5]], [[0, 81, 3], [3, 77, 3], [6, 72, 2], [8, 77, 2], [10, 81, 5]]],
    sunset: [[[0, 71, 4], [4, 76, 4], [8, 79, 6], [14, 78, 2]], [[0, 76, 6], [6, 74, 2], [8, 72, 8]], [[0, 74, 4], [4, 79, 4], [8, 83, 6], [14, 81, 2]], [[0, 81, 6], [6, 78, 2], [8, 74, 8]]],
    lava: [[[0, 66], [2, 66], [3, 69], [6, 68], [8, 66], [10, 64], [11, 66], [14, 61]], [[0, 66], [2, 66], [3, 69], [6, 73], [8, 71], [10, 69], [11, 68], [14, 69]],
        [[0, 66], [2, 66], [3, 69], [6, 71], [8, 69], [10, 66], [11, 64], [14, 62]], [[0, 64], [2, 64], [3, 68], [6, 71], [8, 68], [10, 64], [11, 66], [14, 68]]],
    matrix: [[[0, 76, 6], [6, 79, 6], [12, 83, 4]], [[0, 81, 6], [6, 79, 10]], [[0, 76, 6], [6, 79, 6], [12, 84, 4]], [[0, 83, 6], [6, 81, 10]]],
};

/** Kick, clap and hats of the four-on-the-floor pieces. */
function floor(m, { t, b, s, level, brk }, { kick = 0.95, clap = 0.6, open = 0.5, shuffle = 0.2 } = {}) {
    if (brk) return;
    for (let k = 0; k < 4; k++) m.kick(t + k * b, level ? kick : kick * 0.75, { deep: 50, len: 0.27 });
    for (let k = 0; k < 4; k++) m.hat(t + k * b + 2 * s, level ? open : open * 0.5, level > 0);
    if (level) { m.clap(t + b, clap); m.clap(t + 3 * b, clap); }
    if (level > 1) for (let k = 0; k < 16; k++) if (k % 4 !== 2) m.hat(t + k * s, shuffle * (k % 2 ? 0.7 : 1));
}

// Each score plays one bar. c: {m mix, t bar start, b beat, s sixteenth, ch chord,
// ci its place in the progression, i bar, left bars to go, level 0…2 how far the
// piece has built up, brk in the break before the drop, drop first bar after it}
const SCORES = {
    neon(c) {
        const { m, t, s, ch, ci, level, brk } = c;
        floor(m, c, { clap: 0 });
        if (!brk && level) for (const k of [4, 12]) m.snare(t + k * s, 0.75, 0.6);
        // Galloping bass: rest on the kick, three sixteenths after it.
        for (let k = 0; k < 16; k++) if (k % 4) m.synth(t + k * s, s * 0.75, ch[0] - 12 + (k % 8 === 7 ? 12 : 0), 0.36, { cut: 260 + 160 * level, sweep: 1300, sweepTime: 0.05, q: 1.5 });
        const arp = [1, 2, 3, 2, 1, 3, 2, 3];
        for (let k = 0; k < 16; k++) m.synth(t + k * s, s * 0.6, ch[arp[k % 8]] + (k % 4 === 3 ? 24 : 12), 0.075, { wave: 'square', cut: 1100 + 700 * level, sweep: 2200, decay: 0.1, pan: k % 2 ? 0.5 : -0.5, echo: 0.35 });
        if (level) for (const k of [0, 3, 6, 8, 11, 14]) for (const n of ch.slice(1)) m.wide(t + k * s, s * 1.6, n, 0.05, { cut: 900, sweep: 2600, decay: 0.16, room: 0.3 });
        if (level > 1 || brk) for (const [at, n, len] of TUNES.neon[ci]) m.super(t + at * s, len * s * 0.9, n, 0.14, { cut: 3200, sweep: 2500, attack: 0.008, release: 0.1, room: 0.3, echo: 0.25 });
    },
    terrain(c) {
        const { m, t, b, s, ch, ci, level, brk } = c;
        if (!brk) {
            for (let k = 0; k < 4; k++) m.kick(t + k * b, level ? 0.85 : 0.6, { deep: 46, len: 0.3 });
            // War drums: accents 3+3+3+3+2+2 against the straight kick.
            for (let k = 0; k < 16; k++) { const hit = [0, 3, 6, 9, 12, 14].includes(k); if (hit || level) m.taiko(t + k * s, hit ? 0.55 + 0.1 * level : 0.16, hit ? 66 : 92); }
            if (level) { m.snare(t + b, 0.55, 0.6); m.snare(t + 3 * b, 0.65, 0.6); }
            if (level > 1) for (let k = 2; k < 16; k += 4) m.hat(t + k * s, 0.4, true);
        }
        for (let k = 0; k < 16; k++) if (level || brk || k % 2 === 0) m.wide(t + k * s, s * 0.8, ch[[1, 2, 3, 2][k % 4]] + (k % 8 > 5 ? 12 : 0), k % 4 ? 0.09 : 0.14, { cut: 1700, sweep: 2200, attack: 0.006, decay: 0.1, release: 0.06, room: 0.35 });
        for (let k = 0; k < 8; k++) if (k % 4) m.synth(t + k * 2 * s, s * 1.6, ch[0] - (ch[0] > 40 ? 12 : 0), 0.3, { cut: 300, sweep: 900, sweepTime: 0.08, q: 1.2 });
        if (level && ci % 2 === 0) for (const n of [0, 7, 12]) m.super(t, b * 2.4, ch[0] + n - (ch[0] > 40 ? 12 : 0), 0.2, { cut: 350, sweep: 1900, sweepTime: 0.45, attack: 0.02, release: 0.3, room: 0.5 });
        if (level) for (const [at, n, len] of TUNES.terrain[ci]) { m.super(t + at * s, len * s * 0.95, n, 0.17, { cut: 1700, sweep: 1200, attack: 0.03, release: 0.15, room: 0.5 }); if (level > 1) m.wide(t + at * s, len * s * 0.95, n + 12, 0.1, { cut: 2600, attack: 0.03, release: 0.15, room: 0.5 }); }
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
    light(c) {
        const { m, t, b, s, ch, ci, level, brk } = c;
        floor(m, c, { open: 0.6 });
        const root = ch[0] - 12;
        if (!brk) for (let k = 0; k < 16; k++) if (k % 4) m.synth(t + k * s, s * 0.8, root, k % 4 === 2 ? 0.42 : 0.28, { cut: 300 + 120 * level, sweep: 900, sweepTime: 0.05, q: 1.4 });
        const gate = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1];
        if (level || brk) for (let k = 0; k < 16; k++) if (gate[k] || brk) for (const n of ch.slice(1)) m.wide(t + k * s, s * 0.7, n + 12, brk ? 0.05 : 0.065, { cut: brk ? 700 + k * 120 : 2600 + 900 * level, sweep: 1500, decay: 0.2, release: 0.04, room: 0.35 });
        for (let k = 0; k < 16; k++) m.synth(t + k * s, s * 0.5, ch[1 + [0, 2, 1, 2, 0, 1, 2, 1][k % 8]] + 24, 0.065, { wave: 'square', cut: 1500 + 900 * level, sweep: 2600, decay: 0.09, pan: Math.sin(k * 1.7) * 0.6, echo: 0.45 });
        if (level > 1 || brk) for (const [at, n, len] of TUNES.light[ci]) m.super(t + at * s, len * s * 0.92, n, 0.17, { cut: 4200, sweep: 2000, attack: 0.01, release: 0.14, room: 0.45, echo: 0.3 });
    },
    poster(c) {
        const { m, t, s, ch, ci, level, brk } = c;
        floor(m, c, { clap: 0.7, open: 0.65, shuffle: 0.3 });
        const root = ch[0] - 12 + (ch[0] < 42 ? 12 : 0);
        for (const [k, n, a] of [[0, 0, 1], [3, 0, 0.9], [6, 12, 0.8], [7, 0, 0.9], [10, 10, 0.9], [11, 0, 0.8], [14, 12, 0.9]]) m.synth(t + k * s, s * 1.1, root + n, 0.42 * a, { wave: 'square', cut: 240 + 120 * level, sweep: 1500, sweepTime: 0.06, q: 2.2 });
        if (!brk) for (const [k, a] of [[3, 0.3], [6, 0.24], [9, 0.3], [13, 0.34], [15, 0.2]]) m.tom(t + k * s, a * (level ? 1 : 0.6), 320 + (k % 3) * 70, k % 2 ? 0.5 : -0.5);
        if (level || brk) for (const k of [2, 5, 10]) for (const n of ch.slice(1)) m.wide(t + k * s, s * 0.9, n + 12, 0.075, { cut: 1300 + 900 * level, sweep: 3200, decay: 0.09, room: 0.3, echo: 0.3 });
        if (level > 1) for (const [at, n, len] of TUNES.poster[ci]) m.synth(t + at * s, len * s, n + 12, 0.15, { cut: 900, sweep: 4200, sweepTime: 0.07, q: 4, decay: 0.12, echo: 0.5, pan: 0.2 });
    },
    classic(c) {
        const { m, t, s, ch, ci, level, brk } = c;
        floor(m, c, { clap: 0.65 });
        const root = ch[0] - (ch[0] > 44 ? 12 : 0);
        if (!brk) for (let k = 2; k < 16; k += 4) { m.synth(t + k * s, s * 1.7, root, 0.42, { cut: 380, sweep: 1100, sweepTime: 0.08, q: 1.3 }); if (level) m.synth(t + (k + 1) * s, s * 0.8, root + 12, 0.24, { cut: 500, sweep: 1100, sweepTime: 0.05 }); }
        // The off-beat piano of nineties house.
        for (const k of [0, 3, 6, 9, 12, 14]) for (const n of [ch[1], ch[2], ch[3], ch[1] + 12]) m.piano(t + k * s, n, level || brk ? 0.13 : 0.1, { len: 0.7, room: 0.22 });
        if (level > 1) for (const k of [0, 6, 12]) for (const n of ch.slice(1)) m.wide(t + k * s, s * 2.4, n, 0.05, { cut: 1400, sweep: 2400, decay: 0.2, room: 0.3 });
        if (level > 1 || brk) for (const [at, n, len] of TUNES.classic[ci]) m.super(t + at * s, len * s * 0.85, n, 0.13, { cut: 2600, sweep: 3000, sweepTime: 0.1, attack: 0.004, decay: 0.35, room: 0.3, echo: 0.35 });
    },
    sunset(c) {
        const { m, t, s, b, ch, ci, level, brk, left } = c;
        floor(m, c, { clap: 0 });
        if (!brk && level) for (const k of [4, 12]) m.snare(t + k * s, 0.8, 0.7);
        const root = ch[0] - (ch[0] < 40 ? 0 : 12);
        for (let k = 0; k < 8; k++) m.synth(t + k * 2 * s, s * 1.5, root + (k % 2 ? 12 : 0), 0.4, { cut: 300 + 170 * level, sweep: 1500, sweepTime: 0.07, q: 1.8 });
        // Chords through a filter that opens over four bars.
        const open = 500 + 700 * ci + 700 * level;
        for (const k of [0, 3, 6, 10, 13]) for (const n of ch.slice(1)) m.wide(t + k * s, s * 2, n + 12, 0.07, { cut: open, sweep: open, sweepTime: 0.09, q: 1.4, release: 0.05, room: 0.25 });
        if (level > 1 || brk) for (const [at, n, len] of TUNES.sunset[ci]) { m.super(t + at * s, len * s * 0.93, n, 0.17, { cut: 3000, sweep: 2600, attack: 0.012, release: 0.12, room: 0.35, echo: 0.35 }); m.synth(t + at * s, len * s * 0.9, n - 12, 0.08, { wave: 'square', cut: 1600, room: 0.2 }); }
        if (!brk && level && (ci === 3 || left === 1)) [10, 11, 12, 13, 14, 15].forEach((k, n) => m.tom(t + k * s, 0.55, 210 - n * 20, 0.7 - n * 0.28));
    },
    lava(c) {
        const { m, t, b, s, ch, ci, level, brk } = c;
        if (!brk) {
            for (let k = 0; k < 4; k++) m.kick(t + k * b, level ? 1 : 0.7, { deep: 47, len: 0.24, click: 0.4 });
            if (level) { m.clap(t + b, 0.8); m.clap(t + 3 * b, 0.8); }
            for (let k = 0; k < 16; k++) m.hat(t + k * s, k % 4 === 2 ? 0.45 : 0.22, k % 8 === 6 && level > 0);
            for (const [k, n, len] of [[0, 0, 2.6], [3, 0, 2.6], [6, 12, 1.8], [8, 0, 2.6], [11, 0, 2.6], [14, 7, 1.8]]) m.boom(t + k * s, len * s, ch[0] - 12 + n + (ch[0] < 40 ? 12 : 0), 0.3 + 0.05 * level, 2.4 + level);
        }
        for (const [at, n] of TUNES.lava[ci]) { m.cowbell(t + at * s, n, 0.34, { pan: 0.15 }); if (level > 1) m.cowbell(t + at * s, n + 12, 0.15, { pan: -0.3 }); }
        if (level > 1) for (const n of ch.slice(1)) m.wide(t, b * 4, n, 0.035, { cut: 900, lfo: 500, attack: 0.05, release: 0.1, room: 0.5 });
        if (brk) m.boom(t, b * 3.5, ch[0] - 12 + (ch[0] < 40 ? 12 : 0), 0.3, 2);
    },
    matrix(c) {
        const { m, t, b, s, ch, ci, level, brk } = c;
        if (!brk) {
            // Two-step break: kick 1 and the "and" of 3, snare 2 and 4, ghosts between.
            m.kick(t, 0.95, { deep: 52, len: 0.2 }); m.kick(t + 10 * s, 0.85, { deep: 52, len: 0.2 });
            if (level > 1) m.kick(t + 7 * s, 0.4, { deep: 55, len: 0.14, duck: false });
            for (const k of [4, 12]) { m.snare(t + k * s, level ? 0.95 : 0.6, 0.3); if (level) m.clap(t + k * s, 0.3); }
            if (level) for (const k of [7, 9, 15]) m.snare(t + k * s, 0.16, 0.1);
            for (let k = 0; k < 16; k += level > 1 ? 1 : 2) m.hat(t + k * s, k % 4 === 2 ? 0.5 : 0.24, k % 8 === 2 && level > 0);
        }
        const root = ch[0] - 12;
        for (const [k, len] of level ? [[0, 5], [6, 3], [10, 5]] : [[0, 15]]) for (const d of [-16, 14]) m.synth(t + k * s, len * s, root, 0.3, { detune: d, cut: 260 + 180 * level, sweep: 800, sweepTime: 0.2, lfo: 140, q: 1.8 });
        m.sub(t, b * 3.9, root, 0.16);
        for (let k = 0; k < 16; k++) if (level || k % 2 === 0) m.synth(t + k * s, s * 0.6, ch[1 + [0, 1, 2, 1, 2, 0, 1, 2][k % 8]] + 24, 0.06, { wave: 'square', cut: 1700 + 800 * level, sweep: 2600, decay: 0.07, pan: k % 2 ? 0.7 : -0.7, echo: 0.4 });
        if (level > 1 || brk) for (const [at, n, len] of TUNES.matrix[ci]) m.super(t + at * s, len * s * 0.93, n, 0.15, { cut: 3200, sweep: 2200, attack: 0.01, release: 0.12, room: 0.45, echo: 0.3 });
    },
};

/** The chord that lands on the arrival and rings through the report. */
function ending(id, m, t, b, ch, len) {
    const low = ch[0] - (ch[0] < 40 ? 0 : 12);
    m.kick(t, 1.1, { len: 0.7, duck: false }); m.crash(t, 1); m.sub(t, Math.min(len, 2 * b), low, 0.35);
    if (id === 'terrain') { m.taiko(t, 1.1, 50); m.taiko(t + 0.02, 0.6, 72); }
    if (id === 'classic') for (const n of [...ch.slice(1), ch[1] + 12]) m.piano(t, n, 0.16, { room: 0.5 });
    if (id === 'lava') { m.boom(t, Math.min(len, 1.8), low, 0.4, 3); m.cowbell(t, ch[1] + 12, 0.35); }
    for (const n of ch.slice(1)) m.wide(t, len, n + (id === 'terrain' ? 0 : 12), 0.07, { cut: 300, sweep: 5000, sweepTime: 0.7, attack: 0.004, release: 0.3, room: 0.6, echo: 0.4 });
}

/**
 * @param {string} id        key of TRACKS
 * @param {number} duration  whole length in seconds
 * @param {number} arrival   when the drive ends and the report appears
 * @returns {[Float32Array, Float32Array]} stereo samples at RATE
 */
export function renderMusic(id, duration, arrival) {
    const track = TRACKS[id], m = new Mix(duration);
    const bar = barLength(id, arrival), bars = Math.round(arrival / bar), b = bar / 4;
    // Short run-up, groove, then the full band. Longer pieces take the drums
    // away for a moment past the middle, so that they can come back harder.
    const intro = Math.min(4, Math.max(1, Math.round(bars * 0.12))), full = Math.max(intro + 1, Math.round(bars * 0.34));
    const back = bars >= 14 ? bars - 4 * Math.max(1, Math.round(bars * 0.4 / 4)) : -1, pause = bars >= 28 ? 4 : 2;
    for (let i = 0; i < bars; i++) {
        const left = bars - i, ci = (4 - left % 4) % 4, t = i * bar, bit = { m, t, b, s: b / 4, ch: track.chords[ci], ci, i, left };
        if (id === 'speed') {                          // straight drive, no break
            const rest = bars > 20 && i / bars > 0.5 && i / bars < 0.85 && (i >> 2) % 4 === 3;
            SCORES.speed({ ...bit, level: i < Math.min(4, Math.max(1, Math.round(bars * 0.2))) ? 0 : i / bars < 0.45 || rest ? 1 : 2 });
            continue;
        }
        const brk = i >= back - pause && i < back, drop = i === full || i === back;
        SCORES[id]({ ...bit, brk, drop, level: brk || i < intro ? 0 : i < full ? 1 : 2 });
        if (drop) m.crash(t, 0.8);
        if (i === back - 1 || (i === full - 1 && !brk)) {
            m.riser(t, bar, 0.9);
            for (let k = 0; k < 16; k++) if (k < 8 ? k % 2 === 0 : true) m.snare(t + k * b / 4, 0.12 + k * 0.03, 0.25);
        }
    }
    if (bars > 3) m.riser(arrival - bar, bar, 0.8);
    const tail = duration - arrival;
    if (tail > 0.05) ending(id, m, arrival, b, track.chords[0], tail);
    return m.master(b, { pump: track.pump, air: track.air, fade: Math.min(2, Math.max(0.4, tail * 0.5)) });
}
