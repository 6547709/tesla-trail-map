// Turns the raw /trips payload into an animatable "journey".
//
// A journey is a pure function of progress u ∈ [0, 1]: trail geometry, car
// poses and statistics can be computed for any u, in any order. Live playback,
// scrubbing and frame-by-frame video export all rely on that.

const R = 6378137;
const WORLD = 2 * Math.PI * R; // metres of the equator = 1 mercator unit
const MAX_VERTICES = 120000;

export const mercX = lng => (lng + 180) / 360;
export const mercY = lat => {
    const s = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};
export const invLng = x => x * 360 - 180;
export const invLat = y => 360 / Math.PI * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;
/** Mercator units per metre at a latitude. */
export const unitsPerMetre = lat => 1 / (WORLD * Math.cos(lat * Math.PI / 180));

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function metresBetween(a, b) {
    const k = Math.PI / 180;
    const x = (b.lng - a.lng) * k * Math.cos((a.lat + b.lat) / 2 * k);
    const y = (b.lat - a.lat) * k;
    return Math.hypot(x, y) * R;
}

/** Index of the last element ≤ v (arr ascending), clamped to [0, n-2]. */
function seek(arr, v) {
    let lo = 0, hi = arr.length - 1;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (arr[mid] <= v) lo = mid; else hi = mid - 1;
    }
    return Math.min(lo, Math.max(0, arr.length - 2));
}

