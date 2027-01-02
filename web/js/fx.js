// Scenery that no map style can draw: a neon grid under a setting sun, glowing
// lava cracks with embers, a digital rain. Everything is a pure function of
// time, so exported clips repeat what was on screen.
import { makeProgram, mul4 } from './cars.js';

const VS = `#version 300 es
layout(location=0) in vec2 q; out vec2 v; void main(){ v = q; gl_Position = vec4(q, 0., 1.); }`;

const COMMON = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform mat4 uInv; uniform vec2 uAnchor, uView, uCar; uniform float uF, uT, uPulse, uPx, uHorizon, uBearing, uFade;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// Value noise that repeats every 128 cells, which is where the anchor wraps.
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f);
  #define H(a) h2(mod(i + a, 128.))
  return mix(mix(H(vec2(0.)), H(vec2(1., 0.)), f.x), mix(H(vec2(0., 1.)), H(vec2(1.)), f.x), f.y); }
// Ground point under the pixel in map pixels around the centre; false above the horizon.
bool ground(out vec2 g, out float far){
  vec4 a = uInv * vec4(v, -1., 1.), b = uInv * vec4(v, 1., 1.);
  vec3 p = a.xyz / a.w, d = b.xyz / b.w - p;
  if (v.y > uHorizon - .002 || d.z >= 0.) return false;
  float s = -p.z / d.z; g = p.xy + d.xy * s; far = length(g) / max(uView.y / uPx, 1.);
  return true;
}
float line(vec2 p, float cell, float w){
  vec2 q = p / cell, f = abs(fract(q - .5) - .5), d = max(fwidth(q), 1e-5);
  vec2 l = (1. - smoothstep(vec2(0.), d * (w + .8), f)) * clamp(.5 / d - .6, 0., 1.);
  return max(l.x, l.y);
}
// Two grid sizes that swap roles as the map zooms, so lines never jump.
float grid(vec2 g, float cell, float w){ vec2 p = g + uAnchor; return max(line(p, cell * 2., w), line(p, cell, w) * smoothstep(0., 1., uF) * .8); }
`;

const SCENES = {
    sunset: `
float ridge(float x){ return .55 * vn(vec2(x * 7., 3.)) + .3 * vn(vec2(x * 19., 9.)) + .15 * vn(vec2(x * 47., 21.)); }
void main(){
  vec2 g; float far; vec3 pink = vec3(1., .16, .62), c = vec3(0.); float a = 0.;
  float asp = uView.x / uView.y;
  if (ground(g, far)) {
    float l = grid(g, 64., 1.1), fade = exp(-far * .32);
    c = mix(pink, vec3(.25, .75, 1.), smoothstep(.0, 1.3, 1. - far)) * l * (.34 + .55 * uPulse) * mix(.6, 1., fade);
    // Haze that glows where the ground meets the sky.
    float haze = smoothstep(.55, 0., uHorizon - v.y) * step(uHorizon, 1.6);
    c += vec3(1., .24, .5) * haze * haze * (.62 + .2 * smoothstep(.17, .02, uHorizon - v.y) + .12 * uPulse);
    a = mix(haze * haze * .75, 1., smoothstep(.17, .07, uHorizon - v.y));
  } else {
    float y = v.y - uHorizon;
    c = mix(vec3(.98, .3, .42), vec3(.34, .06, .46), smoothstep(0., .34, y));
    c = mix(c, vec3(.05, .02, .16), smoothstep(.25, .95, y));
    vec2 p = vec2(v.x * asp, y - .2); float R = .27 + .012 * uPulse, r = length(p);
    c += vec3(1., .35, .3) * .55 * exp(-max(r - R, 0.) * 5.) * (1. + .5 * uPulse);
    // The sun, cut into bars that sink into the horizon.
    float k = (p.y + R) / (2. * R), bar = smoothstep(.0, .03, abs(fract(k * 9. - uT * .25) - .5) - mix(.34, -.03, clamp(k * 1.7, 0., 1.)));
    bar = k > .58 ? 1. : bar;
    float disc = smoothstep(R, R - 3. / uView.y * 2., r) * bar;
    c = mix(c, mix(vec3(1., .12, .5), vec3(1., .88, .32), smoothstep(.1, .95, k)), disc);
    vec2 sp = vec2(v.x * asp + uBearing * 1.6, y) * 46.; vec2 id = floor(sp);
    float st = step(.965, h2(id)) * smoothstep(.16, .0, length(fract(sp) - .5)) * smoothstep(.3, .7, y);
    c += st * (.5 + .5 * sin(uT * 3. + h2(id + 7.) * 40.));
    float m = .03 + .13 * ridge(v.x * asp * .35 + uBearing * .7 + 40.) , e = y - m;
    c = mix(c, vec3(.09, .02, .2), smoothstep(.004, -.004, e));
    c += vec3(1., .25, .7) * smoothstep(.009, 0., abs(e)) * .9;
    a = 1.;
  }
  o = vec4(c, a) * uFade;
}`,
    lava: `
