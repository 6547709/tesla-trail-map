// Procedural low-poly models of the cars Tesla has sold. Every body is lofted
// from a handful of side-view and plan-view control points in real metres, so
// proportions between models are right and no licensed artwork is involved.

// Curves are [position from nose 0 → tail 1, value]. `belt` is the height of
// the shoulder line (bonnet and boot edges included), `roof` the centre line of
// the cabin from the foot of the windscreen to the foot of the rear screen, and
// `plan` the half-width as a fraction of the full half-width.
// screens: [windscreen ends, rear screen starts]; win: side window [front,
// starts to taper, rear tip]; posts: dark pillars inside it; doors: shut lines.
const PLAN = [[0, 0.6], [0.008, 0.71], [0.025, 0.82], [0.055, 0.91], [0.1, 0.97], [0.17, 1], [0.5, 0.99], [0.8, 1], [0.9, 0.965], [0.96, 0.9], [0.988, 0.83], [1, 0.74]];

// One long arc from the nose to a short, high boot deck with a lip.
const M3 = {
    L: 4.694, W: 1.85, clear: 0.14, wheel: 0.335, axles: [0.179, 0.792], plan: PLAN,
    belt: [[0, 0.665], [0.02, 0.7], [0.05, 0.745], [0.11, 0.83], [0.18, 0.895], [0.26, 0.935], [0.4, 0.95], [0.6, 0.975], [0.75, 1.0], [0.87, 1.03], [0.95, 1.052], [0.98, 1.066], [0.99, 1.055], [1, 1.0]],
    roof: [[0.245, 0.945], [0.33, 1.15], [0.41, 1.325], [0.47, 1.41], [0.53, 1.443], [0.61, 1.42], [0.69, 1.355], [0.77, 1.235], [0.84, 1.11], [0.885, 1.035]],
    screens: [0.43, 0.635], win: [0.285, 0.6, 0.77], posts: [0.505], doors: [0.325, 0.505, 0.69], boot: 0.9,
    head: 'almond', tail: 'c', chrome: true,
};
// Tall hatchback: the roof runs on over the rear axle and drops to a high tail.
const MY = {
    L: 4.75, W: 1.92, clear: 0.17, wheel: 0.36, axles: [0.18, 0.788], plan: PLAN, clad: true,
    belt: [[0, 0.79], [0.02, 0.825], [0.1, 0.94], [0.23, 1.05], [0.4, 1.07], [0.7, 1.11], [0.88, 1.17], [0.965, 1.21], [0.985, 1.19], [1, 1.1]],
    roof: [[0.235, 1.07], [0.305, 1.3], [0.39, 1.53], [0.49, 1.624], [0.62, 1.62], [0.76, 1.565], [0.865, 1.46], [0.93, 1.32], [0.975, 1.2]],
    screens: [0.4, 0.83], win: [0.275, 0.76, 0.885], posts: [0.49, 0.69], doors: [0.32, 0.49, 0.69],
    head: 'almond', tail: 'c',
};

