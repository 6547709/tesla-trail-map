// Small AAC-LC encoder (ISO/IEC 14496-3). Browsers only offer their own on
// https or localhost, and this app is mostly opened over plain http.
// Long windows, constant quality, 44.1 kHz stereo: enough for the soundtrack.

// Huffman tables of the standard: spectral books 1–11, then scale factors.
// One entry per index: length (base 36 digit) followed by the code (base 36).
const BOOKS = [
    'b1ko 9dt b1kt as5 72w as0 b1kn 9do b1kl as1 736 as4 738 5h 73a 9dn 730 as6 b1ks 9dd b1kh 9ds 72p 9dy b1ki 9dm b1kr 9du 72x 9dp 73b 5n 733 9di 72s 9dh 72v 5l 72q 5i 10 5k 72t 5m 731 9dl 72r 9dg 72z 5j 735 9df 734 9dv b1ku 9dj b1kj 9dr 72o 9dq b1kg 9de b1kq as3 72y 9dk 739 5g 737 9dw 732 as7 b1km 9dc b1kp as2 72u 9dx b1kv 9dz b1kk',
    '9dv 733 9e5 86j 6z 86i 9dz 86g 9e2 86q 619 734 6w 56 617 732 614 86h 9e1 72u 86w 86f 6r 86p 9dw 72z 9dx 86k 616 730 618 5a 613 72v 6q 86t 610 58 6v 59 30 57 6t 5b 61c 86n 6s 72s 6u 5c 615 86r 61b 86o 9e4 735 9du 86s 6x 86e 86v 72w 9e0 86m 6y 72t 61d 42 612 86l 611 72y 9e3 736 9e6 72x 61a 86u 9e7 731 9dy',
    '10 49 86n 4b 5p 86o 9dn 9di as2 4a 61h 9dr 61g 61j 9dl 9dp 9dj as3 9dq arx d6be 9do 9du b1kp b1ko as8 c35k 48 61k as6 61i 739 as1 arv arw c35g 5o 73a b1kk 61l 738 arz 9dv 9dw b1km 9dk aru d6bg 86q 9dt c35n as5 b1kj c35o 86m as7 fpa6 9ds b1kl fpa5 d6bf ecmy g1ekf 86p as0 ecn0 9dm ary ecmz c35i c35m fpa4 b1ki c35h g1eke as4 b1kn fpa3 c35j c35l fpa2',
    '47 5m 86u 5o 48 86n 9dr 86r b1ko 5p 5n 86l 5l 41 86a 86o 734 as0 9dq 86p b1kq 86m 86c as2 b1km arz b1kt 45 5k 86q 49 44 86d 86s 86g as4 46 42 86f 43 40 72z 86b 72x 9dv 86j 86e as6 732 72y 9dw arw 9ds as9 86t 86k b1kr 86i 733 as7 b1kp as3 c35r 86h 731 as8 730 72w 9dx ary 9du b1kk b1kn as1 c35q arx 9dt b1kl b1ku as5 b1ks',
    'd6bj c35j b1kk b1k8 as1 b1ke b1kp c35k d6bh c35p b1kh ars 9dk 86o 9do ary b1ki c35m c35g arz 9du 86g 734 86k 9ds aru b1kj b1kb 9dn 86i 5q 48 5p 86m 9dr b1kd as0 86q 737 4b 10 4a 735 86r b1k9 b1kf 9dq 86n 5o 49 5r 86j 9dl b1kc b1km arv 9dv 86l 736 86h 9dt arx b1kn c35i b1kg art 9dp 86p 9dm arw b1ko c35l d6bg c35o c35h b1ka as3 as2 b1kl c35n d6bi',
    'b1ku asd 9dt 9dn 9dw 9dm 9ds asc b1kt as6 9dh 86i 730 735 72w 86o 9di as7 9dv 86n 61e 613 614 612 61d 86j 9dz 9dk 733 61a 48 44 46 615 72z 9dq 9dr 736 619 42 40 43 61b 737 9e2 9dj 732 617 47 41 45 618 731 9do 9e1 86m 61c 610 616 611 61f 86k 9du as8 9dg 86l 72y 734 72x 738 86p asa b1kv as9 9dy 9dp 9e0 9dl 9dx asb b1ks',
    '10 35 61j 738 86q 9dn arx b1kn 34 4c 61h 735 86k 86m 9dq 9dx 61i 61g 736 86i 86p 9dl 9dv as5 737 734 86j 86o 9dt 9ds arw asa 86r 86l 9dk 9dr arz as1 as9 b1kr 9dp 86n 9dm 9du as3 as8 b1kp b1ks ary 9do 9dw as4 as7 b1ko c35p c35q b1km as0 as2 as6 b1kq b1kt c35o c35r',
    '5e 45 5g 61c 733 86p 9e2 ase 43 30 44 5i 618 72y 739 86w 5f 42 46 5k 61a 72x 736 86t 61b 5h 5j 616 61e 730 86k 86y 735 617 619 61d 731 734 86q 9e1 86n 72w 61f 72z 732 86m 86x asc 9e0 738 737 86l 86o 86u 9dy 9e5 asd 86r 86s 86v 9dz 9e3 9e4 asf',
    '10 35 61j 86f 9da ar2 ard b1jc b1jh c348 c34t d6as d6b0 34 4c 61h 736 86i 86l 9de ar5 ar7 ark b1js c34f c34l 61i 61g 735 86g 86k 9dd ar3 arh arf b1jk c347 c34k c350 86e 734 86h 9d9 9df ar6 arg b1jg b1je b1jy c34o c356 d6aj 9db 86j 9d8 9di ar9 ari b1jf b1jx b1jw c34d c34y c353 d6ap ar4 9dc 9dg ara b1j9 b1jl b1jv c34i b1k0 c34p c357 d6ar d6ax b1j8 9dh arb b1ja b1jj b1ju c34b c34q c34z c355 d6au d6b7 d6bb b1jn arc arl b1jo b1jt c34j c34u d6al d6ah d6aq d6ay d6b5 d6ba b1jm ar8 are b1jb b1jr b1k2 c34e c34r d6ag d6b2 ecmo d6b8 ecmq b1k1 arj b1jd b1jq c34a c34g c351 c352 d6az d6b3 ecmr ecms ecmt c34w b1ji b1jp c346 c34h c34x d6ao d6aw d6b4 ecmp ecmw ecmu fpa4 c354 b1jz c349 c34n c34s d6ak d6an d6b1 d6b9 ecmx ecmz fpa5 fpa6 d6av c34c c34m c34v d6am d6ai d6at d6b6 ecmy ecmv ecn0 ecn1 fpa7',
    '6y 58 6t 612 72n 85v 9cv ar4 arb arx b1kg b1km c35p 57 40 41 59 6w 72c 72o 85x 864 9d0 ar1 ari b1k7 6s 42 56 5c 6u 614 72j 85p 861 9cu 9d8 ard as1 611 5b 5a 5d 610 72f 72p 85o 865 9cs 9da ar7 arr 72l 6x 6v 6z 613 72h 72s 860 867 9cy 9de arh ary 85t 72d 615 72e 72g 72q 85q 868 86a 9d6 ar8 arn b1kb 9cp 72m 72i 72k 72r 85m 862 9cn 9cq 9dc arf ars b1kc 9df 85u 85n 85s 85z 863 9cm 9d1 9d4 aqy are b1ka b1kh 9dd 85w 85r 85y 866 869 9cw 9d2 ar5 ar9 as2 b1ke b1kr art 9ct 9co 9cr 9cx 9d3 9db ar3 ark arz b1k6 b1ko c35m arv 9d9 9cz 9d5 9d7 ar6 ar0 arg aru b1kd b1kj b1kp c35l b1ki ar2 9dg aqz arc ara arm arp b1k8 b1kk b1kl b1kn c35n b1kq arw arj arl aro arq as0 b1k9 b1kf c35k c35q c35o c35r',
    '40 56 6p 71p 84c 85i 9br apc aqq arj b1k6 b1kj c35n b1kc c35m c35q apa 55 41 58 6k 71j 71u 842 84v 9b5 9bp 9c5 apq aqo apu ar1 b1jq 84u 6n 57 59 6o 71l 71s 83y 84j 854 9bd 9bw 9ch aq9 api aqm aqy 84d 71o 6l 6m 6q 71n 71w 841 84l 85a 9ba 9by 9c9 apt apd apx ar9 844 84a 71i 71k 71m 71t 83w 84b 84w 85f 9bi 9bv 9cc apr apb aq1 ar3 843 85b 71q 71r 71v 71x 84e 84n 855 9b8 9bm 9ca 9cj apy apz aqj ar8 84f 9bk 83z 83x 840 848 84m 852 85g 9bj 9bz 9cf apl aqn aqc aqx arr 84o 9c6 84r 84k 84q 84y 85e 85h 9bc 9bo 9c8 ap8 apw aqs aqu arh ars 84t aq7 9b6 859 858 9b2 9bb 9be 9bn 9c1 ap9 apk aqf ar7 ar5 arf b1jx 850 ari 9bt 9bf 9bg 9bl 9bu 9bx 9c3 ap7 aqa aqg ar2 arl ark b1jm b1k5 853 b1k3 9cb 9bs 9bq 9c0 9c2 9c7 apn apm aqi aqd ara b1jr aro b1js b1ka 856 b1k8 aps 9cd 9c4 ap6 9ck ape aq2 aq8 aqk arb b1jo b1jw b1jv b1jp b1kg 85d b1kr aqw apv aph app aq4 aq6 aqt arc arm arq b1k4 b1k7 b1k0 b1k9 b1kn 9b4 b1ki apf 9ce 9cg apg apj aq5 aqr aqp ar6 b1ju b1jt b1jz b1kb b1kk b1kq 9b9 b1ko aql apo aq3 aq0 aqb aqh ar4 arn arp b1k2 b1jy b1kd b1kh b1kp b1ks 9b7 c35p arg aqe aqv ar0 aqz ard are b1jn b1k1 b1ke b1kf b1kl b1km c35o c35r 9bh 9ci 851 84h 846 847 845 849 84g 84i 84s 84p 84x 84z 857 85c 9b3 54',
    'i5m94 i5m92 i5m93 i5m91 jb8j9 jb8j5 jb8j1 jb8ja jb8j2 jb8j3 jb8j4 jb8jg jb8jh jb8jj jb8ji jb8jb jb8jc jb8jf jb8jd i5m90 jb8je i5m8z h2t4f h2t4g g1ek5 h2t4e g1ek2 g1ek3 g1ek4 g1ek1 fp9y fp9z ecmx ecmt ecmv ecmr ecmu ecmq d6bb d6b9 c35l c35j c35i b1kp c35g b1ko as9 as7 as5 9e0 9dz 86y 86w 86u 73d 61m 61k 5q 4b 34 10 4a 4c 5r 61l 61n 73c 73e 86v 86x 9dy 9e1 as4 as6 as8 b1kl b1kk b1km b1kn c35h c35k d6b8 d6ba d6bc ecmw ecms g1ek0 fp9w g1ek6 fp9x i5m8y jb8ih jb8ii jb8ij jb8ik jb8il jb8im jb8ig jb8ia jb8ib jb8ic jb8id jb8ie jb8j6 jb8in jb8iv jb8iw jb8ix jb8iy jb8iz jb8iu jb8io jb8ip jb8iq jb8ir jb8is jb8it jb8if jb8j0 jb8j8 jb8j7',
].map(s => s.split(' ').map(e => [parseInt(e[0], 36), parseInt(e.slice(1), 36)]));
const SF = BOOKS[11];