// Borders between the plates of cooled rock: bright seam in x, glow around it in y.
vec2 crack(vec2 p){
  p += .16 * vec2(vn(p * 6.), vn(p * 6. + 31.)) + .05 * vec2(vn(p * 20.), vn(p * 20. + 31.));
  vec2 i = floor(p), f = p - i; float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 k = vec2(x, y), id = mod(i + k, 128.), r = k + .15 + .7 * vec2(h2(id), h2(id + 57.)) - f;
    float d = dot(r, r); if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  float e = sqrt(b) - sqrt(a);
  return vec2(smoothstep(.07, .01, e), exp(-e * 7.));
}
vec3 fire(float x){ return vec3(1.6, .46, .06) * x + vec3(1., .75, .3) * x * x * x; }
void main(){
  vec2 g; float far; vec3 c = vec3(0.);
  if (ground(g, far)) {
    vec2 p = (g + uAnchor) / 128.;
    vec2 n = mix(crack(p), crack(p * 2.), uF); float heat = mix(vn(p * .25 + 5.), vn(p * .5 + 5.), uF);
    float near = exp(-length(g - uCar) / (uView.y / uPx) * 3.2);
    heat = smoothstep(.34, .8, heat) * .75 + near * .8;
    c = fire(clamp((n.x * .75 + n.y * .3) * heat * (.62 + .5 * uPulse) * (.75 + .5 * vn(p * 3. + uT * .5)), 0., 1.2)) * exp(-far * .3);
    c += vec3(.5, .1, .01) * heat * heat * (.1 + .1 * uPulse);
  }
  // Embers, three depths of them, drifting up.
  vec2 s = (v * .5 + .5) * uView / uPx;
  for (int i = 0; i < 3; i++) {
    float z = float(i), cell = 62. + 34. * z, sp = 34. + 26. * z;
    vec2 q = s + vec2(sin(uT * .7 + s.y * .012 + z * 2.) * 16., -uT * sp); vec2 id = floor(q / cell);
    float r = h2(id + z * 31.); if (r < .55) continue;
    vec2 at = (id + .2 + .6 * vec2(h2(id + 3.), h2(id + 9.))) * cell;
    float d = length((q - at) * vec2(1., .75)), size = (.9 + 1.2 * h2(id + 5.)) * (1. + .3 * z);
    float tw = .55 + .45 * sin(uT * (4. + 5. * r) + r * 50.);
    c += (vec3(1., .62, .2) * smoothstep(size, 0., d) * 1.4 + vec3(1., .25, .03) * exp(-d / size * .8) * .5) * tw;
  }
  o = vec4(c, 0.) * uFade;
}`,
    matrix: `
