// MapLibre custom layer: draws trails and cars for an exact moment in time.
//
// Trails are instanced capsules evaluated as distance fields, accumulated with
// MAX blending in an off-screen buffer. Overlapping joints therefore never
// produce bright beads, and one draw call covers a whole year of driving.
import { unitsPerMetre, invLat, mercY } from './data.js';
import { Scenery } from './fx.js';
import { CarRenderer, CAR_MODELS, hexRgb, makeProgram, mul4 } from './cars.js';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 q;
layout(location=1) in vec3 A; layout(location=2) in vec3 B;
layout(location=3) in vec4 k0;   // tA tB speedA speedB
layout(location=4) in vec2 k1;   // heatA heatB
layout(location=5) in vec3 col;
uniform mat4 uM; uniform vec2 uView; uniform float uNow, uRefW, uExtent, uZ;
flat out vec2 pa, pb; flat out vec4 kt; flat out vec2 kh; flat out vec3 vc; flat out float vs;
out vec2 vp;
void main(){
  gl_Position = vec4(2., 2., 2., 1.);
  if (k0.x > uNow) return;
  float f = k0.y > uNow ? (uNow - k0.x) / max(k0.y - k0.x, 1e-9) : 1.;
  vec4 a = uM * vec4(A.xy, A.z * uZ, 1.);
  vec4 b = uM * vec4(mix(A, B, f) * vec3(1., 1., uZ), 1.);
  kt = vec4(k0.x, mix(k0.x, k0.y, f), k0.z, mix(k0.z, k0.w, f));
  kh = vec2(k1.x, mix(k1.x, k1.y, f));
  float near = uRefW * .04;
  if (a.w < near && b.w < near) return;
  if (a.w < near) a = mix(b, a, (b.w - near) / (b.w - a.w));
  else if (b.w < near) b = mix(a, b, (a.w - near) / (a.w - b.w));
  pa = a.xy / a.w * .5 * uView; pb = b.xy / b.w * .5 * uView;
  vec2 lim = uView * 1.5;
  if (all(greaterThan(abs(pa), lim)) && all(greaterThan(abs(pb), lim))) return;
  vs = clamp(uRefW / min(a.w, b.w), .45, 1.7);
  float r = uExtent * vs; vec2 d = pb - pa; float l = length(d);
  d = l > .001 ? d / l : vec2(1., 0.);
  vec2 n = vec2(-d.y, d.x);
  vp = (q.x < 0. ? pa - d * r : pb + d * r) + n * q.y * r;
  vc = col;
  gl_Position = vec4(vp / (.5 * uView), 0., 1.);
}`;
const FS = `#version 300 es
precision highp float;
flat in vec2 pa, pb; flat in vec4 kt; flat in vec2 kh; flat in vec3 vc; flat in float vs; in vec2 vp; out vec4 o;
uniform float uNow, uTail, uWidth, uGlow, uGlowR, uPx, uRest, uOpacity, uFlow, uFlowT; uniform vec3 uHot; uniform int uMode; uniform vec3 uRamp[6];
vec3 ramp(float x){ x = clamp(x, 0., 1.) * 5.; int i = min(int(x), 4); return mix(uRamp[i], uRamp[i + 1], x - float(i)); }
void main(){
  vec2 ab = pb - pa; float h = clamp(dot(vp - pa, ab) / max(dot(ab, ab), 1e-6), 0., 1.);
  float d = length(vp - pa - ab * h) / vs, t = mix(kt.x, kt.y, h), heat = mix(kh.x, kh.y, h);
  vec3 base = uMode == 1 ? ramp(mix(kt.z, kt.w, h)) : uMode == 2 ? ramp(heat) : uMode == 3 ? mix(ramp(1. - abs(2. * fract(t * 5. - uFlowT * .22) - 1.)), vc, .2) : vc;
  float w = uWidth * (uMode == 2 ? mix(.7, 1.5, heat) : 1.);
  float core = 1. - smoothstep(w * .5 - .6 * uPx, w * .5 + .6 * uPx, d);
  float fresh = uTail > 0. ? exp(-(uNow - t) / uTail) : 0.;
  float flow = uFlow * pow(.5 + .5 * cos(6.2832 * (t * 14. - uFlowT)), 24.);
  float lit = max(fresh, flow), halo = 0.;
  if (uGlow > 0.) { float g = max(d - w * .5, 0.) / uGlowR; halo = uGlow * exp(-g * 4.2) * (1. - smoothstep(.75, 1., g)) * (.55 + .9 * lit); }
  float body = core * uOpacity * mix(uRest, 1., max(lit, uMode == 2 ? heat : 0.));
  float a = clamp(max(body, halo), 0., 1.);
  vec3 c = mix(base, uHot, core * clamp(lit, 0., 1.) * .8);
  o = vec4(c * a, a);
}`;
const BLIT_VS = `#version 300 es
layout(location=0) in vec2 q; out vec2 v; void main(){ v = q * .5 + .5; gl_Position = vec4(q, 0., 1.); }`;
const BLIT_FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; void main(){ o = texture(uT, v); }`;