export const RATE = 44100;
/** AudioSpecificConfig: AAC-LC, 44.1 kHz, two channels. */
export const ASC = [0x12, 0x10];
const N = 2048, H = N / 2;
const SWB = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 88, 96, 108, 120, 132, 144, 160, 176, 196, 216, 240,
    264, 292, 320, 352, 384, 416, 448, 480, 512, 544, 576, 608, 640, 672, 704, 736, 768, 800, 832, 864, 896, 928, 1024];
const BANDS = 43;                    // up to 16.5 kHz
const LAV = [0, 1, 1, 2, 2, 4, 4, 7, 7, 12, 12, 8191];

// ── MDCT through a complex FFT of a quarter of the size ────────────────────
const Q = N / 4;
const win = Float64Array.from({ length: N }, (_, i) => Math.sin(Math.PI / N * (i + 0.5)));
const twC = Float64Array.from({ length: Q }, (_, i) => Math.cos(2 * Math.PI / N * (i + 1 / 8)));
const twS = Float64Array.from({ length: Q }, (_, i) => Math.sin(2 * Math.PI / N * (i + 1 / 8)));
const fC = Float64Array.from({ length: Q / 2 }, (_, i) => Math.cos(2 * Math.PI / Q * i));
const fS = Float64Array.from({ length: Q / 2 }, (_, i) => Math.sin(2 * Math.PI / Q * i));