float glyph(vec2 f, float seed){                    // 5×7 dots, mirrored like a rune
  vec2 b = floor(f * vec2(6., 8.)); if (b.x > 4. || b.y > 6.) return 0.;
  vec2 k = fract(f * vec2(6., 8.)); b.x = abs(b.x - 2.);
  return step(.5, h2(b + seed * 17.)) * step(.1, min(k.x, k.y));
}
void main(){
  vec2 g; float far; vec3 green = vec3(.1, 1., .45), c = vec3(0.);
  if (ground(g, far)) {
    vec2 p = g + uAnchor; float fade = exp(-far * .5), H = uView.y / uPx;
    c += green * grid(g, 32., .5) * .16 * fade;
    // Cells that switch on and off like memory being read.
    vec2 id = floor(mod(p, 16384.) / 32.); float tick = floor(uT * 3. + h2(id) * 9.);
    vec2 f = fract(p / 32.); float in1 = step(.1, min(min(f.x, f.y), min(1. - f.x, 1. - f.y)));
    c += green * step(.965, h2(id + tick * 3.)) * in1 * (.16 + .5 * uPulse) * fade;
    // Sonar rings from the car.
    float d = length(g - uCar) / H;
    for (int i = 0; i < 2; i++) {
      float r = fract(uT * .32 + float(i) * .5) * 1.5, e = r - d;
      c += green * (smoothstep(.0045, 0., abs(e)) * .9 + step(0., e) * exp(-e * 11.) * .22) * (1. - r / 1.5);
    }
  }
  vec2 s = (v * .5 + .5) * uView / uPx; float cw = 13., ch = 17.;
  for (int i = 0; i < 2; i++) {
    float z = float(i) * .45 + 1.; vec2 q = s / vec2(cw, ch) * z; float col = floor(q.x), row = floor(q.y);
    float r = h1(col + float(i) * 91.), len = 9. + 16. * h1(col + 3.), span = uView.y / uPx / ch * z + len + 20. * r;
    float head = span - mod(uT * (7. + 9. * r) + r * 97., span) - len * .2, k = row - head;
    if (k < 0. || k > len || r < .3) continue;
    float on = glyph(fract(q), h2(vec2(col, row) + floor(uT * 5. + r * 9.) * step(.75, h2(vec2(row, col)))));
    float edge = mix(.3, 1., smoothstep(.15, .95, abs(v.x))) * mix(.55, 1., smoothstep(-.3, .9, v.y));
    c += mix(green, vec3(.85, 1., .92), step(k, 1.)) * on * pow(1. - k / len, 1.5) * edge * (.58 + .25 * uPulse);
  }
  c *= .86 + .14 * sin(gl_FragCoord.y / uPx * 2.1);
  o = vec4(c, 0.) * uFade;
}`,
};

// How the finished trail picture is laid over the map.
const TRAIL_HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT0; uniform vec2 uView; uniform float uT, uPulse, uPx;
float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n2(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
`;
const TRAILS = {
    flame: TRAIL_HEAD + `
void main(){
  vec2 uv = v * .5 + .5, s = uv * uView / uPx; vec4 base = texture(uT0, uv); vec3 c = base.rgb;
  float high = 52. + 22. * uPulse;
  for (int i = 1; i < 19; i++) {
    float k = float(i) / 19.; vec2 w = s - vec2(0., k * high);
    float n = n2(vec2(s.x * .085, s.y * .05 - uT * 4.2)) + .5 * n2(vec2(s.x * .21, s.y * .11 - uT * 7.));
    float a = texture(uT0, (w + vec2((n - .75) * 30. * k, 0.)) * uPx / uView).a;
    a *= smoothstep(k * 1.25, k * 1.25 + .35, n + .12) * (1. - k);
    c = max(c, a * mix(vec3(1., .72, .2), vec3(.95, .12, .01), k * 1.25));
  }
  o = vec4(c, base.a);
}`,
    glitch: TRAIL_HEAD + `
void main(){
  vec2 uv = v * .5 + .5; float row = floor(uv.y * uView.y / uPx / 7.), tick = floor(uT * 14.);
  float hit = step(.86, h(vec2(row, tick))) * (uPulse * uPulse), dx = (h(vec2(row + 5., tick)) - .5) * 42. * hit, ca = (1.2 + 3.5 * uPulse);
  vec2 k = vec2(uPx / uView.x, 0.); vec4 m = texture(uT0, uv + k * dx);
  float l = texture(uT0, uv + k * (dx - ca)).g, r = texture(uT0, uv + k * (dx + ca)).g;
  o = vec4(max(m.rgb, vec3(r * .25, 0., l * .55)), m.a);
}`,
};

