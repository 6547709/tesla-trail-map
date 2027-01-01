// Height of the trail above the ground model. Uses the same open "Terrarium"
// tiles as the 3D terrain, sampled once per vertex, so that the trail sits on
// the mountains in live playback and export alike.
import { clamp } from './data.js';

export const DEM_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const MAX_TILES = 48;

/** Fills p.z (metres) for every vertex. Resolves to true when heights changed. */
export async function liftJourney(journey, signal) {
    const pts = journey.drives.flatMap(d => d.pts);
    let z = 12, groups;
    for (; z >= 5; z--) {
        const n = 2 ** z;
        groups = new Map();
        for (const p of pts) {
            const k = Math.floor(p.x * n) + '/' + Math.floor(p.y * n);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(p);
        }
        if (groups.size <= MAX_TILES) break;
    }
    const n = 2 ** Math.max(z, 5);
    let changed = false;
    await Promise.all([...groups].map(async ([key, list]) => {
        try {
            const [tx, ty] = key.split('/').map(Number);
            const url = DEM_TILES.replace('{z}', Math.log2(n)).replace('{x}', tx).replace('{y}', ty);
            const res = await fetch(url, { signal });
            if (!res.ok) return;
            const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none' });
            const cv = document.createElement('canvas');
            cv.width = cv.height = 256;
            const cx = cv.getContext('2d', { willReadFrequently: true });
            cx.drawImage(bmp, 0, 0);
            const px = cx.getImageData(0, 0, 256, 256).data;
            const h = (i, j) => {
                const o = (clamp(j, 0, 255) * 256 + clamp(i, 0, 255)) * 4;
                return px[o] * 256 + px[o + 1] + px[o + 2] / 256 - 32768;
            };
            for (const p of list) {
                const fx = (p.x * n - tx) * 256 - 0.5, fy = (p.y * n - ty) * 256 - 0.5;
                const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
                p.z = Math.max(0,
                    (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) +
                    (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b);
            }
            changed = true;
        } catch (e) {
            if (e.name !== 'AbortError') console.warn('terrain tile', key, e.message);
        }
    }));
    return changed && !signal?.aborted;
}