export const CAR_MODELS = {
    m3: { name: 'Model 3', years: '2017–2023', ...M3, credit: 'Ameer Studio, CC BY 4.0' },
    m3h: { name: 'Model 3', tag: { zh: '焕新版', en: 'Highland' }, years: '2023–', ...M3, L: 4.72, head: 'slim', tail: 'c-wide', chrome: false, credit: 'RBLXSupercars, CC BY 4.0' },
    my: { name: 'Model Y', years: '2020–2024', ...MY, credit: 'tonielpro520, CC BY 4.0' },
    myj: { name: 'Model Y', tag: { zh: '焕新版', en: 'Juniper' }, years: '2025–', ...MY, L: 4.797, head: 'bar', tail: 'bar', credit: 'joyemeng, CC BY 4.0' },
    myl: {
        name: 'Model Y L', tag: { zh: '六座', en: '6 seats' }, years: '2025–', ...MY, L: 4.976, axles: [0.172, 0.783], head: 'bar', tail: 'bar',
        roof: [[0.225, 1.07], [0.295, 1.31], [0.375, 1.56], [0.47, 1.66], [0.64, 1.665], [0.79, 1.62], [0.885, 1.5], [0.945, 1.34], [0.98, 1.21]],
        screens: [0.385, 0.85], win: [0.265, 0.8, 0.91], posts: [0.47, 0.69], doors: [0.31, 0.47, 0.69],
        credit: '763468712 / simonsmh, CC BY 4.0',
    },
    // Long, low fastback: the rear screen slopes nearly to the tail.
    ms: {
        name: 'Model S', credit: '3D Hawk, CC BY 4.0', years: '2012–2026', L: 4.97, W: 1.964, clear: 0.13, wheel: 0.355, axles: [0.19, 0.786], plan: PLAN,
        belt: [[0, 0.65], [0.02, 0.685], [0.1, 0.79], [0.27, 0.94], [0.42, 0.96], [0.7, 1.01], [0.86, 1.06], [0.965, 1.09], [0.985, 1.07], [1, 0.99]],
        roof: [[0.285, 0.955], [0.36, 1.17], [0.435, 1.35], [0.53, 1.44], [0.63, 1.425], [0.74, 1.33], [0.84, 1.19], [0.925, 1.07]],
        screens: [0.445, 0.68], win: [0.325, 0.68, 0.81], posts: [0.53], doors: [0.365, 0.53, 0.71],
        head: 'slim', tail: 'c-wide', chrome: true,
    },
    mx: {
        name: 'Model X', credit: 'jokergamer, CC BY 4.0', years: '2015–2026', L: 5.04, W: 2.0, clear: 0.18, wheel: 0.385, axles: [0.182, 0.771], plan: PLAN,
        belt: [[0, 0.82], [0.02, 0.855], [0.1, 0.97], [0.22, 1.08], [0.4, 1.1], [0.7, 1.15], [0.88, 1.21], [0.965, 1.26], [0.985, 1.24], [1, 1.13]],
        roof: [[0.195, 1.08], [0.28, 1.35], [0.37, 1.58], [0.48, 1.684], [0.62, 1.68], [0.76, 1.62], [0.875, 1.5], [0.94, 1.36], [0.98, 1.25]],
        screens: [0.47, 0.84], win: [0.25, 0.75, 0.89], posts: [0.48, 0.69], doors: [0.31, 0.48, 0.69],
        head: 'slim', tail: 'c-wide', chrome: true,
    },
    ct: {
        name: 'Cybertruck', credit: 'CyberUI, MIT', years: '2023–', L: 5.68, W: 2.03, clear: 0.26, wheel: 0.445, axles: [0.158, 0.798], sharp: true, tumble: 0.36, metal: true, clad: true,
        plan: [[0, 0.93], [0.03, 0.98], [0.12, 1], [0.92, 1], [1, 0.96]],
        side: [[0, 0.95], [0.2, 0.975], [1, 1]],
        belt: [[0, 1.0], [0.03, 1.05], [0.25, 1.13], [0.7, 1.24], [1, 1.28]],
        roof: [[0.005, 1.01], [0.03, 1.08], [0.19, 1.28], [0.43, 1.79], [0.985, 1.3]],
        screens: [0.43, 0.6], hood: 0.19, bed: 0.615, win: [0.225, 0.43, 0.6], posts: [0.43], doors: [0.285, 0.43, 0.59],
        head: 'blade', tail: 'blade',
    },
    semi: {
        name: 'Semi', credit: 'Oleksii Rozumnyi, CC BY 4.0', years: '2022–', L: 5.9, W: 2.5, clear: 0.32, wheel: 0.52, axles: [0.17, 0.72, 0.9], tumble: 0.06, wheelWidth: 0.34, end: 0.63,
        plan: [[0, 0.5], [0.015, 0.64], [0.05, 0.8], [0.12, 0.93], [0.22, 1], [1, 1]],
        belt: [[0, 1.1], [0.02, 1.32], [0.08, 1.62], [0.17, 1.86], [0.3, 1.95], [1, 1.98]],
        roof: [[0.035, 1.42], [0.1, 2.1], [0.18, 2.72], [0.28, 3.25], [0.4, 3.55], [0.52, 3.66], [0.63, 3.68]],
        screens: [0.235, 2], roofPaint: true, win: [0.13, 0.3, 0.37], posts: [], doors: [0.235, 0.37],
        head: 'slim', tail: null,
    },
    roadster: {
        name: 'Roadster', tag: { zh: '初代', en: '1st gen' }, years: '2008–2012', L: 3.946, W: 1.85, clear: 0.13, wheel: 0.315, axles: [0.196, 0.792],
        plan: [[0, 0.56], [0.015, 0.7], [0.05, 0.84], [0.14, 0.98], [0.2, 1], [0.45, 0.94], [0.7, 0.99], [0.8, 1], [0.93, 0.94], [0.985, 0.84], [1, 0.74]],
        belt: [[0, 0.54], [0.03, 0.59], [0.12, 0.71], [0.2, 0.78], [0.36, 0.78], [0.55, 0.81], [0.72, 0.91], [0.86, 0.93], [0.96, 0.95], [0.985, 0.92], [1, 0.84]],
        roof: [[0.325, 0.79], [0.4, 0.98], [0.47, 1.1], [0.54, 1.127], [0.62, 1.09], [0.69, 0.99], [0.745, 0.91]],
        screens: [0.475, 0.63], softTop: true, win: [0.38, 0.575, 0.64], posts: [], doors: [0.4, 0.62], scoop: true,
        head: 'almond', tail: 'dots',
    },
};

export const PAINTS = {
    red: { zh: '烈焰红', en: 'Red', hex: '#c8141e' },
    white: { zh: '珍珠白', en: 'Pearl White', hex: '#f2f3f5' },
    black: { zh: '纯黑', en: 'Solid Black', hex: '#15171a' },
    grey: { zh: '星空灰', en: 'Stealth Grey', hex: '#555a60' },
    blue: { zh: '深海蓝', en: 'Deep Blue', hex: '#1b4fa8' },
    silver: { zh: '快银', en: 'Quicksilver', hex: '#a9adb2' },
    steel: { zh: '不锈钢', en: 'Stainless', hex: '#b9bcbd' },
    trail: { zh: '跟随轨迹', en: 'Match trail', hex: null },
};

/** Best guess from TeslaMate's cars.model ("3", "Y", "S", "X", …). */
export function guessModel(car) {
    const m = String(car?.model || car?.marketing_name || car?.name || '').toUpperCase();
    if (/CYBERTRUCK|^CT?$/.test(m)) return 'ct';
    if (/ROADSTER|^R$/.test(m)) return 'roadster';
    if (/SEMI/.test(m)) return 'semi';
    if (/^S|MODEL S/.test(m)) return 'ms';
    if (/^X|MODEL X/.test(m)) return 'mx';
    if (/^Y|MODEL Y/.test(m)) return 'myj';
    return 'm3h';
}

// ── geometry ───────────────────────────────────────────────────────────────
const PAINT = 0, GLASS = 1, BLACK = 2, RIM = 3, HEAD = 4, TAIL = 5, ROOF = 6, LINE = 7, LENS = 8, DARKRED = 9;