/** Inverse of a column-major 4×4 matrix in double precision. */
function invert(m) {
    const a = [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => m[c * 4 + r]).concat([0, 1, 2, 3].map(c => (c === r ? 1 : 0))));
    for (let c = 0; c < 4; c++) {
        let p = c;
        for (let r = c + 1; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
        [a[c], a[p]] = [a[p], a[c]];
        const d = a[c][c] || 1e-300;
        for (let k = 0; k < 8; k++) a[c][k] /= d;
        for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k]; }
    }
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r][4 + c];
    return o;
}

export class Scenery {
    constructor(gl) { this.gl = gl; this.programs = {}; }

    #use(key, vs, fs) {
        const p = this.programs[key] ??= makeProgram(this.gl, vs, fs);
        this.gl.useProgram(p.p);
        return p.u;
    }

    /**
     * Draws the scene into the bound framebuffer; expects the quad to be bound.
     * @param {number[]} matrix mercator → clip
     * @param {{x: number, y: number}} c map centre in mercator units
     */
    draw(id, matrix, c, zoom, bearing, car, { t, pulse, px, w, h }) {
        const gl = this.gl, u = this.#use(id, VS, COMMON + SCENES[id]);
        const level = Math.floor(zoom), world = 512 * 2 ** level;
        const inv = invert(mul4(matrix, [1 / world, 0, 0, 0, 0, 1 / world, 0, 0, 0, 0, 1 / world, 0, c.x, c.y, 0, 1]));
        // Where on the screen the ground ends, by bisection on the view rays.
        const down = y => {
            const at = z => { const p = [0, 1, 2, 3].map(r => inv[4 + r] * y + inv[8 + r] * z + inv[12 + r]); return p[2] / p[3]; };
            return at(1) < at(-1);
        };
        let lo = -1, hi = 4;
        if (down(hi)) lo = hi; else for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (down(m)) lo = m; else hi = m; }
        const wrap = v => ((v * world) % 16384 + 16384) % 16384;
        gl.uniformMatrix4fv(u.uInv, false, inv);
        gl.uniform2f(u.uAnchor, wrap(c.x), wrap(c.y));
        gl.uniform2f(u.uView, w, h);
        gl.uniform2f(u.uCar, ...(car ? [(car.x - c.x) * world, (car.y - c.y) * world] : [1e7, 1e7]));
        gl.uniform1f(u.uF, zoom - level);
        gl.uniform1f(u.uT, t);
        gl.uniform1f(u.uPulse, pulse);
        gl.uniform1f(u.uPx, px);
        gl.uniform1f(u.uHorizon, lo);
        gl.uniform1f(u.uBearing, bearing * Math.PI / 180);
        gl.uniform1f(u.uFade, 1);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /** Lays the trail texture over the map with flames or glitches. */
    trail(kind, { t, pulse, px, w, h }) {
        const gl = this.gl, u = this.#use('trail-' + kind, VS, TRAILS[kind]);
        gl.uniform1i(u.uT0, 0);
        gl.uniform2f(u.uView, w, h);
        gl.uniform1f(u.uT, t);
        gl.uniform1f(u.uPulse, pulse);
        gl.uniform1f(u.uPx, px);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    destroy() { for (const p of Object.values(this.programs)) this.gl.deleteProgram(p.p); }
}
