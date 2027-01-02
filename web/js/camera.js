// Camera moves as a pure function of time, so export repeats playback exactly.
import { clamp, lerp, smooth, invLng, invLat, mercX, mercY } from './data.js';

const EARTH_PX = 40075016.686 / 512;
const DEG = 180 / Math.PI;

/** Repeated box blur ≈ gaussian; edges are clamped. */
function blur(arr, r) {
    r = Math.round(r);
    if (r < 1) return arr;
    for (let pass = 0; pass < 3; pass++) {
        const n = arr.length, out = new Float64Array(n);
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += arr[clamp(i, 0, n - 1)];
        for (let i = 0; i < n; i++) {
            out[i] = sum / (2 * r + 1);
            sum += arr[clamp(i + r + 1, 0, n - 1)] - arr[clamp(i - r, 0, n - 1)];
        }
        arr = out;
    }
    return arr;
}

/** Seconds before and after the drive itself. */
export const INTRO = { cinematic: 2.2, follow: 0.6, overview: 0.6 };
export const OUTRO = { cinematic: 4.2, follow: 3.6, overview: 3.2 };

export class CameraPath {
    /**
     * @param {object} o
     * @param {'cinematic'|'follow'|'overview'} o.mode
     * @param {number} o.run      seconds the cars are moving
     * @param {number} [o.clip]   fixed total length in seconds, overrides run
     * @param {number} o.width    viewport in CSS px
     * @param {number} o.height
     * @param {object} o.insets   px covered by UI: {top,right,bottom,left}
     * @param {number} [o.tilt]   camera pitch while driving, for looks with a horizon
     * @param {boolean} o.relief  3D terrain: keep the camera higher and tilted
     */
    constructor(map, journey, o) {
        Object.assign(this, o);
        this.journey = journey;
        if (journey.together && this.mode !== 'overview') this.mode = 'overview';
        // A clip of fixed length gives at most 45 % to opening and closing.
        const edge = INTRO[this.mode] + OUTRO[this.mode];
        const k = o.clip ? Math.min(1, 0.45 * o.clip / edge) : 1;
        if (o.clip) this.run = o.clip - edge * k;
        this.intro = INTRO[this.mode] * k;
        this.outro = OUTRO[this.mode] * k;
        this.total = this.intro + this.run + this.outro;
        this.home = this.#overview();
        if (this.mode !== 'overview') this.#track();
    }