// Lamps are ribbons on the skin: [path, drop of top edge, drop of bottom edge].
// Path 0 is the middle of the bumper, 1 its corner, above 1 wraps down the side;
// drops are metres below the shoulder line.
const LAMPS = {
    almond: [[0.6, 0.1, 0.13], [0.75, 0.07, 0.17], [1, 0.045, 0.195], [1.5, 0.035, 0.18], [2, 0.03, 0.13], [2.5, 0.025, 0.035]],
    slim: [[0.52, 0.095, 0.12], [0.75, 0.07, 0.135], [1, 0.05, 0.14], [1.6, 0.035, 0.12], [2.2, 0.028, 0.075], [2.6, 0.025, 0.03]],
    bar: [[0, 0.06, 0.085], [0.8, 0.06, 0.09], [1, 0.055, 0.095], [1.8, 0.045, 0.055]],
    c: [[0.45, 0.11, 0.2], [0.6, 0.075, 0.235], [1, 0.055, 0.24], [1.5, 0.05, 0.19], [2.1, 0.05, 0.08]],
    'c-wide': [[0.36, 0.1, 0.19], [0.5, 0.07, 0.205], [1, 0.05, 0.2], [1.5, 0.05, 0.16], [2.1, 0.05, 0.065]],
    blade: [[0, 0.03, 0.07], [1, 0.03, 0.07], [1.1, 0.03, 0.06]],
};

function curve(pts, x, sharp) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
        if (x > pts[i][0]) continue;
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const h = x1 - x0, t = (x - x0) / h;
        if (sharp) return y0 + (y1 - y0) * t;
        // Cubic Hermite with monotone-limited slopes: round but never bulging.
        const s = (y1 - y0) / h;
        const a = i > 1 ? (y0 - pts[i - 2][1]) / (x0 - pts[i - 2][0]) : s;
        const b = i < pts.length - 1 ? (pts[i + 1][1] - y1) / (pts[i + 1][0] - x1) : s;
        const lim = (p, q) => (p * q <= 0 ? 0 : 2 * p * q / (p + q));
        const m0 = lim(a, s), m1 = lim(s, b), t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m1;
    }
    return pts[pts.length - 1][1];
}

