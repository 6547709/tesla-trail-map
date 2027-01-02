// The stage owns the map, the trail layer and the HUD canvas, and can show any
// moment of a journey. Player and exporter are both thin loops around it.
import * as maplibregl from '../vendor/maplibre-gl.mjs';
import { THEMES, buildStyle, attribution } from './themes.js';
import { TrailLayer } from './trail-layer.js';
import { CameraPath } from './camera.js';
import { PAINTS, hexRgb } from './cars.js';
import { liftJourney } from './terrain.js';
import { drawHud, hudScale } from './hud.js';
import { state as i18n } from './i18n.js';
import { clamp } from './data.js';

maplibregl.setWorkerUrl(new URL('../vendor/maplibre-gl-worker.mjs', import.meta.url).href);

export class Stage {
    constructor(container, hudCanvas, { onFallback, onGesture }) {
        this.hudCanvas = hudCanvas;
        this.container = container;
        this.layer = new TrailLayer();
        this.rasterOnly = false;
        this.hudOn = true;
        this.journey = null;
        this.garage = {};
        this.carSize = 1;                      // user factor on the default car length
        this.cars = [];
        this.time = 0;
        this.freeCamera = false;
        this.insets = { top: 0, right: 0, bottom: 0, left: 0 };
        this.map = new maplibregl.Map({
            container, style: { version: 8, sources: {}, layers: [] },
            center: [116.4, 39.9], zoom: 9, maxPitch: 82, fadeDuration: 0,
            attributionControl: false, localIdeographFontFamily: '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif',
            canvasContextAttributes: { antialias: true }, refreshExpiredTiles: false,
        });
        this.map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
        this.map.on('style.load', () => {
            if (!this.map.getLayer(this.layer.id)) this.map.addLayer(this.layer);
            this.render();
        });
        // Vector tiles may be blocked on some networks; the OSM raster tiles
        // this project has always used then carry the same colour mood.
        let failures = 0;
        this.map.on('error', e => {
            if (e.sourceId === 'omt' || /openfreemap/.test(e.error?.url || e.error?.message || '')) {
                if (++failures < 3 && e.error?.url?.includes('.pbf') || this.rasterOnly) return;
                this.rasterOnly = true;
                this.setTheme(this.themeId);
                onFallback();
            } else console.warn('map:', e.error?.message);
        });
        this.map.on('data', e => { if (e.sourceId === 'omt' && e.tile) failures = 0; });
        for (const ev of ['dragstart', 'rotatestart', 'pitchstart', 'zoomstart']) {
            this.map.on(ev, e => { if (e.originalEvent && this.journey) { this.freeCamera = true; onGesture(); } });
        }
    }

    get theme() { return THEMES[this.themeId]; }
    get credits() { return attribution(this.theme, this.rasterOnly); }

    setTheme(id) {
        this.themeId = id;
        const relief = this.theme.map.relief;
        this.layer.setLook(this.theme.trail, relief ? relief.exaggeration : 0, this.theme.scene);
        this.map.setStyle(buildStyle(this.theme, i18n.lang, this.rasterOnly), { diff: false });
        this.#colors();
        this.#lift();
    }

    setJourney(journey, { mode, run }) {
        this.journey = journey;
        this.mode = mode;
        this.run = run;
        this.#colors();
        this.#lift();
        this.replan();
    }

    /** Colour of a car's trail in the current theme. */
    trailHex(carId) {
        const list = this.theme.cars, i = this.cars.findIndex(c => c.id === carId);
        return list[(i < 0 ? 0 : i) % list.length];
    }