function fft(re, im) {
    for (let i = 1, j = 0; i < Q; i++) {
        let bit = Q >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= Q; len <<= 1) {
        const half = len >> 1, step = Q / len;
        for (let i = 0; i < Q; i += len) {
            for (let k = 0; k < half; k++) {
                const c = fC[k * step], s = fS[k * step], a = i + k, b = a + half;
                const xr = re[b] * c + im[b] * s, xi = im[b] * c - re[b] * s;
                re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
            }
        }
    }
}

const rot = new Float64Array(H), zr = new Float64Array(Q), zi = new Float64Array(Q);
/** @param {Float64Array} x N samples  @param {Float64Array} X N/2 coefficients out */
export function mdct(x, X) {
    // Fold N samples to N/2 (time-domain aliasing), then a DCT-IV.
    for (let i = 0; i < Q; i++) {
        rot[i] = -x[3 * Q - 1 - i] * win[3 * Q - 1 - i] - x[3 * Q + i] * win[3 * Q + i];
        rot[Q + i] = x[i] * win[i] - x[H - 1 - i] * win[H - 1 - i];
    }
    for (let i = 0; i < Q; i++) {
        const a = rot[2 * i], b = rot[H - 1 - 2 * i];
        zr[i] = a * twC[i] + b * twS[i];
        zi[i] = b * twC[i] - a * twS[i];
    }
    fft(zr, zi);
    for (let i = 0; i < Q; i++) {
        X[2 * i] = 2 * (zr[i] * twC[i] + zi[i] * twS[i]);
        X[H - 1 - 2 * i] = 2 * (zr[i] * twS[i] - zi[i] * twC[i]);
    }
}