function buildMesh(c) {
    const out = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = v => Math.hypot(v[0], v[1], v[2]);
    const norm = v => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const put = (p, n, mat, s) => out.push(p[0], p[1] * s, p[2], n[0], n[1] * s, n[2], mat);
    const X = f => (0.5 - f) * c.L; // nose at +x
    const hw = c.W / 2, end = c.end ?? 1, sharp = c.sharp, high = Math.max(...c.roof.map(p => p[1]));
    const outward = (n, p) => (n[0] * p[0] * 0.1 + n[1] * p[1] + n[2] * (p[2] - high * 0.35) < 0 ? [-n[0], -n[1], -n[2]] : n);

    /** Skins a grid of points, mirrored to both sides; mat(row, col) per cell. */
    const patch = (P, mat, flat = sharp) => {
        const R = P.length, K = P[0].length;
        const span = (r, k, dr, dk) => {                  // widen over coincident points
            for (let d = 1; d < 4; d++) {
                const v = sub(P[clamp(r + d * dr, 0, R - 1)][clamp(k + d * dk, 0, K - 1)], P[clamp(r - d * dr, 0, R - 1)][clamp(k - d * dk, 0, K - 1)]);
                if (len(v) > 0.004) return v;
            }
            return [0, 0, 0];
        };
        const N = flat ? null : P.map((row, r) => row.map((p, k) => outward(norm(cross(span(r, k, 1, 0), span(r, k, 0, 1))), p)));
        for (let r = 0; r < R - 1; r++) for (let k = 0; k < K - 1; k++) {
            const m = mat(r, k), id = [[r, k], [r + 1, k], [r + 1, k + 1], [r, k + 1]], q = id.map(([a, b]) => P[a][b]);
            const fn = outward(norm(cross(sub(q[2], q[0]), sub(q[3], q[1]))), q[0]);
            for (const s of [1, -1]) for (const i of [0, 1, 2, 0, 2, 3]) put(q[i], flat ? fn : N[id[i][0]][id[i][1]], m, s);
        }
    };
    const grid = (a, b, n, extra = []) => {
        const s = [...extra.filter(f => f > a && f < b)];
        for (let i = 0; i <= n; i++) s.push(a + (b - a) * i / n);
        s.sort((p, q) => p - q);
        return s.filter((f, i) => !i || f - s[i - 1] > 1e-5);
    };

    // ── lower body ──
    const belt = f => curve(c.belt, f, sharp);
    const side = c.side ?? [[0, 0.9], [0.1, 0.955], [0.22, 0.968], [0.38, 0.968], [0.55, 0.985], [0.7, 1], [0.8, 0.995], [0.89, 0.972], [0.95, 0.94], [1, 0.885]];
    const shoulder = side[side.length - 1][1];
    // The bumpers lean back above and tuck in below their most forward point.
    const soft = sharp ? 0.06 : 0.12;                     // how far the rounding of the bumpers reaches
    const lean = (q, fr) => (sharp ? 0.1 * Math.max(0, 0.75 - q) : 0.17 * (1 - Math.sqrt(1 - clamp((q - 0.5) / 0.52, 0, 1) ** 2)) * (fr ? 1 : 0.35) + (fr ? 0 : 0.055 * Math.exp(-(((q - 0.72) / 0.13) ** 2))) + 0.3 * Math.max(0, 0.38 - q) ** 1.5);
    const Ra = c.wheel + (sharp ? 0.09 : 0.055), wheelY = hw - (sharp || c.end ? 0.02 : 0.035), ww = c.wheelWidth ?? 0.24;
    const arches = c.axles.filter(a => a < end);
    /** Point of the skin: u 0…1 across the bumper, then f along the side. */
    const skin = (front, u, f, z, lift = 0) => {
        const q = clamp((z - c.clear) / (belt(f) - c.clear), 0, 1), dir = front ? 1 : -1;
        const near = Math.max(0, 1 - (front ? f : end - f) / soft) ** 2;
        const bulge = c.end && !front ? 0 : sharp ? 0.02 : 0.05;
        let w = curve(c.plan, f, sharp) * hw * curve(side, q, sharp);
        if (!sharp) for (const a of arches) {             // the wings swell around the wheels
            const d = Math.hypot((f - a) * c.L, z - c.wheel) - Ra;
            w += 0.026 * Math.exp(-((Math.max(0, d) / 0.13) ** 2)) * (1 - near);
        }
        return [X(f) + dir * (bulge * (1 - u * u) + lift * (u < 1 ? 1 : near) - lean(q, front) * near * (c.end && !front ? 0 : 1)), u * w + (u < 1 ? 0 : lift), z];
    };
    const archAt = f => {
        for (const a of arches) {
            const d = Math.abs(f - a) * c.L;
            if (d < Ra) return c.wheel + Math.sqrt(Ra * Ra - d * d);
        }
        return c.clear;
    };
    const cuts = arches.flatMap(a => (sharp ? [0, 0.3827, 0.7071, 0.9239, 0.9999, 1.001] : [0.2, 0.4, 0.58, 0.74, 0.87, 0.95, 0.999, 1.001]).flatMap(k => [a - k * Ra / c.L, a + k * Ra / c.L]));
    const path = [
        ...(sharp ? [0] : [0, 0.25, 0.5, 0.7, 0.85, 0.95]).map(u => [true, u, 0]),
        ...grid(0, end, sharp ? 1 : 60, [...cuts, ...(sharp ? [...c.belt, ...c.plan].map(p => p[0]) : [0.004, 0.01, 0.025, 0.04, 0.96, 0.975, 0.99, 0.996])]).map(f => [f < 0.5, 1, f]),
        ...(sharp ? [0] : [0.95, 0.85, 0.7, 0.5, 0.25, 0]).map(u => [false, u, end]),
    ];
    const levels = sharp ? [0, 0.14, 1] : [0, 0.1, 0.18, 0.28, 0.4, 0.5, 0.6, 0.7, 0.78, 0.85, 0.91, 0.96, 0.985, 1];
    patch(path.map(([fr, u, f]) => { const g = archAt(f), b = belt(f); return levels.map(t => skin(fr, u, f, g + t * (b - g))); }),
        (r, k) => (k === 0 && archAt(path[r][2]) === c.clear && archAt(path[r + 1][2]) === c.clear ? BLACK : PAINT));

    // Bonnet and boot: a slightly domed deck from shoulder to shoulder.
    const domed = [1, 0.96, 0.9, 0.82, 0.72, 0.6, 0.4, 0.2, 0], dome = sharp ? 0 : 0.04;
    // Front wings stand a little proud of the bonnet.
    const wing = (f, v) => (sharp || c.end ? 0 : 0.022 * Math.exp(-(((v - 0.84) / 0.1) ** 2) - ((f - 0.13) / 0.08) ** 2));
    const deck = grid(0, end, sharp ? 1 : 50, c.belt.map(p => p[0]));
    /** Point of the deck: v 1 at the shoulder, 0 on the centre line. */
    const top = (f, v, lift = 0) => {
        const fr = f < 0.5, p = skin(fr, 1, f, belt(f)), near = Math.max(0, 1 - (fr ? f : end - f) / soft) ** 2, b = c.end && !fr ? 0 : sharp ? 0.02 : 0.05;
        return [p[0] + (fr ? 1 : -1) * b * (1 - v * v), p[1] * v, p[2] + dome * (1 - v ** 4) * (1 - near) + wing(f, v) + lift];
    };
    patch(deck.map(f => domed.map(v => top(f, v))), () => PAINT);
    patch([0.02, end - 0.02].map(f => [[X(f), hw * 0.66, c.clear + 0.03], [X(f), 0, c.clear + 0.03]]), () => BLACK, true);

    // ── cabin ──
    const r0 = c.roof[0][0], r1 = c.roof[c.roof.length - 1][0], mid = (r0 + r1) / 2, tumble = c.tumble ?? 0.44;
    const [s0, s1] = c.screens, [w0, w1, w2] = c.win;
    const posts = c.posts.flatMap(p => [p - 0.007, p + 0.007]);
    const fs = grid(r0, r1, sharp ? 1 : 56, [s0, s1, w0, w1, w2, ...posts, ...(sharp ? [c.hood, c.bed, ...c.roof.map(p => p[0]), ...c.belt.map(p => p[0])] : [])]);
    const bow = sharp || c.end ? 0.02 : 0.11;             // screens curve back towards the pillars
    const shell = fs.map(f => {
        const at = (v, z, y) => [X(f > mid && c.end ? f : mid + (f - mid) * (1 - bow * v * v)), y, z];
        const e = mid + (f - mid) * (1 - bow), zb = belt(e), zc = Math.max(zb - 0.02, curve(c.roof, f, sharp));
        const crown = (sharp ? 0.02 : 0.08) * clamp((zc - zb) / 0.3, 0, 1), ze = zc - crown;
        // Cabin narrows towards the tail and leaves the rear shoulders standing out.
        const yb = curve(c.plan, e, sharp) * hw * shoulder * (sharp || c.end ? 1 : 0.985 - 0.13 * clamp((e - 0.55) / 0.35, 0, 1) ** 1.6);
        const ye = yb - Math.max(0, ze - zb) * tumble, yz = z => yb + (ye - yb) * clamp((z - zb) / Math.max(0.01, ze - zb), 0, 1);
        const lo = zb + 0.025, open = f <= w0 || f >= w2 ? 0 : f <= w1 ? 1 : 1 - ((f - w1) / (w2 - w1)) ** 1.5;
        const hi = lo + Math.max(0, ze - (sharp ? 0.07 : 0.03) - lo) * open, trim = Math.min(hi, lo + 0.022);
        return {
            f, hi: hi - lo,
            side: [zb - 0.04, lo, trim, hi, ze].map(z => at(1, Math.max(z, zb - 0.04), yz(z))),
            top: [1, 0.95, 0.7, 0.4, 0].map(v => at(v, ze + crown * (1 - v * v), ye * v)),
        };
    });
    const mids = fs.slice(1).map((f, i) => (f + fs[i]) / 2);
    patch(shell.map(s => s.side), (r, k) => {
        if (Math.max(shell[r].hi, shell[r + 1].hi) < 0.03 || (k !== 1 && k !== 2)) return PAINT;
        if (k === 1) return c.chrome ? RIM : BLACK;
        return c.posts.some(p => Math.abs(mids[r] - p) < 0.007) ? BLACK : GLASS;
    });
    patch(shell.map(s => s.top), (r, k) => {
        const f = mids[r];
        if (k === 0 || f < (c.hood ?? 0)) return c.softTop && f > s0 ? BLACK : PAINT;
        if (f < s0) return GLASS;
        if (c.bed && f > s1) return f > c.bed && f < 0.97 ? BLACK : PAINT;
        if (f > s1) return GLASS;
        return c.roofPaint ? PAINT : c.softTop ? BLACK : ROOF;
    });
    if (c.end) { const s = shell[shell.length - 1]; patch([[...s.side, ...s.top], [...s.side, ...s.top].map(p => [p[0], 0, p[2]])], () => PAINT, true); }

    // ── details laid on the skin ──
    const ribbon = (front, pts, mat, lift = 0.012) => patch(pts.map(([p, a, b]) => {
        const u = Math.min(1, p), f = front ? Math.max(0, p - 1) * 0.07 : end - Math.max(0, p - 1) * 0.07, z = belt(f);
        return [skin(front, u, f, z - a, lift), skin(front, u, f, z - (a + b) / 2, lift), skin(front, u, f, z - b, lift)];
    }), () => mat, true);
    const dense = pts => pts.flatMap((p, i) => (i ? [1, 2, 3, 4].map(j => p.map((v, n) => pts[i - 1][n] + (v - pts[i - 1][n]) * j / 4)) : [p]));
    const inset = (pts, a, b) => dense(pts).map(([p, t, d]) => [p, t + (d - t) * a, t + (d - t) * b]);
    if (c.head === 'almond' || c.head === 'slim') {       // lens with a light strip along its top edge
        ribbon(true, dense(LAMPS[c.head]), LENS);
        ribbon(true, inset(LAMPS[c.head], 0, 0.38), HEAD, 0.016);
        ribbon(true, inset(LAMPS[c.head].slice(1, 4), 0.55, 0.85), HEAD, 0.016);
    } else ribbon(true, dense(LAMPS[c.head]), HEAD);
    if (c.tail === 'dots') for (const u of [0.5, 0.76]) ribbon(false, [[u, 0.15, 0.2], [u + 0.05, 0.12, 0.23], [u + 0.13, 0.12, 0.23], [u + 0.18, 0.15, 0.2]], TAIL);
    else if (c.tail === 'c' || c.tail === 'c-wide') {     // dark lens with a lit C, open towards the middle
        ribbon(false, dense(LAMPS[c.tail]), DARKRED);
        ribbon(false, inset(LAMPS[c.tail], 0, 0.3), TAIL, 0.016);
        ribbon(false, inset(LAMPS[c.tail].slice(0, 4), 0.72, 1), TAIL, 0.016);
        ribbon(false, inset([[0.95, ...LAMPS[c.tail][2].slice(1)], ...LAMPS[c.tail].slice(2, 4)], 0, 1), TAIL, 0.017);
    } else if (c.tail) ribbon(false, dense(LAMPS[c.tail]), TAIL);
    const nose = belt(0) - c.clear;
    ribbon(true, dense([[0, nose * 0.72, nose * 0.9], [0.55, nose * 0.72, nose * 0.9], [0.8, nose * 0.78, nose * 0.88]]), BLACK, 0.012);
    if (!c.end) { const h = belt(1) - c.clear; 
        ribbon(false, dense([[0, h * 0.76, h * 0.98], [0.8, h * 0.76, h * 0.98], [0.98, h * 0.84, h * 0.98]]), BLACK, 0.016);
        if (!sharp && c.tail !== 'dots') ribbon(false, [[0, 0.24, 0.37], [0.28, 0.24, 0.37]], LINE);   // plate recess
    }

    const strip = (f0, f1, za, zb, mat, lift = 0.005, n = 1) => patch(Array.from({ length: n + 1 }, (_, i) => {
        const z = za + (zb - za) * i / n; return [skin(f0 < 0.5, 1, f0, z, lift), skin(f1 < 0.5, 1, f1, z, lift)];
    }), () => mat, true);
    if (!sharp && !c.end) {                               // bonnet and boot shut lines
        const seam = fv => patch(fv.map(([f, v], i) => { const g = Math.max(0, i - 1), h = Math.min(fv.length - 1, i + 1), along = Math.abs(fv[h][1] - fv[g][1]) > Math.abs(fv[h][0] - fv[g][0]) * 2; return along ? [top(f, v, 0.004), top(f + 0.0025, v, 0.004)] : [top(f, v, 0.004), top(f, v - 0.016, 0.004)]; }), () => LINE, true);
        const cowl = c.roof[0][0];
        seam(Array.from({ length: 25 }, (_, i) => [0.03 + (cowl + 0.03) * i / 24, 0.74 + 0.1 * i / 24]));
        if (c.boot) { seam([0, 0.25, 0.5, 0.7, 0.8].map(v => [c.boot, v])); }
    }
    for (const f of c.doors) {
        const z0 = Math.max(archAt(f - 0.006), archAt(f + 0.006), c.clear + 0.1 * (belt(f) - c.clear)) + 0.03;
        strip(f, f + 0.013 / c.L, z0, belt(f) - 0.012, LINE, 0.005, 8);
    }
    for (const f of c.doors.slice(1)) strip(f - 0.055, f - 0.015, belt(f) - 0.125, belt(f) - 0.1, LINE);
    if (c.scoop) strip(0.645, 0.69, 0.42, 0.72, BLACK, 0.008, 3);

    const ringN = sharp ? 8 : 24;
    for (const a of arches) {
        // Dark wheel housing behind the cut-out, and plastic cladding around it.
        const arc = Array.from({ length: ringN + 1 }, (_, i) => Math.PI * i / ringN);
        const P = (t, r, y) => [X(a) + Math.cos(t) * r, y, c.wheel + Math.sin(t) * r];
        patch(arc.map(t => [P(t, Ra + 0.02, hw * 0.975), P(t, Ra + 0.02, wheelY - ww - 0.02), [X(a), wheelY - ww - 0.02, c.wheel]]), () => BLACK, true);
        if (c.clad) patch(arc.map(t => [Ra - 0.004, Ra + 0.05].map(r => { const p = P(t, r, 0); return skin(a < 0.5, 1, 0.5 - p[0] / c.L, p[2], 0.01); })), () => BLACK, true);
    }

    if (!c.end) {                  // mirrors
        const f = c.win[0] + (sharp ? 0.055 : 0.045), y = curve(c.plan, f, sharp) * hw * shoulder + 0.08, z = belt(f) + 0.09;
        patch(Array.from({ length: 7 }, (_, i) => Array.from({ length: 9 }, (_, j) => {
            const t = Math.PI * i / 6, g = 2 * Math.PI * j / 8;
            return [X(f) + 0.07 * Math.sin(t) * Math.cos(g), y + 0.11 * Math.cos(t), z + 0.065 * Math.sin(t) * Math.sin(g)];
        })), () => (sharp ? BLACK : PAINT), true);
    }

    const box = (f0, f1, y, z0, z1, mat) => {
        const a = X(f1), b = X(f0);
        patch([[[a, 0, z1], [a, y, z1], [a, y, z0]], [[b, 0, z1], [b, y, z1], [b, y, z0]]], () => mat, true);
        patch([[[a, 0, z0], [a, y, z0]], [[a, 0, z1], [a, y, z1]]], () => mat, true);
    };
    if (c.end) {                                          // Semi: bare chassis behind the cab
        box(end - 0.02, 0.99, hw * 0.38, 0.75, 1.0, BLACK);
        box(0.72, 0.9, hw * 0.45, 1.0, 1.12, RIM);
        const x = X(0.99) - 0.01;
        patch([[[x, 0.2, 0.8], [x, 0.42, 0.8]], [[x, 0.2, 0.95], [x, 0.42, 0.95]]], () => TAIL, true);
    }

    for (const a of c.axles) {                            // wheels
        const R = c.wheel, N = 80, y1 = wheelY, y0 = y1 - ww;
        const P = (i, r, y) => { const t = i / N * 2 * Math.PI; return [X(a) + Math.cos(t) * r, y, R + Math.sin(t) * r]; };
        const ring = (...pts) => Array.from({ length: N + 1 }, (_, i) => pts.map(([r, y]) => P(i, r, y)));
        patch(ring([R, y0], [R, y1 - 0.02], [R * 0.96, y1], [R * 0.79, y1]), () => BLACK, true);
        patch(ring([R * 0.79, y1 + 0.002], [R * 0.74, y1 + 0.002]), () => RIM, true);
        // Ten slim spokes over a dark barrel, joined in pairs near the hub.
        patch(ring([R * 0.74, y1 - 0.025], [0, y1 - 0.025]), () => BLACK, true);
        patch(ring([R * 0.74, y1 - 0.004], [R * 0.4, y1], [R * 0.16, y1 - 0.004], [0, y1 - 0.004]), (i, k) => {
            const j = i % 16;
            return k === 2 || (k === 1 ? j > 2 && j < 13 && (j < 7 || j > 8) : j < 5 && j > 1 || j > 10 && j < 14) ? RIM : BLACK;
        }, true);
    }
    return new Float32Array(out);
}