    #colors() {
        const colors = Object.fromEntries((this.journey?.cars || []).map(c => [c.id, hexRgb(this.trailHex(c.id))]));
        this.layer.setJourney(this.journey, colors);
        this.colors = colors;
    }

    async #lift() {
        this.lifting?.abort();
        const j = this.journey;
        if (!j || !this.theme.map.relief || j.lifted) return;
        const ctl = this.lifting = new AbortController();
        this.liftDone = liftJourney(j, ctl.signal).then(ok => {
            if (!ok) return;
            j.lifted = true;
            this.layer.dirty = true;
            this.render();
        });
    }

    /** Recomputes the camera path; call after size, mode or duration changed. */
    replan() {
        if (!this.journey) return;
        const width = this.container.clientWidth, height = this.container.clientHeight, I = this.insets;
        // Keep the route clear of the captions as well as of the UI.
        const k = this.hudOn ? hudScale(width, height) : 0;
        const poster = this.theme.hud.layout === 'poster';
        this.path = new CameraPath(this.map, this.journey, {
            mode: this.mode, tilt: this.theme.tilt, run: this.run, clip: this.clip, width, height, relief: !!this.theme.map.relief,
            insets: {
                top: I.top + 24 + (poster ? 12 : 56) * k, bottom: I.bottom + 24 + (poster ? 130 : 120) * k,
                left: I.left + 34, right: I.right + 34,
            },
        });
        this.run = this.path.run;
    }

    get total() { return this.path ? this.path.total : 0; }

    /** Moves camera, cars and trail to second t. Does not paint by itself. */
    pose(t) {
        this.time = t;
        const j = this.journey;
        if (!j) return;
        if (!this.freeCamera) this.map.jumpTo(this.path.at(t));
        const u = this.path.progress(t), look = this.theme.trail;
        const frame = {
            u: t >= this.path.intro + this.run ? 1.0001 : u, clock: t, cars: [], heads: [], pulse: this.beat?.(t) || 0,
            tail: look.tail, flow: clamp((t - this.path.intro - this.run) / 1.2, 0.25, 1),
        };
        if (j.together) {
            for (const d of j.drives) {
                if (u <= d.u0 || u >= d.u1) continue;
                const s = j.sampleDrive(d, u);
                if (!s.hidden) frame.heads.push({ x: s.x, y: s.y, z: s.z, color: hexRgb(look.hot) });
            }
        } else {
            const mpp = CameraPath.metresPerPixel(this.map.getCenter().lat, this.map.getZoom());
            const px = clamp(Math.min(this.container.clientWidth, this.container.clientHeight) * 0.063, 28, 50); // car length at 100 %
            for (const c of j.cars) {
                const s = j.sampleCar(c, u), metres = px * mpp * this.carSize, g = this.garage[c.id] || {};
                const hex = PAINTS[g.paint]?.hex || this.trailHex(c.id);
                frame.cars.push({
                    x: s.x, y: s.y, z: s.z, hidden: s.hidden, heading: j.heading(s, px * mpp * 0.45),
                    metres, model: g.model || 'm3h', paint: hexRgb(hex), glow: this.colors[c.id],
                });
            }
            frame.cars.sort((a, b) => (a.x === b.x ? 0 : b.y - a.y));
        }
        this.layer.frame = frame;
    }

    drawHud(ctx, W, H, { live, insets }) {
        ctx.clearRect(0, 0, W, H);
        if (!this.journey) return;
        const u = this.path.progress(this.time);
        drawHud(ctx, W, H, {
            theme: this.theme, journey: this.journey, stats: this.journey.statsAt(u), u, live, insets,
            end: clamp((this.time - this.path.intro - this.run) / 1.8, 0, 1),
            title: this.title, subtitle: this.subtitle, credits: this.credits, on: this.hudOn,
        });
    }

    /** Live repaint of map and HUD at the current time. */
    render() {
        if (this.exporting) return;
        if (this.journey) this.pose(this.time);
        this.map.triggerRepaint();
        const cv = this.hudCanvas, r = devicePixelRatio || 1, W = this.container.clientWidth, H = this.container.clientHeight;
        if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
        const ctx = cv.getContext('2d');
        ctx.setTransform(r, 0, 0, r, 0, 0);
        this.drawHud(ctx, W, H, { live: true, insets: this.insets });
    }
}
