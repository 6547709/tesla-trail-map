// Procedural low-poly models of the cars Tesla has sold. Every body is lofted
// from a handful of side-view and plan-view control points in real metres, so
// proportions between models are right and no licensed artwork is involved.

// Curves are [position from nose 0 → tail 1, value]. belt/roof are heights in
// metres, plan is the half-width as a fraction of the full half-width.
const PLAN = [[0, 0.5], [0.012, 0.68], [0.04, 0.84], [0.09, 0.94], [0.2, 1], [0.8, 1], [0.93, 0.95], [0.985, 0.85], [1, 0.72]];

const M3 = {
    L: 4.72, W: 1.85, clear: 0.15, wheel: 0.335, axles: [0.178, 0.787], plan: PLAN,
    belt: [[0, 0.5], [0.03, 0.66], [0.12, 0.8], [0.27, 0.94], [0.5, 0.97], [0.8, 1.04], [0.93, 1.09], [0.985, 1.05], [1, 0.9]],
    roof: [[0.265, 0.94], [0.345, 1.19], [0.43, 1.4], [0.52, 1.44], [0.64, 1.4], [0.78, 1.24], [0.9, 1.08]],
    lamps: 'almond', tail: 'c',
};
const MY = {
    L: 4.75, W: 1.92, clear: 0.17, wheel: 0.36, axles: [0.177, 0.785], plan: PLAN,
    belt: [[0, 0.56], [0.03, 0.75], [0.12, 0.9], [0.25, 1.05], [0.5, 1.07], [0.8, 1.13], [0.95, 1.16], [0.985, 1.1], [1, 0.92]],
    roof: [[0.245, 1.04], [0.325, 1.32], [0.42, 1.57], [0.52, 1.62], [0.68, 1.58], [0.82, 1.44], [0.96, 1.16]],
    lamps: 'almond', tail: 'c',
};