// ── rendering ──────────────────────────────────────────────────────────────
const BODY_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float m;
uniform mat4 uM; uniform mat3 uR; out vec3 vN; out vec3 vP; flat out float vMat;
void main(){ vN = uR * n; vP = p; vMat = m; gl_Position = uM * vec4(p, 1.); }`;
const BODY_FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; flat in float vMat; out vec4 o;
uniform vec3 uPaint; uniform vec3 uEye; uniform float uNight; uniform float uMetal;
void main(){
  vec3 N = normalize(vN); if (dot(N, uEye) < 0.) N = -N;
  vec3 L = normalize(vec3(-.45, .35, .85));
  float dif = max(dot(N, L), 0.), up = N.z * .5 + .5;
  vec3 H = normalize(L + uEye);
  float fres = pow(1. - max(dot(N, uEye), 0.), 4.);
  vec3 rf = reflect(-uEye, N);
  float sky = smoothstep(-.1, .9, rf.z);
  float amb = mix(.62, .5, uNight);
  vec3 c; float a = 1.;
  // What a car reflects outdoors: dark ground, a bright horizon, then sky.
  float env = mix(.12, 1., smoothstep(-.06, .1, rf.z)) * mix(1., .55, smoothstep(.1, .95, rf.z));
  if (vMat < .5) {
    c = uPaint * (amb * (.5 + .5 * up) + .6 * dif);
    c += mix(vec3(.8, .86, .95), vec3(.42, .5, .68), uNight) * env * (.07 + .6 * fres) * (1. + uMetal);
    c += pow(max(dot(N, H), 0.), mix(90., 24., uMetal)) * .6;
    // Dark paint needs brighter reflections to stand out from a dark map.
    float dark = 1. - smoothstep(.1, .4, max(uPaint.r, max(uPaint.g, uPaint.b)));
    float rim = 1. - max(dot(N, uEye), 0.);
    c += dark * vec3(.5, .56, .66) * (.07 * up + .12 * env + .5 * rim * rim) * mix(.6, 1., uNight);
  } else if (vMat < 1.5) {
    c = vec3(.05, .065, .085) + vec3(.34, .44, .56) * sky * (.34 + .9 * fres);
    c += pow(max(dot(N, H), 0.), 90.) * .7;
  } else if (vMat < 2.5) c = vec3(.035) + .09 * dif;
  else if (vMat < 3.5) c = vec3(.62, .64, .67) * (amb + .6 * dif);
  else if (vMat < 4.5) c = vec3(1., .98, .92) * 1.15;
  else if (vMat < 5.5) c = vec3(1., .07, .09) * mix(.85, 1.15, uNight);
  else if (vMat < 6.5) c = vec3(.02, .024, .03) + vec3(.2, .25, .32) * sky * (.1 + .8 * fres);  // glass roof
  else if (vMat < 7.5) c = uPaint * .28;                                                        // shut lines
  else if (vMat < 8.5) c = vec3(.2, .22, .25) + .35 * env;                                     // headlamp lens
  else c = vec3(.34, .02, .03) + .12 * env;                                     // tail lamp lens
  o = vec4(min(c, 1.), a);
}`;
const FX_VS = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 uM; uniform vec4 uRect; out vec2 v;
void main(){ v = q; gl_Position = uM * vec4(mix(uRect.xy, uRect.zw, q * .5 + .5), .02, 1.); }`;
const FX_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform int uKind; uniform vec4 uCol; uniform float uT;
void main(){
  float a = 0.;
  if (uKind == 0) { vec2 b = max(abs(v) - vec2(.62, .4), 0.) / vec2(.38, .6); a = 1. - smoothstep(0., 1., length(b)); }
  else if (uKind == 1) {                                   // headlight cones
    float x = v.x * .5 + .5;
    for (int i = -1; i <= 1; i += 2) {
      float c = float(i) * mix(.13, .2, x), w = mix(.07, .5, x);
      a += exp(-pow((v.y - c) / w, 2.) * 2.2) * pow(1. - x, 1.6) * smoothstep(0., .05, x);
    }
  } else {                                                 // radar ripples
    float r = length(v);
    for (int i = 0; i < 2; i++) { float k = fract(uT + float(i) * .5); a += smoothstep(.07, 0., abs(r - k)) * (1. - k) * .8; }
    a += exp(-r * r * 9.) * .45;
    a *= smoothstep(1., .9, r);
  }
  a = clamp(a, 0., 1.) * uCol.a; o = vec4(uCol.rgb * a, a);
}`;

