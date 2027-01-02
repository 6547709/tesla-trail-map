// Instruments and captions, painted on a 2D canvas. The same code draws over
// the live map and into exported frames, so what you see is what you send.
import { t, state } from './i18n.js';
import { clamp, smooth } from './data.js';

const NUM = '"Chakra Petch", "DIN Alternate", "Roboto Condensed", system-ui, sans-serif';
const TXT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Segoe UI", system-ui, sans-serif';

const two = n => String(n).padStart(2, '0');
const day = ms => { const d = new Date(ms); return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`; };
export const dateRange = (a, b) => (day(a) === day(b) ? day(a) : `${day(a)} – ${day(b).slice(new Date(a).getFullYear() === new Date(b).getFullYear() ? 5 : 0)}`);
const clock = ms => { const d = new Date(ms); return `${two(d.getMonth() + 1)}.${two(d.getDate())}  ${two(d.getHours())}:${two(d.getMinutes())}`; };
export const km = m => { const k = m / 1000; return k >= 100 ? Math.round(k).toLocaleString('en-US') : k.toFixed(1); };
export const hm = s => `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}`;

/** One scale for all text and spacing. */
export const hudScale = (w, h) => clamp(Math.min(w, h) / 540, 0.66, 1.25);

/** Elevation profile of the lead car, resampled once per journey. */
const profiles = new WeakMap();
function profile(journey) {
    if (profiles.has(journey)) return profiles.get(journey);
    let out = null;
    if (!journey.together) {
        const v = Array.from({ length: 160 }, (_, i) => journey.sampleCar(journey.lead, i / 159).elev);
        if (v.every(e => e !== null)) {
            const lo = Math.min(...v), hi = Math.max(...v);
            if (hi - lo > 20) out = v.map(e => (e - lo) / (hi - lo));
        }
    }
    profiles.set(journey, out);
    return out;
}

/**
 * @param {CanvasRenderingContext2D} c  already scaled to CSS pixels
 * @param {object} o {theme, journey, stats, u, end (0…1 closing card), title,
 *                    subtitle, credits, on, insets, live}
 */
export function drawHud(c, W, H, o) {
    const p = o.theme.hud, I = o.insets;
    const k = hudScale(W, H);
    const font = (size, num, weight = 600) => { c.font = `${weight} ${size * k}px ${num ? NUM : TXT}`; };
    const text = (s, x, y, color, align = 'left') => { c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y); };
    const fit = (s, max) => { if (c.measureText(s).width <= max) return s; while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; };
    const pad = 26 * k, L = I.left + pad, R = W - I.right - pad, T = I.top + pad, B = H - I.bottom - pad;
    c.save();
    c.textBaseline = 'alphabetic';
    c.globalAlpha = 1;

    const credits = () => {
        if (o.live) return;                     // the map shows its own
        font(8.5, false, 400);
        c.globalAlpha = 0.75;
        text(o.credits, W - I.right - 8 * k, H - I.bottom - 7 * k, p.dim, 'right');
        c.globalAlpha = 1;
    };
    if (!o.on) { credits(); c.restore(); return; }

    // Soft veils keep text readable on any map without boxing it in.
    const veil = (y0, y1, a) => {
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, `rgba(${p.veil},${a})`); g.addColorStop(1, `rgba(${p.veil},0)`);
        c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
    };
    veil(0, I.top + 130 * k, p.openSky ? 0.3 : 0.78);
    veil(H, H - I.bottom - 170 * k, 0.86);
    if (p.glow) { c.shadowColor = p.accent; }
    const glow = v => { c.shadowBlur = p.glow ? v * k : 0; };

    const S = o.stats, full = o.journey.stats;
    const fade = 1 - smooth(o.end * 1.6);

    if (p.layout === 'poster') {
        // Print layout: everything lives in a caption block at the bottom.
        c.strokeStyle = p.ink; c.lineWidth = 1 * k;
        c.globalAlpha = 0.35;
        if (!o.live) c.strokeRect(12 * k, 12 * k, W - 24 * k, H - 24 * k);
        c.globalAlpha = 1;
        const cells = [[km(S.dist), t('km')], [hm(S.seconds), t('time')], [String(full.drives), t('trips')]];
        if (S.speed !== null && W > 420) cells.push([String(Math.round(o.end > 0 ? full.maxSpeed : S.speed)), o.end > 0 ? t('max') : t('kmh')]);
        font(30, false, 800);
        text(fit(o.title, R - L), L, B - 78 * k, p.ink);
        font(12, true);
        text(o.subtitle, L, B - 58 * k, p.dim);
        c.fillStyle = p.accent; c.fillRect(L, B - 47 * k, (R - L) * clamp(o.u, 0, 1), 2.5 * k);
        c.globalAlpha = 0.25; c.fillStyle = p.ink; c.fillRect(L, B - 46 * k, R - L, 0.8 * k); c.globalAlpha = 1;
        cells.forEach(([v, n], i) => {
            const x = L + (R - L) * i / cells.length;
            font(23, true); text(v, x, B - 17 * k, p.ink);
            font(9.5, false, 500); text(n, x, B - 2 * k, p.dim);
        });
        credits();
        c.restore();
        return;
    }

    // ── caption ──
    glow(0);
    c.fillStyle = p.accent; c.fillRect(L, T, 3.5 * k, 33 * k);
    font(20, false, 700);
    text(fit(o.title, R - L - 20 * k), L + 13 * k, T + 15 * k, p.ink);
    font(11.5, true);
    text(S.time ? `${o.subtitle}   ${o.end < 0.05 ? clock(S.time).slice(-5) : ''}` : o.subtitle, L + 13 * k, T + 32 * k, p.dim);

    // ── speed legend ──
    if (p.legend) {
        const ramp = o.theme.trail.ramp, w = 110 * k, x = R - w, y = T + (W < 420 ? 48 : 6) * k;
        const g = c.createLinearGradient(x, 0, x + w, 0);
        ramp.forEach((col, i) => g.addColorStop(i / (ramp.length - 1), col));
        c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, 5 * k, 2.5 * k); c.fill();
        font(9.5, true);
        text('0', x, y + 17 * k, p.dim);
        text(`${o.journey.speedScale}+ km/h`, x + w, y + 17 * k, p.dim, 'right');
    }

    // ── bottom strip: progress over the elevation profile ──
    c.globalAlpha = 1;
    const px0 = L, px1 = R, py = B - 2 * k, prof = profile(o.journey);
    if (prof) {
        const h = 26 * k;
        const path = upto => {
            c.beginPath(); c.moveTo(px0, py);
            const n = prof.length - 1;
            for (let i = 0; i <= n; i++) {
                const f = Math.min(i / n, upto);
                const a = Math.min(n - 1, Math.floor(f * n)), q = f * n - a;
                c.lineTo(px0 + (px1 - px0) * f, py - 2 * k - h * (prof[a] + (prof[a + 1] - prof[a]) * q));
                if (i / n >= upto) break;
            }
            c.lineTo(px0 + (px1 - px0) * upto, py); c.closePath();
        };
        c.globalAlpha = 0.16; c.fillStyle = p.ink; path(1); c.fill();
        c.globalAlpha = 0.5; c.fillStyle = p.accent; path(clamp(o.u, 0.001, 1)); c.fill();
    }
    c.globalAlpha = 0.25; c.fillStyle = p.ink; c.fillRect(px0, py, px1 - px0, 2 * k);
    c.globalAlpha = 1; c.fillStyle = p.accent; glow(8);
    c.fillRect(px0, py, (px1 - px0) * clamp(o.u, 0, 1), 2 * k);
    glow(0);

    // ── instruments ──
    const base = B - (prof ? 40 : 20) * k;
    if (fade > 0.01) {
        c.globalAlpha = fade;
        const big = S.speed !== null ? [String(Math.round(S.speed)), 'km/h'] : [km(S.dist), t('km')];
        font(58, true); glow(14);
        text(big[0], L - 2 * k, base, p.ink);
        const bw = c.measureText(big[0]).width;
        glow(0); font(13, true);
        text(big[1], L + bw + 6 * k, base, p.accent);

        const cells = S.speed !== null
            ? [[km(S.dist), t('km')], [hm(S.seconds), t('time')]]
            : [[String(S.done), t('trips')], [hm(S.seconds), t('time')]];
        if (S.batt !== null && W > 400) cells.push([`${Math.round(S.batt)}%`, t('battery')]);
        if (S.elev !== null && W > 520) cells.push([`${Math.round(S.elev)}m`, t('elevation')]);
        cells.reverse().forEach(([v, n], i) => {
            const x = R - i * 74 * k;
            font(20, true); text(v, x, base - 15 * k, p.ink, 'right');
            font(9.5, false, 500); text(n, x, base, p.dim, 'right');
        });
    }

    // ── closing report ──
    if (o.end > 0) {
        const a = smooth((o.end - 0.25) * 2.2), lift = (1 - a) * 18 * k;
        const cells = [
            [km(full.dist), t('km'), t('dist')], [String(full.drives), '', t('trips')],
            [hm(full.seconds), '', t('time')], [String(Math.round(full.maxSpeed)), 'km/h', t('max')],
        ];
        if (full.climb > 50) cells.push([String(Math.round(full.climb)), 'm', t('climb')]);
        cells.splice(W < 440 ? 4 : 5);
        const cols = W < 440 ? 2 : cells.length, rows = Math.ceil(cells.length / cols);
        const cw = (R - L) / cols, y0 = base - (rows - 1) * 48 * k + lift;
        c.globalAlpha = a;
        cells.forEach(([v, unit, n], i) => {
            const x = L + (i % cols) * cw, y = y0 + Math.floor(i / cols) * 48 * k;
            font(i ? 27 : 34, true); glow(i ? 0 : 12);
            text(v, x, y - 14 * k, i ? p.ink : p.accent);
            const w = c.measureText(v).width; glow(0);
            font(11, true); text(unit, x + w + 4 * k, y - 14 * k, p.dim);
            font(10, false, 500); text(n, x, y + 1 * k, p.dim);
        });
    }
    c.globalAlpha = 1;
    credits();
    c.restore();
}

export const defaultTitle = (carName) => (state.lang === 'zh' ? `${carName} · 行驶轨迹` : `${carName} · Trail`);
