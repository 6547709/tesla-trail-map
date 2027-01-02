// Looks. Each theme = basemap style + trail material + HUD palette + defaults,
// and optionally a scene from fx.js.
import { DEM_TILES } from './terrain.js';

const OMT = 'https://tiles.openfreemap.org/planet';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR_OSM = '© OpenStreetMap contributors';
const ATTR_OMT = '© OpenFreeMap © OpenMapTiles © OpenStreetMap contributors';
const ATTR_DEM = 'Terrain: Mapzen / AWS';

const zoom = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];

const ROADS = [
    // id, classes, min zoom, width stops
    ['minor', ['minor', 'service', 'track'], 12.5, [12.5, 0.3, 15, 2, 18, 11]],
    ['street', ['secondary', 'tertiary'], 9.5, [9.5, 0.4, 13, 1.6, 15, 4, 18, 18]],
    ['major', ['primary', 'trunk'], 7, [7, 0.5, 11, 1.6, 14, 4.5, 18, 24]],
    ['motorway', ['motorway'], 5, [5, 0.6, 9, 1.6, 13, 4.5, 18, 28]],
];

/** Style drawn from vector tiles in the palette p. */
function vectorStyle(p, lang) {
    const src = { source: 'omt' };
    const layers = [{ id: 'bg', type: 'background', paint: { 'background-color': p.land } }];
    if (p.relief) layers.push(...reliefLayers(p.relief));
    if (p.green) {
        layers.push({
            id: 'green', type: 'fill', ...src, 'source-layer': 'landcover',
            filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]],
            paint: { 'fill-color': p.green, 'fill-opacity': zoom(6, 0.3, 12, 0.8), 'fill-antialias': false },
        }, {
            id: 'park', type: 'fill', ...src, 'source-layer': 'park', paint: { 'fill-color': p.green, 'fill-opacity': 0.5 },
        });
    }
    layers.push({
        id: 'water', type: 'fill', ...src, 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'],
        paint: { 'fill-color': p.water, ...(p.shore ? { 'fill-outline-color': p.shore } : {}) },
    }, {
        id: 'waterway', type: 'line', ...src, 'source-layer': 'waterway', minzoom: 8,
        paint: { 'line-color': p.shore || p.water, 'line-width': zoom(8, 0.4, 14, 2, 18, 8) },
    });
    if (p.shore) {
        layers.push({
            id: 'shore', type: 'line', ...src, 'source-layer': 'water',
            paint: { 'line-color': p.shore, 'line-width': zoom(6, 0.5, 14, 1.4), 'line-opacity': 0.8 },
        });
    }
    layers.push({
        id: 'border', type: 'line', ...src, 'source-layer': 'boundary',
        filter: ['all', ['<=', ['coalesce', ['get', 'admin_level'], 99], 4], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]],
        paint: { 'line-color': p.border, 'line-width': 0.8, 'line-dasharray': [3, 2] },
    });
    if (p.building && !p.extrude) {
        layers.push({
            id: 'building', type: 'fill', ...src, 'source-layer': 'building', minzoom: 13,
            paint: { 'fill-color': p.building, 'fill-opacity': zoom(13, 0, 14.5, 0.8) },
        });
    }
    for (const [id, cls, min, width] of ROADS) {
        const color = p.roads[id];
        if (!color) continue;
        const common = {
            type: 'line', ...src, 'source-layer': 'transportation', minzoom: min,
            filter: ['in', ['get', 'class'], ['literal', cls]], layout: { 'line-cap': 'round', 'line-join': 'round' },
        };
        if (p.roadGlow && (id === 'motorway' || id === 'major')) {
            layers.push({
                id: 'road-glow-' + id, ...common,
                paint: { 'line-color': color, 'line-width': zoom(7, 3, 14, 16, 18, 50), 'line-blur': zoom(7, 3, 14, 14, 18, 40), 'line-opacity': p.roadGlow },
            });
        }
        layers.push({ id: 'road-' + id, ...common, paint: { 'line-color': color, 'line-width': zoom(...width) } });
    }
    if (p.extrude) {
        layers.push({
            id: 'building3d', type: 'fill-extrusion', ...src, 'source-layer': 'building', minzoom: 13,
            paint: {
                'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, p.extrude[0], 60, p.extrude[1], 200, p.extrude[2]],
                'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.2, ['coalesce', ['get', 'render_height'], 5]],
                'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                'fill-extrusion-opacity': 0.82, 'fill-extrusion-vertical-gradient': true,
            },
        });
    }
    if (p.label) {
        const name = lang === 'zh'
            ? ['coalesce', ['get', 'name:zh-Hans'], ['get', 'name:zh'], ['get', 'name']]
            : ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
        const text = { 'text-color': p.label, 'text-halo-color': p.halo, 'text-halo-width': 1.3 };
        layers.push({
            id: 'road-name', type: 'symbol', ...src, 'source-layer': 'transportation_name', minzoom: 14,
            layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'symbol-spacing': 400 },
            paint: { ...text, 'text-opacity': 0.75 },
        });
        for (const [id, cls, min, max, size] of [
            ['suburb', ['suburb', 'town', 'quarter'], 10, 15, [10, 10.5, 15, 14]],
            ['city', ['city'], 4, 13, [4, 11, 8, 14, 12, 20]],
        ]) {
            layers.push({
                id: 'place-' + id, type: 'symbol', ...src, 'source-layer': 'place', minzoom: min, maxzoom: max,
                filter: ['in', ['get', 'class'], ['literal', cls]],
                layout: {
                    'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': zoom(...size),
                    'symbol-sort-key': ['coalesce', ['get', 'rank'], 99], 'text-letter-spacing': 0.06, 'text-max-width': 8, 'text-padding': 12,
                },
                paint: text,
            });
        }
    }
    return {
        version: 8, glyphs: GLYPHS,
        sources: { omt: { type: 'vector', url: OMT, attribution: ATTR_OMT }, ...(p.relief ? demSources() : {}) },
        layers, ...skyAndTerrain(p),
    };
}