export function makeProgram(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
        u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
}

export const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/** Column-major 4×4 product, computed in double precision. */
export function mul4(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
}

const meshData = {};

/** Vertex data of a detailed model file; the format is described in models/CREDITS.txt. */
function parseModel(buf) {
    if (new TextDecoder().decode(new Uint8Array(buf, 0, 7)) !== 'TTMCAR1') throw new Error('not a car model');
    const [nv, nt] = new Uint32Array(buf, 8, 2), [unit] = new Float32Array(buf, 16, 1);
    const pos = new Int16Array(buf, 20, nv * 3), nrm = new Int8Array(buf, 20 + nv * 6, nv * 3), mat = new Uint8Array(buf, 20 + nv * 9, nv);
    const idx = new Uint32Array(buf, Math.ceil((20 + nv * 10) / 4) * 4, nt * 3), out = new Float32Array(nt * 21);
    idx.forEach((v, i) => {
        for (let k = 0; k < 3; k++) { out[i * 7 + k] = pos[v * 3 + k] * unit; out[i * 7 + 3 + k] = nrm[v * 3 + k] / 127; }
        out[i * 7 + 6] = mat[v];
    });
    return out;
}

const loading = {};

/**
 * Swaps drawn cars for the detailed models that ship with the app. Until a
 * model has arrived, or if it fails to, the drawn car shows.
 */