const STRIDE = 15;

export class TrailLayer {
    id = 'trail';
    type = 'custom';
    renderingMode = '3d';

    constructor() {
        this.look = null;    // theme.trail
        this.journey = null;
        this.frame = { u: 0, clock: 0, cars: [], heads: [] };
        this.exaggeration = 0;
        this.colors = {};
        this.dirty = true;
    }

    setJourney(journey, colors) { this.journey = journey; this.colors = colors; this.dirty = true; }
    setLook(look, exaggeration, scene = null) { this.look = look; this.scene = scene; this.exaggeration = exaggeration; }

    onAdd(map, gl) {
        this.map = map;
        this.gl = gl;
        this.trail = makeProgram(gl, VS, FS);
        this.blit = makeProgram(gl, BLIT_VS, BLIT_FS);
        this.carsGl = new CarRenderer(gl);
        this.scenery = new Scenery(gl);
        this.corner = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        this.segs = this.#instances();
        this.heads = this.#instances();
        this.quad = gl.createVertexArray();
        gl.bindVertexArray(this.quad);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
        this.size = null;
        this.dirty = true;
    }

    onRemove(map, gl) {
        this.#freeTargets();
        this.carsGl.destroy();
        this.scenery.destroy();
        for (const s of [this.segs, this.heads]) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); }
        gl.deleteVertexArray(this.quad);
        gl.deleteBuffer(this.corner);
        gl.deleteProgram(this.trail.p); gl.deleteProgram(this.blit.p);
        this.gl = null;
    }

    #instances() {
        const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        let off = 0;
        [3, 3, 4, 2, 3].forEach((n, i) => {
            gl.enableVertexAttribArray(i + 1);
            gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, STRIDE * 4, off * 4);
            gl.vertexAttribDivisor(i + 1, 1);
            off += n;
        });
        gl.bindVertexArray(null);
        return { vao, buf, count: 0 };
    }

    #upload() {
        this.dirty = false;
        const gl = this.gl, j = this.journey;
        if (!j) { this.segs.count = 0; return; }
        const [ox, oy] = j.origin, k = unitsPerMetre(invLat(oy));
        const out = new Float32Array(j.drives.reduce((s, d) => s + d.pts.length - 1, 0) * STRIDE);
        let o = 0;
        for (const d of j.drives) {
            const c = this.colors[d.carId] || [1, 1, 1];
            for (let i = 1; i < d.pts.length; i++) {
                const a = d.pts[i - 1], b = d.pts[i];
                if (a.hidden || b.hidden) continue;
                out.set([
                    a.x - ox, a.y - oy, (a.z || 0) * k, b.x - ox, b.y - oy, (b.z || 0) * k,
                    d.us[i - 1], d.us[i], a.speed / j.speedScale, b.speed / j.speedScale, a.heat, b.heat, ...c,
                ], o);
                o += STRIDE;
            }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, this.segs.buf);
        gl.bufferData(gl.ARRAY_BUFFER, out.subarray(0, o), gl.STATIC_DRAW);
        this.segs.count = o / STRIDE;
    }

    #freeTargets() {
        const gl = this.gl, s = this.size;
        if (!s) return;
        gl.deleteFramebuffer(s.trailFb); gl.deleteFramebuffer(s.carFb); gl.deleteFramebuffer(s.msFb);
        gl.deleteTexture(s.trailTex); gl.deleteTexture(s.carTex);
        gl.deleteRenderbuffer(s.msColor); gl.deleteRenderbuffer(s.msDepth);
        this.size = null;
    }

    #targets(w, h) {
        if (this.size?.w === w && this.size.h === h) return this.size;
        this.#freeTargets();
        const gl = this.gl;
        const tex = () => {
            const t = gl.createTexture(), fb = gl.createFramebuffer();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
            return [t, fb];
        };
        gl.activeTexture(gl.TEXTURE0);
        const [trailTex, trailFb] = tex(), [carTex, carFb] = tex();
        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        const msFb = gl.createFramebuffer(), msColor = gl.createRenderbuffer(), msDepth = gl.createRenderbuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
        for (const [rb, fmt, at] of [[msColor, gl.RGBA8, gl.COLOR_ATTACHMENT0], [msDepth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, rb);
        }
        gl.bindTexture(gl.TEXTURE_2D, null);
        return this.size = { w, h, trailTex, trailFb, carTex, carFb, msFb, msColor, msDepth };
    }

    prerender(gl, args) {
        if (!this.journey || !this.look) return;
        if (this.dirty) this.#upload();
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const size = this.#targets(w, h);
        const px = w / this.map.getContainer().clientWidth;
        const [ox, oy] = this.journey.origin, L = this.look, F = this.frame;
        // Shift the origin in double precision; the GPU only sees small offsets.
        const M = mul4(args.defaultProjectionData.mainMatrix, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ox, oy, 0, 1]);
        const c = this.map.getCenter();
        const cx = (c.lng + 180) / 360 - ox;
        const s = Math.sin(c.lat * Math.PI / 180), cy = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) - oy;
        const lift = this.exaggeration;
        const cz = lift ? (F.cars[0]?.z || 0) * lift * unitsPerMetre(c.lat) : 0;
        const refW = Math.max(1e-6, M[3] * cx + M[7] * cy + M[11] * cz + M[15]);

        gl.viewport(0, 0, w, h);
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
        gl.colorMask(true, true, true, true);
        gl.clearColor(0, 0, 0, 0);

        // 1 — trails
        gl.bindFramebuffer(gl.FRAMEBUFFER, size.trailFb);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(this.trail.p);
        const u = this.trail.u;
        gl.uniformMatrix4fv(u.uM, false, new Float32Array(M));
        gl.uniform2f(u.uView, w, h);
        gl.uniform1f(u.uRefW, refW);
        gl.uniform1f(u.uZ, lift);
        gl.uniform1f(u.uNow, F.u);
        gl.uniform1f(u.uTail, F.tail ?? L.tail);
        gl.uniform1f(u.uPx, px);
        gl.uniform1f(u.uRest, L.rest);
        gl.uniform1f(u.uOpacity, L.opacity);
        gl.uniform1f(u.uGlow, L.glow);
        gl.uniform1f(u.uGlowR, L.glowRadius * px);
        gl.uniform1f(u.uWidth, L.width * px);
        gl.uniform1f(u.uExtent, (L.width * 0.9 + (L.glow ? L.glowRadius : 1.5)) * px);
        gl.uniform1f(u.uFlow, L.flow * (F.flow ?? 1));
        gl.uniform1f(u.uFlowT, F.clock * 0.9);
        gl.uniform3fv(u.uHot, hexRgb(L.hot));
        gl.uniform1i(u.uMode, { car: 0, speed: 1, heat: 2, flow: 3 }[L.color]);
        gl.uniform3fv(u.uRamp, (L.ramp || Array(6).fill('#ffffff')).flatMap(hexRgb));
        if (this.segs.count) {
            gl.bindVertexArray(this.segs.vao);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.segs.count);
        }
        if (F.heads.length) {                              // sparks at growing tips
            const k = unitsPerMetre(c.lat), data = new Float32Array(F.heads.length * STRIDE);
            F.heads.forEach((p, i) => data.set([
                p.x - ox, p.y - oy, (p.z || 0) * k, p.x - ox, p.y - oy, (p.z || 0) * k,
                F.u, F.u + 1e-6, 0, 0, 1, 1, ...p.color], i * STRIDE));
            gl.bindBuffer(gl.ARRAY_BUFFER, this.heads.buf);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
            gl.uniform1f(u.uWidth, L.width * 2.4 * px);
            gl.uniform1f(u.uGlowR, Math.max(L.glowRadius, 6) * 1.5 * px);
            gl.uniform1f(u.uExtent, (L.width * 2.4 + Math.max(L.glowRadius, 6) * 1.5) * px);
            gl.uniform1i(u.uMode, 0);
            gl.bindVertexArray(this.heads.vao);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.heads.length);
        }
        gl.bindVertexArray(null);

        // 2 — cars, multisampled with their own depth buffer
        gl.bindFramebuffer(gl.FRAMEBUFFER, size.msFb);
        gl.depthMask(true);
        gl.clearDepth(1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const br = this.map.getBearing() * Math.PI / 180, pt = this.map.getPitch() * Math.PI / 180;
        const eye = [-Math.sin(br) * Math.sin(pt), -Math.cos(br) * Math.sin(pt), Math.cos(pt)];
        for (const car of F.cars) {
            if (car.hidden) continue;
            // The car keeps its on-screen length, whatever the zoom level.
            const len = CAR_MODELS[car.model].L;
            const size = unitsPerMetre(invLat(car.y)) * car.metres / len * Math.pow(len / 4.75, 0.6);
            const sh = Math.sin(car.heading) * size, ch = Math.cos(car.heading) * size;
            const model = [sh, -ch, 0, 0, -ch, -sh, 0, 0, 0, 0, size, 0,
                car.x - ox, car.y - oy, (car.z || 0) * lift * unitsPerMetre(invLat(car.y)), 1];
            this.carsGl.draw(mul4(M, model), car.heading, eye, {
                model: car.model, paint: car.paint, glow: car.glow, night: L.night, ripple: F.clock * 0.6,
            });
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, size.msFb);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, size.carFb);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.blendEquation(gl.FUNC_ADD);
    }

    render(gl, args) {
        if (!this.journey || !this.look || !this.size) return;
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindVertexArray(this.quad);
        const F = this.frame, now = {
            t: F.clock, pulse: F.pulse || 0, px: this.size.w / this.map.getContainer().clientWidth, w: this.size.w, h: this.size.h,
        };
        if (this.scene) {
            const c = this.map.getCenter(), at = { x: (c.lng + 180) / 360, y: mercY(c.lat) };
            this.scenery.draw(this.scene, args.defaultProjectionData.mainMatrix, at, this.map.getZoom(), this.map.getBearing(), F.cars.find(k => !k.hidden), now);
        }
        // Dark looks add light ("screen"), light looks lay down ink.
        gl.blendFunc(gl.ONE, this.look.screen ? gl.ONE_MINUS_SRC_COLOR : gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, this.size.trailTex);
        if (this.look.finish) this.scenery.trail(this.look.finish, now);
        gl.useProgram(this.blit.p);
        gl.uniform1i(this.blit.u.uT, 0);
        if (!this.look.finish) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, this.size.carTex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindVertexArray(null);
    }
}