// ── bits ───────────────────────────────────────────────────────────────────
class Bits {
    constructor() { this.b = new Uint8Array(4096); this.n = 0; }
    put(v, len) {
        for (let i = len - 1; i >= 0; i--, this.n++) if (v >>> i & 1) this.b[this.n >> 3] |= 128 >> (this.n & 7);
    }
    done() { return this.b.slice(0, this.n + 7 >> 3); }
}

/** Codes q[a..b) with book cb; without `out` only counts the bits. */
function spectral(q, a, b, cb, out) {
    const T = BOOKS[cb - 1], signed = cb < 3 || cb === 5 || cb === 6, dim = cb < 5 ? 4 : 2;
    const lav = cb === 11 ? 16 : LAV[cb], base = signed ? 2 * lav + 1 : lav + 1;
    let bits = 0;
    for (let i = a; i < b; i += dim) {
        let idx = 0, signs = 0, ns = 0;
        for (let k = 0; k < dim; k++) {
            const v = q[i + k], m = Math.abs(v);
            idx = idx * base + (signed ? v + lav : Math.min(m, lav));
            if (!signed && v) { signs = signs << 1 | (v < 0 ? 1 : 0); ns++; }
        }
        const e = T[idx];
        bits += e[0] + ns;
        if (out) { out.put(e[1], e[0]); out.put(signs, ns); }
        if (cb === 11) {
            for (let k = 0; k < 2; k++) {
                const m = Math.abs(q[i + k]);
                if (m < 16) continue;
                const p = 31 - Math.clz32(m);
                bits += 2 * p - 3;
                if (out) { out.put((1 << p - 4) - 1 << 1, p - 3); out.put(m - (1 << p), p); }
            }
        }
    }
    return bits;
}