export function loadModels(ids) {
    return Promise.all(ids.filter(id => CAR_MODELS[id].credit).map(id => loading[id] ??= (async () => {
        const res = await fetch(new URL(`../models/${id}.car`, import.meta.url));
        if (!res.ok) throw new Error(`model ${id}: HTTP ${res.status}`);
        meshData[id] = parseModel(await res.arrayBuffer());
        for (const key of thumbs.keys()) if (key.startsWith(id + ',')) thumbs.delete(key);
    })().catch(e => { delete loading[id]; console.warn(e); })));
}

export class CarRenderer {
    constructor(gl) {
        this.gl = gl;
        this.body = makeProgram(gl, BODY_VS, BODY_FS);
        this.fx = makeProgram(gl, FX_VS, FX_FS);
        this.meshes = {};
        this.quad = gl.createVertexArray();
        gl.bindVertexArray(this.quad);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf = gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
    }

    #mesh(id) {
        const gl = this.gl, data = meshData[id] ??= buildMesh(CAR_MODELS[id]), old = this.meshes[id];
        if (old?.data === data) return old;
        if (old) { gl.deleteVertexArray(old.vao); gl.deleteBuffer(old.buf); }
        const vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        [[3, 0], [3, 12], [1, 24]].forEach(([n, off], i) => {
            gl.enableVertexAttribArray(i);
            gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off);
        });
        gl.bindVertexArray(null);
        return this.meshes[id] = { data, vao, buf, count: data.length / 7 };
    }

    /**
     * Draws one car into the bound framebuffer (depth buffer required).
     * @param {number[]} m   model → clip, model axes: x forward, y left, z up (m)
     * @param {number} heading radians clockwise from north
     * @param {number[]} eye unit vector from car to camera, east/north/up
     */
    draw(m, heading, eye, { model, paint, glow, night = 0, ripple = null }) {
        const gl = this.gl, c = CAR_MODELS[model], M = new Float32Array(m);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);

        gl.depthMask(false);
        gl.useProgram(this.fx.p);
        gl.bindVertexArray(this.quad);
        gl.uniformMatrix4fv(this.fx.u.uM, false, M);
        const fx = (kind, rect, col, t = 0) => {
            gl.uniform1i(this.fx.u.uKind, kind);
            gl.uniform4fv(this.fx.u.uRect, rect);
            gl.uniform4fv(this.fx.u.uCol, col);
            gl.uniform1f(this.fx.u.uT, t);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        if (ripple !== null) fx(2, [-c.L * 1.5, -c.L * 1.5, c.L * 1.5, c.L * 1.5], [...glow, 0.75], ripple);
        fx(0, [-c.L * 0.66, -c.W * 0.82, c.L * 0.66, c.W * 0.82], [0, 0, 0, 0.5]);
        if (night > 0) fx(1, [c.L * 0.44, -c.W * 1.9, c.L * 2.3, c.W * 1.9], [1, 0.96, 0.84, 0.7 * night]);

        gl.depthMask(true);
        gl.useProgram(this.body.p);
        const mesh = this.#mesh(model), s = Math.sin(heading), k = Math.cos(heading);
        gl.bindVertexArray(mesh.vao);
        gl.uniformMatrix4fv(this.body.u.uM, false, M);
        gl.uniformMatrix3fv(this.body.u.uR, false, [s, k, 0, -k, s, 0, 0, 0, 1]);
        gl.uniform3fv(this.body.u.uPaint, paint);
        gl.uniform3fv(this.body.u.uEye, eye);
        gl.uniform1f(this.body.u.uNight, night);
        gl.uniform1f(this.body.u.uMetal, c.metal ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        gl.bindVertexArray(null);
    }

    destroy() {
        const gl = this.gl;
        gl.deleteProgram(this.body.p); gl.deleteProgram(this.fx.p);
        gl.deleteVertexArray(this.quad); gl.deleteBuffer(this.quadBuf);
        for (const m of Object.values(this.meshes)) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.buf); }
    }
}