// Ramer–Douglas–Peucker in mercator space, iterative (drives can hold
// thousands of points, recursion would be risky).
function simplify(pts, tol) {
    const n = pts.length;
    if (n < 3) return pts;
    const keep = new Uint8Array(n);
    keep[0] = keep[n - 1] = 1;
    const stack = [[0, n - 1]];
    while (stack.length) {
        const [a, b] = stack.pop();
        const A = pts[a], B = pts[b];
        const dx = B.x - A.x, dy = B.y - A.y, len2 = dx * dx + dy * dy;
        let worst = 0, at = -1;
        for (let i = a + 1; i < b; i++) {
            const P = pts[i];
            const t = len2 ? clamp(((P.x - A.x) * dx + (P.y - A.y) * dy) / len2, 0, 1) : 0;
            const d = Math.hypot(P.x - A.x - t * dx, P.y - A.y - t * dy);
            if (d > worst) { worst = d; at = i; }
        }
        if (worst > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    return pts.filter((_, i) => keep[i]);
}

function parseDrive(raw) {
    const pts = (raw.positions || [])
        .map(p => ({
            lng: p.longitude, lat: p.latitude, t: Date.parse(p.date),
            speed: p.speed ?? null, elev: p.elevation ?? null, batt: p.battery_level ?? null,
        }))
        .filter(p => Number.isFinite(p.lng) && Number.isFinite(p.lat) && Number.isFinite(p.t)
            && !(p.lng === 0 && p.lat === 0))
        .sort((a, b) => a.t - b.t);
    if (pts.length < 2) return null;

    let dist = 0, batt = pts.find(p => p.batt !== null)?.batt ?? null;
    let elev = pts.find(p => p.elev !== null)?.elev ?? null;
    let maxSpeed = 0;
    pts.forEach((p, i) => {
        p.x = mercX(p.lng);
        p.y = mercY(p.lat);
        if (i) {
            const d = metresBetween(pts[i - 1], p);
            dist += d;
            if (p.speed === null) {
                const dt = (p.t - pts[i - 1].t) / 1000;
                p.speed = dt > 0 ? Math.min(250, d / dt * 3.6) : pts[i - 1].speed;
            }
        } else if (p.speed === null) p.speed = 0;
        p.d = dist;
        p.batt = batt = p.batt ?? batt;
        p.elev = elev = p.elev ?? elev;
        maxSpeed = Math.max(maxSpeed, p.speed);
    });
    if (dist < 1) return null;
    return {
        carId: raw.car_id ?? 0, id: raw.drive_id, pts, dist, maxSpeed,
        start: pts[0].t, end: pts[pts.length - 1].t,
    };
}

// ── privacy ────────────────────────────────────────────────────────────────
// Hides everything near the places where drives begin and end. The circles are
// pushed off-centre by a stable pseudo-random offset, otherwise the centre of
// the visible gap would itself point at the front door.
function maskEndpoints(drives, radius) {
    const zones = [];
    for (const d of drives) {
        for (const p of [d.pts[0], d.pts[d.pts.length - 1]]) {
            if (zones.some(z => metresBetween(z.anchor, p) < radius * 0.3)) continue;
            const h = Math.sin(p.lng * 12.9898 + p.lat * 78.233) * 43758.5453;
            const a = (h - Math.floor(h)) * 2 * Math.PI;
            const off = radius * (0.2 + 0.2 * Math.abs(Math.sin(h)));
            const k = 180 / Math.PI / R;
            zones.push({
                anchor: p,
                lat: p.lat + Math.sin(a) * off * k,
                lng: p.lng + Math.cos(a) * off * k / Math.cos(p.lat * Math.PI / 180),
            });
        }
    }
    // Coarse grid so that a year of drives stays cheap to test.
    const cell = 0.02, grid = new Map();
    const key = (i, j) => i + ':' + j;
    for (const z of zones) {
        const i = Math.floor(z.lng / cell), j = Math.floor(z.lat / cell);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            const k = key(i + a, j + b);
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(z);
        }
    }
    for (const d of drives) for (const p of d.pts) {
        const near = grid.get(key(Math.floor(p.lng / cell), Math.floor(p.lat / cell)));
        p.hidden = !!near && near.some(z => metresBetween(z, p) < radius);
    }
}

// How many different drives pass through each ~60 m cell: daily commutes glow
// brighter than one-off trips.
function computeHeat(drives) {
    const size = 60 / WORLD * 1.2;
    const cells = new Map();
    const id = p => Math.floor(p.x / size) * 4194304 + Math.floor(p.y / size) % 4194304;
    drives.forEach((d, n) => {
        for (const p of d.pts) {
            p.cell = id(p);
            const c = cells.get(p.cell);
            if (!c) cells.set(p.cell, { last: n, count: 1 });
            else if (c.last !== n) { c.last = n; c.count++; }
        }
    });
    let max = 1;
    for (const c of cells.values()) max = Math.max(max, c.count);
    const k = 1 / Math.log(1 + max);
    for (const d of drives) for (const p of d.pts) {
        p.heat = max > 1 ? Math.log(1 + cells.get(p.cell).count) * k : 0.6;
    }
}

/**
 * @param {Array} raw            data[] of /trips
 * @param {object} opt
 * @param {boolean} opt.together every drive grows at the same time ("light painting")
 * @param {number}  opt.privacy  radius in metres hidden around drive ends, 0 = off
 * @returns {Journey|null}
 */
export function buildJourney(raw, { together = false, privacy = 0 } = {}) {
    let drives = raw.map(parseDrive).filter(Boolean).sort((a, b) => a.start - b.start);
    if (!drives.length) return null;

    // Mask before simplifying: afterwards a hidden stretch may have no vertex
    // of its own left and the line would run straight through it.
    if (privacy > 0) maskEndpoints(drives, privacy);
    const totalRaw = drives.reduce((s, d) => s + d.pts.length, 0);
    for (let tol = 2 / WORLD; ; tol *= 2) {
        const out = drives.map(d => simplifyKeepingMask(d.pts, tol));
        const n = out.reduce((s, p) => s + p.length, 0);
        if (n <= MAX_VERTICES || tol > 1e-4) {
            drives.forEach((d, i) => { d.pts = out[i]; });
            break;
        }
    }
    computeHeat(drives);
    return new Journey(drives, together, totalRaw);
}

function simplifyKeepingMask(pts, tol) {
    const out = [];
    for (let i = 0; i < pts.length;) {
        let j = i;
        while (j + 1 < pts.length && !!pts[j + 1].hidden === !!pts[i].hidden) j++;
        for (const p of simplify(pts.slice(i, j + 1), tol)) out.push(p);
        i = j + 1;
    }
    return out;
}

export class Journey {
    constructor(drives, together, pointCount) {
        this.drives = drives;
        this.together = together;
        this.pointCount = pointCount;
        this.cars = [];
        const byCar = new Map();
        for (const d of drives) {
            if (!byCar.has(d.carId)) byCar.set(d.carId, []);
            byCar.get(d.carId).push(d);
        }
        for (const [id, list] of [...byCar].sort((a, b) => a[0] - b[0])) {
            this.cars.push({ id, drives: list, dist: list.reduce((s, d) => s + d.dist, 0) });
        }
        // The camera follows the car with the most kilometres.
        this.lead = this.cars.reduce((a, b) => (b.dist > a.dist ? b : a));

        if (together) this.#timeTogether(); else this.#timeInSequence();

        let w = Infinity, e = -Infinity, n = Infinity, s = -Infinity, visible = 0;
        for (const d of drives) for (const p of d.pts) {
            if (p.hidden) continue;
            visible++;
            w = Math.min(w, p.x); e = Math.max(e, p.x);
            n = Math.min(n, p.y); s = Math.max(s, p.y);
        }
        this.visible = visible;
        if (!visible) { w = e = drives[0].pts[0].x; n = s = drives[0].pts[0].y; }
        this.box = { w, e, n, s };
        this.bounds = [[invLng(w), invLat(s)], [invLng(e), invLat(n)]];
        this.origin = [(w + e) / 2, (n + s) / 2];

        let up = 0;
        for (const d of drives) for (let i = 1; i < d.pts.length; i++) {
            const g = d.pts[i].elev - d.pts[i - 1].elev;
            if (g > 0) up += g;
        }
        const seconds = drives.reduce((a, d) => a + (d.end - d.start) / 1000, 0);
        const dist = drives.reduce((a, d) => a + d.dist, 0);
        this.stats = {
            drives: drives.length, dist, seconds, climb: up,
            maxSpeed: drives.reduce((a, d) => Math.max(a, d.maxSpeed), 0),
            avgSpeed: seconds ? dist / seconds * 3.6 : 0,
            start: drives[0].start, end: drives.reduce((a, d) => Math.max(a, d.end), 0),
        };
        // Scale for speed colouring: the fastest 2 % must not wash out the rest.
        const sp = [];
        const step = Math.max(1, Math.floor(drives.reduce((a, d) => a + d.pts.length, 0) / 5000));
        let k = 0;
        for (const d of drives) for (const p of d.pts) if (k++ % step === 0) sp.push(p.speed);
        sp.sort((a, b) => a - b);
        this.speedScale = Math.max(60, Math.ceil(sp[Math.floor(sp.length * 0.98)] / 20) * 20);
    }

    // One drive after another, each car on its own track, all cars finishing
    // together. Mixing distance and time keeps real speed changes visible
    // without freezing the animation in every traffic jam.
    #timeInSequence() {
        for (const car of this.cars) {
            const secs = car.drives.reduce((a, d) => a + (d.end - d.start), 0) || 1;
            let acc = 0;
            for (const d of car.drives) {
                const dur = d.end - d.start;
                const weight = 0.75 * d.dist / car.dist + 0.25 * dur / secs;
                d.u0 = acc;
                const t0 = d.pts[0].t;
                d.us = d.pts.map(p => acc + 0.75 * p.d / car.dist + 0.25 * (p.t - t0) / secs);
                acc += weight;
                d.u1 = acc;
            }
            for (const d of car.drives) {       // absorb rounding, end exactly at 1
                d.us = d.us.map(u => u / acc);
                d.u0 /= acc; d.u1 /= acc;
            }
            car.starts = car.drives.map(d => d.u0);
            let km = 0, s = 0;
            for (const d of car.drives) { d.distBefore = km; d.secBefore = s; km += d.dist; s += (d.end - d.start) / 1000; }
        }
    }

    // Everything sets off almost at once; long drives keep growing longest.
    #timeTogether() {
        const far = this.drives.reduce((a, d) => Math.max(a, d.dist), 1);
        const n = this.drives.length;
        this.drives.forEach((d, i) => {
            d.u0 = n > 1 ? 0.3 * i / (n - 1) : 0;
            d.u1 = Math.min(1, d.u0 + Math.max(0.12, 0.7 * Math.sqrt(d.dist / far)));
            if (n === 1) d.u1 = 1;
            d.us = d.pts.map(p => lerp(d.u0, d.u1, p.d / d.dist));
        });
    }

    /** Interpolated sample of one drive at progress u. */
    sampleDrive(d, u) {
        const i = seek(d.us, u);
        const a = d.pts[i], b = d.pts[i + 1];
        const f = clamp((u - d.us[i]) / (d.us[i + 1] - d.us[i] || 1), 0, 1);
        return {
            i, f, drive: d,
            x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f),
            z: lerp(a.z || 0, b.z || 0, f),
            speed: lerp(a.speed, b.speed, f), elev: a.elev === null ? null : lerp(a.elev, b.elev ?? a.elev, f),
            batt: a.batt, t: lerp(a.t, b.t, f), d: lerp(a.d, b.d, f),
            hidden: !!(a.hidden || b.hidden),
        };
    }

    /** Pose of one car at progress u (sequential timing only). */
    sampleCar(car, u) {
        u = clamp(u, 0, 1);
        const d = car.drives.length > 1 ? car.drives[seekDrive(car.starts, u)] : car.drives[0];
        const s = this.sampleDrive(d, u);
        s.total = d.distBefore + s.d;
        s.seconds = d.secBefore + (s.t - d.start) / 1000;
        return s;
    }

    /**
     * Direction of travel, measured over ±reach metres so that an enlarged car
     * steers smoothly instead of twitching with every GPS sample.
     */
    heading(s, reach) {
        const at = target => {
            const pts = s.drive.pts;
            let i = s.i;
            while (i > 0 && pts[i].d > target) i--;
            while (i < pts.length - 2 && pts[i + 1].d < target) i++;
            const a = pts[i], b = pts[i + 1];
            const f = clamp((target - a.d) / (b.d - a.d || 1), 0, 1);
            return [lerp(a.x, b.x, f), lerp(a.y, b.y, f)];
        };
        const [ax, ay] = at(Math.max(0, s.d - reach));
        const [bx, by] = at(Math.min(s.drive.dist, s.d + reach));
        return Math.atan2(bx - ax, ay - by); // 0 = north, clockwise
    }

    /** Aggregate numbers for the HUD at progress u. */
    statsAt(u) {
        if (!this.together) {
            const s = this.sampleCar(this.lead, u);
            let dist = s.total, seconds = s.seconds;
            for (const c of this.cars) if (c !== this.lead) {
                const o = this.sampleCar(c, u);
                dist += o.total; seconds += o.seconds;
            }
            return { speed: s.speed, batt: s.batt, elev: s.elev, time: s.t, dist, seconds, done: null };
        }
        let dist = 0, seconds = 0, done = 0;
        for (const d of this.drives) {
            const f = clamp((u - d.u0) / (d.u1 - d.u0 || 1), 0, 1);
            dist += d.dist * f;
            seconds += (d.end - d.start) / 1000 * f;
            if (f > 0) done++;
        }
        return { speed: null, batt: null, elev: null, time: null, dist, seconds, done };
    }
}

function seekDrive(starts, u) {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= u) lo = mid; else hi = mid - 1;
    }
    return lo;
}