const P43 = Float64Array.from({ length: 8200 }, (_, i) => i ** (4 / 3));
// Wanted signal-to-noise per band in dB: the ear forgives more at the top.
const SNR = Float64Array.from({ length: BANDS }, (_, b) => (b < 20 ? 23 : b < 32 ? 23 - (b - 20) * 0.5 : 17 - (b - 32) * 0.5));
const FLOOR = 22;                    // noise per coefficient that is inaudible anyway (16-bit scale)

function quantise(X, q, sfs, relax) {
    for (let b = 0; b < BANDS; b++) {
        const a = SWB[b], e = SWB[b + 1];
        let en = 0, peak = 0;
        for (let i = a; i < e; i++) { en += X[i] * X[i]; peak = Math.max(peak, Math.abs(X[i])); }
        const want = Math.max(en / 10 ** ((SNR[b] - relax) / 10), FLOOR * FLOOR * (e - a));
        sfs[b] = -1;
        q.fill(0, a, e);
        if (en <= want) continue;
        // Largest step that keeps the noise below the target; it is monotonic
        // enough for a binary search. The lower bound keeps |q| ≤ 8191.
        let lo = Math.max(1, Math.ceil(100 + 4 * Math.log2(peak / P43[8190]))), hi = Math.min(254, Math.ceil(100 + 4 * Math.log2(peak)) + 2);
        const noise = sf => {
            const g = 2 ** ((sf - 100) / 4), gi = 1 / g;
            let n = 0;
            for (let i = a; i < e; i++) {
                const m = Math.abs(X[i]), r = m * gi, v = Math.floor(Math.sqrt(r * Math.sqrt(r)) + 0.4054);
                q[i] = X[i] < 0 ? -v : v;
                const d = m - P43[v] * g;
                n += d * d;
            }
            return n;
        };
        while (lo < hi) { const mid = lo + hi + 1 >> 1; if (noise(mid) <= want) lo = mid; else hi = mid - 1; }
        noise(lo);
        for (let i = a; i < e; i++) if (q[i]) { sfs[b] = lo; break; }
    }
    // The stream stores differences of at most 60 between used bands.
    let prev = -1;
    for (let b = 0; b < BANDS; b++) {
        if (sfs[b] < 0) continue;
        if (prev >= 0 && Math.abs(sfs[b] - prev) > 60) {
            sfs[b] = prev + (sfs[b] > prev ? 60 : -60);
            const gi = 2 ** ((100 - sfs[b]) / 4);
            for (let i = SWB[b]; i < SWB[b + 1]; i++) q[i] = Math.sign(X[i]) * Math.min(8191, Math.floor((Math.abs(X[i]) * gi) ** 0.75 + 0.4054));
        }
        prev = sfs[b];
    }
}