// ── thumbnails for the garage ──────────────────────────────────────────────
let studio = null;
const thumbs = new Map();

/** Three-quarter view of a model as a data URL (cached). */
export function carThumbnail(model, paintHex, w = 300, h = 170, az = 1.1, el = 0.24) {
    const key = [model, paintHex, w, h, az, el].join();
    if (thumbs.has(key)) return thumbs.get(key);
    if (!studio) {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
        if (!gl) return '';
        studio = { canvas, gl, cars: new CarRenderer(gl) };
    }
    const { canvas, gl, cars } = studio;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Orthographic three-quarter view from front left.
    const c = CAR_MODELS[model];
    const eye = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
    const right = [-Math.sin(az), Math.cos(az), 0];
    const up = [-Math.sin(el) * Math.cos(az), -Math.sin(el) * Math.sin(az), Math.cos(el)];
    const high = curve(c.roof, 0.5, true);
    const sx = 2 / Math.max(5.6, c.L * 1.06, high * 2.45), sy = sx * w / h, mid = Math.max(0.75, high / 2);
    const m = [
        right[0] * sx, up[0] * sy, -eye[0] * 0.05, 0,
        right[1] * sx, up[1] * sy, -eye[1] * 0.05, 0,
        0, up[2] * sy, -eye[2] * 0.05, 0,
        0, -mid * up[2] * sy, 0, 1,
    ];
    // heading = 90° makes model axes coincide with world axes
    cars.draw(m, Math.PI / 2, eye, { model, paint: hexRgb(paintHex), glow: [0, 0, 0] });
    const url = canvas.toDataURL();
    thumbs.set(key, url);
    return url;
}