export const CAR_MODELS = {
    m3: { name: 'Model 3', years: '2017–2023', ...M3 },
    m3h: { name: 'Model 3', tag: { zh: '焕新版', en: 'Highland' }, years: '2023–', ...M3, lamps: 'slim', tail: 'c-wide' },
    my: { name: 'Model Y', years: '2020–2024', ...MY },
    myj: { name: 'Model Y', tag: { zh: '焕新版', en: 'Juniper' }, years: '2025–', ...MY, L: 4.79, lamps: 'bar', tail: 'bar' },
    myl: {
        name: 'Model Y L', tag: { zh: '六座', en: '6 seats' }, years: '2025–', ...MY, L: 4.98, lamps: 'bar', tail: 'bar', axles: [0.17, 0.781],
        roof: [[0.235, 1.04], [0.315, 1.34], [0.4, 1.61], [0.5, 1.67], [0.72, 1.64], [0.86, 1.5], [0.97, 1.18]],
    },
    ms: {
        name: 'Model S', years: '2012–2026', L: 5.02, W: 1.96, clear: 0.13, wheel: 0.355, axles: [0.185, 0.775], plan: PLAN,
        belt: [[0, 0.55], [0.03, 0.66], [0.12, 0.8], [0.29, 0.94], [0.5, 0.96], [0.8, 1.03], [0.94, 1.08], [0.985, 1.03], [1, 0.86]],
        roof: [[0.28, 0.93], [0.37, 1.19], [0.46, 1.39], [0.55, 1.43], [0.66, 1.39], [0.8, 1.22], [0.93, 1.07]],
        lamps: 'slim', tail: 'c-wide',
    },
    mx: {
        name: 'Model X', years: '2015–2026', L: 5.06, W: 2.0, clear: 0.18, wheel: 0.375, axles: [0.18, 0.766], plan: PLAN,
        belt: [[0, 0.66], [0.03, 0.78], [0.12, 0.93], [0.24, 1.06], [0.5, 1.09], [0.8, 1.16], [0.95, 1.2], [0.985, 1.12], [1, 0.92]],
        roof: [[0.2, 1.03], [0.3, 1.36], [0.41, 1.62], [0.52, 1.68], [0.68, 1.64], [0.83, 1.48], [0.97, 1.2]],
        lamps: 'slim', tail: 'c-wide',
    },
    ct: {
        name: 'Cybertruck', years: '2023–', L: 5.68, W: 2.03, clear: 0.24, wheel: 0.44, axles: [0.16, 0.8], sharp: true, tumble: 0.34, metal: true,
        plan: [[0, 0.94], [0.02, 0.98], [0.1, 1], [0.94, 1], [1, 0.95]],
        belt: [[0, 0.98], [0.02, 1.06], [0.24, 1.2], [1, 1.28]],
        roof: [[0.0, 0.98], [0.02, 1.06], [0.24, 1.3], [0.43, 1.79], [0.96, 1.36], [1, 1.28]],
        glass: [0.17, 0.62], lamps: 'bar', tail: 'bar',
    },
    semi: {
        name: 'Semi', years: '2022–', L: 7.0, W: 2.5, clear: 0.32, wheel: 0.52, axles: [0.17, 0.72, 0.9], tumble: 0.05, wheelWidth: 0.34,
        bodyEnd: 0.66,
        plan: [[0, 0.5], [0.03, 0.68], [0.1, 0.88], [0.2, 1], [1, 1]],
        belt: [[0, 0.95], [0.03, 1.25], [0.09, 1.6], [0.2, 2.0], [0.34, 2.05], [0.46, 3.3], [1, 3.6]],
        roof: [[0.06, 1.45], [0.14, 2.25], [0.24, 2.95], [0.36, 3.3], [0.6, 3.6], [1, 3.62]],
        glass: [0.05, 0.5], lamps: 'slim', tail: 'c',
    },
    roadster: {
        name: 'Roadster', tag: { zh: '初代', en: '1st gen' }, years: '2008–2012', L: 3.95, W: 1.85, clear: 0.13, wheel: 0.31, axles: [0.2, 0.795],
        plan: [[0, 0.5], [0.04, 0.72], [0.12, 0.92], [0.22, 1], [0.45, 0.94], [0.72, 1], [0.92, 0.94], [1, 0.76]],
        belt: [[0, 0.42], [0.04, 0.55], [0.2, 0.76], [0.36, 0.78], [0.6, 0.86], [0.78, 0.92], [0.95, 0.88], [1, 0.72]],
        roof: [[0.34, 0.77], [0.42, 0.98], [0.5, 1.11], [0.6, 1.13], [0.7, 1.05], [0.84, 0.9]],
        lamps: 'almond', tail: 'dots',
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
const PAINT = 0, GLASS = 1, BLACK = 2, RIM = 3, HEAD = 4, TAIL = 5;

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
    const tri = (a, b, d, na, nb, nd, mat) => {
        for (const [p, n] of [[a, na], [b, nb], [d, nd]]) out.push(p[0], p[1], p[2], n[0], n[1], n[2], mat);
    };
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
    const quad = (a, b, d, e, mat) => {
        const n = norm(cross(sub(b, a), sub(d, a)));
        tri(a, b, d, n, n, n, mat); tri(a, d, e, n, n, n, mat);
    };
    const X = f => (0.5 - f) * c.L; // nose at +x
    const hw = c.W / 2, tumble = c.tumble ?? 0.5;

    // Stations, denser at nose and tail where the shape changes quickly.
    const end = c.bodyEnd ?? 1;
    let st = [];
    for (let i = 0; i <= 44; i++) { const t = i / 44; st.push((t + 0.06 * Math.sin(2 * Math.PI * t) * -1) * end); }
    if (c.sharp) st = [...new Set([...c.belt, ...c.roof, ...c.plan].map(p => p[0]).concat(c.glass))].sort((a, b) => a - b);

    const lampH = { almond: 0.12, slim: 0.075, bar: 0.05 }[c.lamps];
    const ring = f => {
        const zb = curve(c.belt, f, c.sharp);
        const inRoof = f >= c.roof[0][0] && f <= c.roof[c.roof.length - 1][0];
        const zr = inRoof ? Math.max(zb, curve(c.roof, f, c.sharp)) : zb;
        const w = curve(c.plan, f, c.sharp) * hw, g = c.clear + 0.1 * Math.max(0, 1 - f / 0.06), up = zr - zb;
        const yBelt = w * 0.9, yRoof = Math.max(w * 0.35, yBelt - up * tumble), x = X(f);
        const pts = [
            [x, w * 0.84, g], [x, w * 0.985, g + 0.1], [x, w, g + (zb - g) * 0.5], [x, w * 0.995, zb - 0.05 - lampH], [x, w * 0.97, zb - 0.05],
            [x, yBelt, zb], [x, yRoof, zr], [x, yRoof - 0.06, zr + 0.015], [x, 0, zr + (c.sharp ? 0.015 : 0.035)],
        ];
        return { f, up, pts };
    };
    const rings = st.map(ring);
    // Lamps are bands of the skin itself, so they wrap around the corners.
    const lampTo = { almond: 0.085, slim: 0.075, bar: 0.03 }[c.lamps];
    const tailFrom = { c: 0.94, 'c-wide': 0.93, bar: 0.965, dots: 2 }[c.tail];
    const K = rings[0].pts.length;
    for (const side of [1, -1]) {
        const at = (r, k) => { const p = rings[r].pts[k]; return [p[0], p[1] * side, p[2]]; };
        for (let k = 0; k < K - 1; k++) {
            const nrm = r => {
                const a = at(Math.max(0, r - 1), k), b = at(Math.min(rings.length - 1, r + 1), k);
                const n = norm(cross(sub(at(r, k + 1), at(r, k)), sub(b, a)));
                return side > 0 ? n : n.map(v => -v);
            };
            for (let r = 0; r < rings.length - 1; r++) {
                const A = rings[r], B = rings[r + 1], mid = (A.f + B.f) / 2;
                const cabin = c.glass
                    ? mid > c.glass[0] && mid < c.glass[1]
                    : Math.max(A.up, B.up) > 0.05;
                const lit = k === 3 && (mid < lampTo ? HEAD : mid > tailFrom && !c.bodyEnd ? TAIL : 0);
                const mat = lit || ((k === 5 || k === 7) && cabin ? GLASS : k === 0 ? BLACK : PAINT);
                let n0 = nrm(r), n1 = nrm(r + 1);
                if (c.sharp) {
                    n0 = norm(cross(sub(at(r, k + 1), at(r, k)), sub(at(r + 1, k), at(r, k))));
                    if (side < 0) n0 = n0.map(v => -v);
                    n1 = n0;
                }
                tri(at(r, k), at(r + 1, k), at(r + 1, k + 1), n0, n1, n1, mat);
                tri(at(r, k), at(r + 1, k + 1), at(r, k + 1), n0, n1, n0, mat);
            }
        }
        // nose and tail caps
        for (const [r, n] of [[0, [1, 0, 0.1]], [rings.length - 1, [-1, 0, 0.1]]]) {
            const o = [rings[r].pts[0][0], 0, c.clear];
            for (let k = 0; k < K - 1; k++) tri(o, at(r, k), at(r, k + 1), n, n, n, k === 0 ? BLACK : PAINT);
        }
    }

    const box = (f0, f1, y0, y1, z0, z1, mat) => {
        const a = X(f1), b = X(f0);
        quad([a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1], mat);
        quad([b, y0, z0], [b, y1, z0], [b, y1, z1], [b, y0, z1], mat);
        quad([a, y1, z0], [a, y0, z0], [a, y0, z1], [a, y1, z1], mat);
        quad([a, y1, z0], [a, y1, z1], [b, y1, z1], [b, y1, z0], mat);
        quad([a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1], mat);
    };
    const z = f => curve(c.belt, f, c.sharp);
    const wAt = f => curve(c.plan, f, c.sharp) * hw;
    if (c.bodyEnd) {                                   // Semi: bare chassis behind the cab
        box(c.bodyEnd - 0.02, 0.99, -hw * 0.38, hw * 0.38, 0.75, 1.0, BLACK);
        box(0.72, 0.9, -hw * 0.45, hw * 0.45, 1.0, 1.12, RIM);
    }
    // The parts of the lamps that face straight ahead or back.
    const face = (front, from, to, top, h, mat) => {
        const f = front ? 0 : end, x = X(f) + (front ? 0.012 : -0.012), w = wAt(f) * 0.985;
        for (const s of [1, -1]) quad([x, s * from * w, top - h], [x, s * to * w, top - h], [x, s * to * w, top], [x, s * from * w, top], mat);
    };
    const nose = z(0) - 0.05, stern = z(end) - 0.05;
    face(true, { almond: 0.66, slim: 0.55, bar: 0 }[c.lamps], 1, nose, lampH, HEAD);
    if (c.bodyEnd) {
        const x = X(0.99) - 0.01;
        for (const s of [1, -1]) quad([x, s * 0.2, 0.8], [x, s * 0.42, 0.8], [x, s * 0.42, 0.95], [x, s * 0.2, 0.95], TAIL);
    } else if (c.tail === 'dots') {
        face(false, 0.42, 0.6, stern, 0.13, TAIL); face(false, 0.72, 0.9, stern, 0.13, TAIL);
    } else face(false, { c: 0.5, 'c-wide': 0.3, bar: 0 }[c.tail], 1, stern, lampH, TAIL);

    for (const s of [1, -1]) {
        // wheels
        const R = c.wheel, ww = c.wheelWidth ?? 0.24;
        for (const ax of c.axles) {
            const cx = X(ax), y1 = s * (hw + 0.015), y0 = s * (hw + 0.015 - ww), N = 20;
            for (let i = 0; i < N; i++) {
                const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI;
                const P = (t, r, y) => [cx + Math.cos(t) * r, y, R + Math.sin(t) * r];
                const nA = [Math.cos(a), 0, Math.sin(a)], nB = [Math.cos(b), 0, Math.sin(b)], nS = [0, s, 0];
                tri(P(a, R, y0), P(b, R, y0), P(b, R, y1), nA, nB, nB, BLACK);
                tri(P(a, R, y0), P(b, R, y1), P(a, R, y1), nA, nB, nA, BLACK);
                tri(P(a, R * 0.72, y1), P(b, R, y1), P(a, R, y1), nS, nS, nS, BLACK);
                tri(P(a, R * 0.72, y1), P(b, R * 0.72, y1), P(b, R, y1), nS, nS, nS, BLACK);
                tri([cx, y1, R], P(a, R * 0.72, y1), P(b, R * 0.72, y1), nS, nS, nS, i % 4 < 2 ? RIM : BLACK);
            }
        }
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
  if (vMat < .5) {
    c = uPaint * (amb * (.55 + .45 * up) + .62 * dif);
    c += mix(vec3(.25), vec3(.16, .2, .28), uNight) * sky * (.18 + fres) * (1. + uMetal);
    c += pow(max(dot(N, H), 0.), mix(70., 24., uMetal)) * .55;
    // Dark paint needs brighter reflections to stand out from a dark map.
    float dark = 1. - smoothstep(.1, .4, max(uPaint.r, max(uPaint.g, uPaint.b)));
    float rim = 1. - max(dot(N, uEye), 0.);
    c += dark * vec3(.5, .56, .66) * (.08 * up + .75 * rim * rim) * mix(.55, 1., uNight);
  } else if (vMat < 1.5) {
    c = vec3(.035, .045, .06) + vec3(.3, .38, .48) * sky * (.22 + .9 * fres);
    c += pow(max(dot(N, H), 0.), 90.) * .7;
  } else if (vMat < 2.5) c = vec3(.035) + .09 * dif;
  else if (vMat < 3.5) c = vec3(.62, .64, .67) * (amb + .6 * dif);
  else if (vMat < 4.5) c = vec3(1., .98, .92) * 1.15;
  else c = vec3(1., .07, .09) * mix(.85, 1.15, uNight);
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
        if (this.meshes[id]) return this.meshes[id];
        const gl = this.gl, data = meshData[id] ??= buildMesh(CAR_MODELS[id]);
        const vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        [[3, 0], [3, 12], [1, 24]].forEach(([n, off], i) => {
            gl.enableVertexAttribArray(i);
            gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off);
        });
        gl.bindVertexArray(null);
        return this.meshes[id] = { vao, buf, count: data.length / 7 };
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
export function carThumbnail(model, paintHex, w = 300, h = 170) {
    const key = [model, paintHex, w, h].join();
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
    const c = CAR_MODELS[model], az = 0.72, el = 0.36;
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