/** Cheapest book per band, then neighbours share a section where that saves bits. */
function sections(q, sfs) {
    const list = [];
    const best = (a, b, max) => {
        if (!max) return [0, 0];
        let cb = 0, cost = Infinity;
        for (let k = 1; k <= 11; k++) {
            if (LAV[k] < max) continue;
            const c = spectral(q, SWB[a], SWB[b], k);
            if (c < cost) { cost = c; cb = k; }
        }
        return [cb, cost];
    };
    for (let b = 0; b < BANDS; b++) {
        let max = 0;
        if (sfs[b] >= 0) for (let i = SWB[b]; i < SWB[b + 1]; i++) max = Math.max(max, Math.abs(q[i]));
        const [cb, cost] = best(b, b + 1, max), last = list[list.length - 1];
        if (last && (last.cb === 0) === (cb === 0)) {
            const m = Math.max(last.max, max), [jcb, jcost] = best(last.a, b + 1, m);
            if (jcost <= last.cost + cost + 9) { Object.assign(last, { b: b + 1, max: m, cb: jcb, cost: jcost }); continue; }
        }
        list.push({ a: b, b: b + 1, max, cb, cost });
    }
    return list;
}

function channel(out, q, sfs) {
    const secs = sections(q, sfs);
    const first = sfs.find(s => s >= 0) ?? 100;
    out.put(first, 8);
    for (const s of secs) {
        out.put(s.cb, 4);
        let len = s.b - s.a;
        while (len >= 31) { out.put(31, 5); len -= 31; }
        out.put(len, 5);
    }
    let prev = first;
    for (const s of secs) {
        if (!s.cb) continue;
        for (let b = s.a; b < s.b; b++) {
            const sf = sfs[b] < 0 ? prev : sfs[b], e = SF[sf - prev + 60];
            out.put(e[1], e[0]);
            prev = sf;
        }
    }
    out.put(0, 3);                   // no pulses, noise shaping or gain control
    for (const s of secs) if (s.cb) spectral(q, SWB[s.a], SWB[s.b], s.cb, out);
}

/**
 * @param {Float32Array} L samples at 44.1 kHz, −1…1
 * @param {Float32Array} R
 * @returns {Uint8Array[]} access units of 1024 samples; the first one is priming
 */
export function encodeAac(L, R) {
    const count = Math.ceil(L.length / H) + 1, frames = [];
    const x = [new Float64Array(N), new Float64Array(N)], X = [new Float64Array(H), new Float64Array(H)];
    const q = new Int32Array(H), q2 = new Int32Array(H), s1 = new Int32Array(BANDS), s2 = new Int32Array(BANDS);
    for (let f = 0; f < count; f++) {
        let em = 0, es = 0, attack = false;
        for (let i = 0; i < N; i++) {
            const p = (f - 1) * H + i, l = (L[p] || 0) * 32768, r = (R[p] || 0) * 32768;
            x[0][i] = (l + r) / 2; x[1][i] = (l - r) / 2;
            em += x[0][i] ** 2; es += x[1][i] ** 2;
        }
        const ms = es < em * 0.5;    // mid/side pays off for a mostly central mix
        if (!ms) for (let i = 0; i < N; i++) { const m = x[0][i], s = x[1][i]; x[0][i] = m + s; x[1][i] = m - s; }
        // A drum hit inside the window smears noise ahead of it: spend more bits.
        for (let k = 1, before = 0; k < 8; k++) {
            let a = 0;
            for (let i = (k - 1) * 256; i < k * 256; i++) a += x[0][i] ** 2;
            let b = 0;
            for (let i = k * 256; i < (k + 1) * 256; i++) b += x[0][i] ** 2;
            before = Math.max(before * 0.7, a);
            if (b > 6 * before + 1e6) attack = true;
        }
        mdct(x[0], X[0]); mdct(x[1], X[1]);
        for (let relax = attack ? -6 : 0; ; relax += 3) {
            quantise(X[0], q, s1, relax); quantise(X[1], q2, s2, relax);
            const o = new Bits();
            o.put(1, 3); o.put(0, 4); o.put(1, 1);                         // channel pair, shared window
            o.put(0, 4); o.put(BANDS, 6); o.put(0, 1); o.put(ms ? 2 : 0, 2); // long sine window
            channel(o, q, s1); channel(o, q2, s2);
            o.put(7, 3);
            if (o.n > 12000) continue;   // the decoder buffer holds 12288 bits
            frames.push(o.done());
            break;
        }
    }
    return frames;
}