    // Fit by hand rather than with map.cameraForBounds: that depends on the
    // live transform, and export sizes differ from the screen.
    #overview() {
        const { box } = this.journey, I = this.insets;
        const w = Math.max(80, this.width - I.left - I.right), h = Math.max(80, this.height - I.top - I.bottom);
        const spanX = Math.max(box.e - box.w, 2e-6), spanY = Math.max(box.s - box.n, 2e-6);
        const tilt = this.relief ? 52 : this.mode === 'cinematic' ? 30 : 0;
        const squash = Math.cos(tilt / DEG);
        const fit = Math.min(w / spanX, h / (spanY * Math.max(squash, 0.55))) / 512;
        const zoom = Math.min(15.5, Math.log2(fit) - (tilt ? 0.35 : 0));
        // Shift the centre so that the route sits in the uncovered area.
        const px = 1 / (512 * 2 ** zoom);
        return {
            x: (box.w + box.e) / 2 + (I.right - I.left) / 2 * px,
            y: (box.n + box.s) / 2 + (I.bottom - I.top) / 2 * px,
            zoom, bearing: 0, pitch: tilt,
        };
    }

    #track() {
        const N = Math.min(3000, Math.max(200, Math.round(this.run * 30)));
        this.N = N;
        const perSec = N / this.run, j = this.journey, lead = j.lead;
        let xs = new Float64Array(N + 1), ys = new Float64Array(N + 1);
        // Hidden stretches keep the last visible place, so a shared video does
        // not pan over an address that the trail itself leaves out.
        let last = null;
        for (let i = 0; i <= N; i++) {
            const s = j.sampleCar(lead, i / N);
            if (!s.hidden) {
                if (!last) for (let k = 0; k < i; k++) { xs[k] = s.x; ys[k] = s.y; }
                last = s;
            }
            if (last) { xs[i] = last.x; ys[i] = last.y; }
        }
        if (!last) { xs.fill(this.home.x); ys.fill(this.home.y); }

        // Zoom out as far as needed for the ground to pass at a readable pace.
        const side = (this.width + this.height) / 2;
        const pace = side * (this.mode === 'follow' ? 0.27 : 0.42);
        const vel = new Float64Array(N + 1);
        for (let i = 1; i <= N; i++) vel[i] = Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]) * perSec;
        vel[0] = vel[1];
        const v = blur(vel, 1.6 * perSec);
        const top = this.relief ? 13.4 : this.mode === 'follow' ? 15.6 : 16;
        let zs = Float64Array.from(v, k => clamp(Math.log2(pace / Math.max(k, 1e-12) / 512), this.home.zoom + 0.2, Math.max(top, this.home.zoom + 0.2)));
        this.zs = blur(zs, 1.4 * perSec);

        const bx = blur(xs, 0.9 * perSec), by = blur(ys, 0.9 * perSec);
        const reach = Math.max(1, Math.round(0.5 * perSec));
        const br = new Float64Array(N + 1);
        let prev = 0;
        for (let i = 0; i <= N; i++) {
            const a = Math.max(0, i - reach), b = Math.min(N, i + reach);
            const dx = bx[b] - bx[a], dy = by[b] - by[a];
            let h = Math.hypot(dx, dy) < 1e-10 ? prev : Math.atan2(dx, -dy) * DEG;
            if (i) h = prev + ((h - prev) % 360 + 540) % 360 - 180;
            br[i] = prev = h;
        }
        this.bs = blur(br, 1.3 * perSec);
        this.xs = blur(xs, 0.22 * perSec);
        this.ys = blur(ys, 0.22 * perSec);
    }

    progress(t) { return clamp((t - this.intro) / this.run, 0, 1); }

    #chase(t, u) {
        const f = u * this.N, i = Math.min(this.N - 1, Math.floor(f)), k = f - i;
        const at = arr => lerp(arr[i], arr[i + 1], k);
        const cine = this.mode === 'cinematic';
        return {
            x: at(this.xs), y: at(this.ys), zoom: at(this.zs),
            bearing: cine ? at(this.bs) * 1 + 16 * Math.sin(t * 0.32) : 0,
            pitch: cine ? (this.tilt || 58) + (this.tilt ? 1.5 : 4) * Math.sin(t * 0.21) : this.relief ? 50 : 38,
            // Car in the lower third: more road ahead than behind.
            drop: cine ? (this.tilt ? 0.2 : 0.1) : 0,
        };
    }

    /** @returns options for map.jumpTo at time t seconds */
    at(t) {
        const u = this.progress(t);
        let c;
        if (this.mode === 'overview') {
            c = { ...this.home, drop: 0 };
            const end = smooth((t - this.intro - this.run) / this.outro);
            if (this.relief) c.bearing = (t - this.total / 2) * 1.6;
            c.zoom -= 0.06 * (1 - end);
        } else {
            const chase = this.#chase(t, u);
            const wIn = this.mode === 'cinematic' ? smooth(t / this.intro) : 1;
            const wOut = smooth((t - this.intro - this.run) / (this.outro * 0.62));
            const k = wIn * (1 - wOut);
            // Going home, unwind the bearing the short way round.
            const home = { ...this.home, drop: 0 };
            home.bearing = Math.round(chase.bearing / 360) * 360 + (this.mode === 'cinematic' ? (t - this.total) * 1.2 : 0);
            const zoom = lerp(home.zoom, chase.zoom, k);
            // Interpolating the centre by scale keeps the target on screen
            // while zooming, instead of swooping across the map.
            const s = z => 2 ** -z;
            const span = s(home.zoom) - s(chase.zoom);
            const w = Math.abs(span) < 1e-12 ? k : clamp((s(home.zoom) - s(zoom)) / span, 0, 1);
            c = {
                x: lerp(home.x, chase.x, w), y: lerp(home.y, chase.y, w), zoom,
                bearing: lerp(home.bearing, chase.bearing, k), pitch: lerp(home.pitch, chase.pitch, k), drop: chase.drop * k,
            };
        }
        const I = this.insets, H = this.height;
        return {
            center: [invLng(c.x), invLat(c.y)], zoom: c.zoom, bearing: c.bearing, pitch: c.pitch,
            padding: {
                left: 0, right: 0, bottom: 0,
                top: Math.max(0, c.drop * 2 * H - (I.bottom - I.top) * (c.drop ? 1 : 0)),
            },
        };
    }

    /** Ground metres per CSS pixel at a camera position. */
    static metresPerPixel(lat, zoom) { return EARTH_PX * Math.cos(lat / DEG) / 2 ** zoom; }
}
export { mercX, mercY };