const demSources = () => Object.fromEntries(['dem', 'demShade'].map(id => [id, {
    // Two instances: MapLibre advises against sharing one between mesh and shading.
    type: 'raster-dem', tiles: [DEM_TILES], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: ATTR_DEM,
}]));

const reliefLayers = r => [{
    id: 'relief', type: 'color-relief', source: 'demShade',
    paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], ...r.ramp] },
}, {
    id: 'shade', type: 'hillshade', source: 'demShade',
    paint: {
        'hillshade-method': 'standard', 'hillshade-exaggeration': 0.55, 'hillshade-illumination-direction': 300,
        'hillshade-shadow-color': r.shadow, 'hillshade-highlight-color': r.light, 'hillshade-accent-color': r.shadow,
    },
}];

const skyAndTerrain = p => ({
    ...(p.sky ? {
        sky: {
            'sky-color': p.sky[0], 'horizon-color': p.sky[1], 'fog-color': p.sky[2],
            'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.55,
        },
    } : {}),
    ...(p.relief ? { terrain: { source: 'dem', exaggeration: p.relief.exaggeration } } : {}),
});

/** Same mood from plain OSM raster tiles, used when vector tiles are unreachable. */
function rasterStyle(p) {
    const r = p.raster || {};
    return {
        version: 8,
        sources: {
            osm: { type: 'raster', tiles: [OSM], tileSize: 256, maxzoom: 19, attribution: ATTR_OSM },
            ...(p.relief ? demSources() : {}),
        },
        layers: [
            { id: 'bg', type: 'background', paint: { 'background-color': p.land } },
            ...(p.relief ? reliefLayers(p.relief) : []),
            ...(p.relief ? [] : [{ id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-fade-duration': 0, ...r } }]),
        ],
        ...skyAndTerrain(p),
    };
}

// brightness-min above brightness-max inverts the tiles: night mode for free.
const night = (o = {}) => ({ 'raster-brightness-min': 0.62, 'raster-brightness-max': 0.02, 'raster-saturation': -0.6, 'raster-contrast': 0.1, ...o });

export const THEMES = {
    neon: {
        name: { zh: '霓虹都市', en: 'Neon City' },
        hint: { zh: '夜色楼宇、发光轨迹、车灯', en: 'Night skyline, glowing trail' },
        swatch: 'linear-gradient(135deg,#0a0820,#2a0f52 45%,#ff2bd6 75%,#21e6ff)',
        camera: 'cinematic',
        map: {
            land: '#0a0c20', water: '#0a1436', shore: '#1c3f86', border: '#3a3470', building: '#141736',
            extrude: ['#222a66', '#4038a8', '#a040e0'], roadGlow: 0.22,
            roads: { minor: '#1a2148', street: '#25306a', major: '#3a3f96', motorway: '#6c3fb4' },
            label: '#9fb0ff', halo: '#080a18', sky: ['#060614', '#3a1768', '#150c34'],
            raster: night({ 'raster-saturation': -1, 'raster-brightness-min': 0.7, 'raster-opacity': 0.6 }),
        },
        trail: { color: 'car', width: 4, glow: 0.75, glowRadius: 20, rest: 0.72, opacity: 1, tail: 0.05, hot: '#ffffff', flow: 0.55, screen: true, night: 1 },
        cars: ['#21e6ff', '#ff2bd6', '#b6ff3c', '#ffb12b', '#8d7bff', '#ff5d5d'],
        hud: { ink: '#eef2ff', dim: '#9aa5dc', accent: '#21e6ff', accent2: '#ff2bd6', veil: '6,6,22', glow: true },
    },
    sunset: {
        name: { zh: '落日狂飙', en: 'Sunset Rush' },
        hint: { zh: '复古霓虹网格，迎着落日飞驰', en: 'Neon grid into a retro sun' },
        swatch: 'repeating-linear-gradient(0deg,#0000 0 7px,#ff2f92aa 7px 8px) 0 100%/100% 42% no-repeat,radial-gradient(circle at 50% 58%,#ffe14d 0,#ff3d7f 30%,#0000 31%),linear-gradient(#170a3a,#7a1670 50%,#ff5a6e 58%,#16062e 59%)',
        camera: 'cinematic', tilt: 79, scene: 'sunset',
        map: {
            land: '#12062a', water: '#0a0a3c', shore: '#5a2aa8', border: '#4a2270', building: '#1d0b40',
            extrude: ['#2c1060', '#6a1c8c', '#ff3d9a'], roadGlow: 0.12,
            roads: { street: '#2e1458', major: '#4b1d78', motorway: '#7a2a9a' },
            label: '#ffc2ec', halo: '#1a0836', sky: ['#1a0a3c', '#ff4f7a', '#3a1058'],
            raster: night({ 'raster-saturation': -1, 'raster-opacity': 0.35 }),
        },
        trail: {
            color: 'flow', width: 5, glow: 0.85, glowRadius: 22, rest: 0.92, opacity: 1, tail: 0.05, hot: '#fffbe0', flow: 0.5, screen: true, night: 1,
            ramp: ['#ff2f92', '#ff4b6e', '#ff7a3d', '#ffb52e', '#ffe14d', '#fff3a8'],
        },
        cars: ['#ffb52e', '#33e1ff', '#ff4fd0', '#a6ff4d', '#b48cff', '#ffffff'],
        hud: { ink: '#fff2fb', dim: '#e0a6d8', accent: '#ffcf3d', accent2: '#ff2f92', veil: '18,5,42', glow: true, openSky: true },
    },
    lava: {
        name: { zh: '熔岩烈焰', en: 'Lava Burn' },
        hint: { zh: '大地开裂，轨迹燃起火焰', en: 'Cracked earth, a trail on fire' },
        swatch: 'radial-gradient(ellipse at 30% 110%,#ffd24a 0,#ff6a10 22%,#a81c00 42%,#0000 64%),radial-gradient(ellipse at 85% 0,#ff5a10 0,#5a0f00 24%,#0000 46%),#120a08',
        camera: 'cinematic', scene: 'lava',
        map: {
            land: '#0e0a09', water: '#1a0704', shore: '#5a1606', border: '#40180c', building: '#17100e',
            extrude: ['#1d1411', '#4a1a0c', '#d9480a'],
            roads: { street: '#221612', major: '#341d15', motorway: '#4a2618' },
            label: '#d9a68c', halo: '#0e0806', sky: ['#0a0504', '#4a1204', '#160805'],
            raster: night({ 'raster-saturation': -1, 'raster-brightness-min': 0.3, 'raster-opacity': 0.6 }),
        },
        trail: {
            color: 'flow', width: 5, glow: 0.7, glowRadius: 18, rest: 0.95, opacity: 1, tail: 0.05, hot: '#fffbe0', flow: 0.3, screen: true, night: 1, finish: 'flame',
            ramp: ['#ff4a08', '#ff6a10', '#ff8a1a', '#ffae2e', '#ffd24a', '#fff0b0'],
        },
        cars: ['#ff7a1a', '#3fd0ff', '#ffe14a', '#ff4f8a', '#9dff6b', '#ffffff'],
        hud: { ink: '#fff4ea', dim: '#c99a84', accent: '#ff8a1a', accent2: '#ff3a10', veil: '12,6,4', glow: true },
    },
    matrix: {
        name: { zh: '数字矩阵', en: 'Digital Matrix' },
        hint: { zh: '代码雨、声呐扫描、故障闪烁', en: 'Code rain, sonar, glitches' },
        swatch: 'repeating-linear-gradient(90deg,#0000 0 9px,#020a06 9px 12px),repeating-linear-gradient(0deg,#0000 0 4px,#020a06 4px 6px),linear-gradient(200deg,#eafff2,#19ff7a 24%,#067a3a 55%,#01150b)',
        camera: 'cinematic', scene: 'matrix',
        map: {
            land: '#020806', water: '#03130d', shore: '#0b4a2c', border: '#0e4a2e', building: '#06170f',
            extrude: ['#06281a', '#0b6a3e', '#19ff7a'], roadGlow: 0.14,
            roads: { minor: '#07221a', street: '#0a3324', major: '#0d5236', motorway: '#128a55' },
            label: '#7dffb4', halo: '#020806', sky: ['#010604', '#06301c', '#020a06'],
            raster: night({ 'raster-saturation': -1, 'raster-opacity': 0.35 }),
        },
        trail: { color: 'car', width: 4, glow: 0.8, glowRadius: 18, rest: 0.8, opacity: 1, tail: 0.04, hot: '#ffffff', flow: 1, screen: true, night: 1, finish: 'glitch' },
        cars: ['#3dff8f', '#ffe14a', '#4ad8ff', '#ff5d8a', '#c79bff', '#ffffff'],
        hud: { ink: '#e8fff1', dim: '#74b894', accent: '#3dff8f', accent2: '#e8fff1', veil: '1,7,4', glow: true },
    },
    terrain: {
        name: { zh: '山河立体', en: 'Terrain 3D' },
        hint: { zh: '真实海拔地形、落日光影', en: 'Real elevation at golden hour' },
        swatch: 'linear-gradient(180deg,#f3b27a,#b9705a 38%,#41566a 39%,#1c2f3b)',
        camera: 'cinematic',
        map: {
            land: '#2c4148', water: '#16323f', shore: null, border: '#d8b48a', building: null,
            roads: { street: '#8d8a78', major: '#c0ab86', motorway: '#e0bd88' },
            label: '#fff3df', halo: '#26363c',
            sky: ['#5f86a8', '#f6c08c', '#d9a07c'],
            relief: {
                exaggeration: 1.5, shadow: '#14222c', light: '#ffdcab',
                ramp: [-10, '#16323f', 0, '#2f4a4b', 80, '#45604f', 300, '#6c7757', 700, '#94835e', 1300, '#ab8968', 2200, '#bb9f86', 3500, '#dccfc2', 5000, '#ffffff'],
            },
        },
        trail: { color: 'car', width: 4.5, glow: 0.45, glowRadius: 13, rest: 0.9, opacity: 1, tail: 0.05, hot: '#fffbe8', flow: 0.3, screen: false, night: 0.25 },
        cars: ['#ffb400', '#ff5a36', '#6fe3ff', '#d7ff6b', '#ff8ad8', '#ffffff'],
        hud: { ink: '#fffaf0', dim: '#f0dcc0', accent: '#ffc24a', accent2: '#ff7a4a', veil: '24,26,30', glow: false },
    },
    speed: {
        name: { zh: '速度热力', en: 'Speed Heat' },
        hint: { zh: '按车速变色，快慢一眼可见', en: 'Coloured by driving speed' },
        swatch: 'linear-gradient(90deg,#3b4cff,#00c8ff,#2bff9a,#ffe14a,#ff7a1a,#ff1f4b)',
        camera: 'follow',
        map: {
            land: '#101214', water: '#0a0c0e', shore: null, border: '#3a3f45', building: '#16191c',
            roads: { minor: '#1b1e22', street: '#24282d', major: '#2f343a', motorway: '#3d434a' },
            label: '#8b939c', halo: '#101214', sky: ['#0b0c0e', '#1e2226', '#101214'],
            raster: night({ 'raster-saturation': -1 }),
        },
        trail: {
            color: 'speed', width: 5, glow: 0.45, glowRadius: 14, rest: 0.95, opacity: 1, tail: 0.02, hot: '#ffffff', flow: 0, screen: true, night: 0.8,
            ramp: ['#3b4cff', '#00b4ff', '#1fe98f', '#ffe14a', '#ff7a1a', '#ff1f4b'],
        },
        cars: ['#ffffff', '#00b4ff', '#ffe14a', '#ff7a1a', '#1fe98f', '#ff1f4b'],
        hud: { ink: '#f5f6f7', dim: '#8d959e', accent: '#ffe14a', accent2: '#ff3b4b', veil: '8,9,10', glow: false, legend: true },
    },
    light: {
        name: { zh: '光绘轨迹', en: 'Light Painting' },
        hint: { zh: '所有行程同时生长，常走的路更亮', en: 'All drives bloom at once' },
        swatch: 'radial-gradient(circle at 50% 60%,#fff6d8 0,#ffb02e 16%,#b33a00 38%,#0a0503 72%)',
        camera: 'overview', together: true,
        map: {
            land: '#050404', water: '#0a0808', shore: '#1a1412', border: '#1d1714', building: null,
            roads: { major: '#120e0c', motorway: '#1a1411' },
            label: null, sky: ['#050404', '#140c08', '#050404'],
            raster: night({ 'raster-saturation': -1, 'raster-brightness-min': 0.16, 'raster-brightness-max': 0.01 }),
        },
        trail: {
            color: 'heat', width: 2, glow: 0.6, glowRadius: 14, rest: 0.72, opacity: 1, tail: 0.07, hot: '#fffdf2', flow: 0.25, screen: true, night: 1,
            ramp: ['#8a2b06', '#c94a08', '#ff7d12', '#ffad33', '#ffd980', '#fff8e1'],
        },
        cars: ['#ffb02e', '#4ab8ff', '#ff5d8a', '#9dff6b', '#c79bff', '#ffffff'],
        hud: { ink: '#fff6e6', dim: '#b89a78', accent: '#ffb02e', accent2: '#ff6a1a', veil: '5,4,4', glow: true },
    },
    poster: {
        name: { zh: '极简海报', en: 'Poster' },
        hint: { zh: '纸感留白，适合发朋友圈', en: 'Paper-white print for sharing' },
        swatch: 'linear-gradient(135deg,#f4efe6 55%,#d9412b 55%,#d9412b 62%,#1d1d1b 62%)',
        camera: 'overview',
        map: {
            land: '#f4efe6', water: '#dfe3df', shore: null, border: '#c9bfae', building: '#ebe4d8', green: '#eae7d8',
            roads: { minor: '#e9e1d4', street: '#dfd5c5', major: '#d3c7b4', motorway: '#c4b59e' },
            label: null, sky: ['#f4efe6', '#f4efe6', '#f4efe6'],
            raster: { 'raster-saturation': -0.85, 'raster-brightness-min': 0.35, 'raster-contrast': -0.1, 'raster-opacity': 0.55 },
        },
        trail: { color: 'car', width: 3.2, glow: 0, glowRadius: 0, rest: 1, opacity: 1, tail: 0, hot: '#d9412b', flow: 0, screen: false, night: 0 },
        cars: ['#d9412b', '#1f4e79', '#2d7a55', '#c98a1b', '#6b3fa0', '#1d1d1b'],
        hud: { ink: '#1d1d1b', dim: '#8a8172', accent: '#d9412b', accent2: '#1d1d1b', veil: '244,239,230', glow: false, layout: 'poster' },
    },
    classic: {
        name: { zh: '经典地图', en: 'Classic Map' },
        hint: { zh: '原来的 OpenStreetMap 底图', en: 'The original OpenStreetMap look' },
        swatch: 'linear-gradient(135deg,#f2efe9 30%,#aad3df 30% 55%,#c8e6b4 55% 75%,#f6c17a 75%)',
        camera: 'overview', raster: true,
        map: { land: '#f2efe9', raster: {}, sky: ['#a9cbe0', '#e8eef0', '#f2efe9'] },
        trail: { color: 'car', width: 5.5, glow: 0, glowRadius: 0, rest: 0.85, opacity: 0.95, tail: 0.02, hot: '#ffd3d0', flow: 0, screen: false, night: 0 },
        cars: ['#e81e25', '#2f6fed', '#a855f7', '#0c9d6c', '#e08a00', '#ec4899'],
        hud: { ink: '#1a1d21', dim: '#5c5e62', accent: '#e81e25', accent2: '#2f6fed', veil: '255,255,255', glow: false },
    },
};

export const buildStyle = (theme, lang, rasterOnly) =>
    (theme.raster || rasterOnly ? rasterStyle(theme.map) : vectorStyle(theme.map, lang));

/** Plain-text credits, burned into every exported video. */
export const attribution = (theme, rasterOnly) => {
    const raster = theme.raster || rasterOnly;
    const parts = theme.map.relief ? [ATTR_DEM] : [];
    if (!(raster && theme.map.relief)) parts.push(raster ? ATTR_OSM : ATTR_OMT);
    return parts.join(' · ');
};
