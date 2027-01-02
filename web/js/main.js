import { Stage } from './stage.js';
import { THEMES } from './themes.js';
import { CAR_MODELS, PAINTS, carThumbnail, guessModel, loadModels } from './cars.js';
import { buildJourney } from './data.js';
import { dateRange, defaultTitle, km } from './hud.js';
import { exportClip } from './exporter.js';
import { TRACKS, beatPulse } from './music.js';
import { Soundtrack } from './soundtrack.js';
import { applyI18n, pick, setLang, state as i18n, t } from './i18n.js';

const $ = id => document.getElementById(id);
const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('ttm.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ttm.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const S = {
    cars: [], carId: 0, raw: null, span: null, days: 7,
    theme: THEMES[store.get('theme')] ? store.get('theme') : 'neon',
    camera: store.get('camera', null),       // null = the theme's own choice
    garage: store.get('garage', {}), editing: null,
    music: store.get('music', 'auto'),       // 'auto' = the theme's own, 'off' or a track
    playing: false, rate: 1, busy: null,
};
const exp = { format: 'mp4', ratio: '9:16', seconds: 15, short: 1080, music: true, ...store.get('export', {}) };
// 720p was the default up to v2.1.0 and was saved along with any other choice.
if (!store.get('exportV2', false)) { if (exp.short === 720) exp.short = 1080; store.set('export', exp); store.set('exportV2', true); }
if (S.music !== 'auto' && S.music !== 'off' && !TRACKS[S.music]) S.music = 'auto';

let toastTimer;
function toast(msg, bad = false) {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'on' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ''; }, bad ? 5000 : 3000);
}

let stage;
try {
    stage = new Stage($('map'), $('hud'), {
        onFallback: () => toast(t('rasterNow')),
        onGesture: () => { $('recentre').hidden = false; },
    });
} catch (e) {
    console.error(e);
    applyI18n();
    toast(t('noGl'), true);
    clearTimeout(toastTimer);
    throw e;
}

// ── journey ────────────────────────────────────────────────────────────────
const mode = () => (THEMES[S.theme].together ? 'overview' : S.camera || THEMES[S.theme].camera);

/** Playing time at 1×: grows slowly with distance, a year still fits a minute. */
function runSeconds(j) {
    if (j.together) return 12;
    return Math.min(60, 12 + 9 * Math.log10(1 + j.stats.dist / 1000) + Math.min(12, j.stats.drives * 0.5));
}

function makeJourney(privacy = 0) {
    return buildJourney(S.raw, { together: !!THEMES[S.theme].together, privacy });
}

function carName() {
    return S.cars.find(c => c.id === S.carId)?.name || (S.cars.length === 1 ? S.cars[0].name : t('all'));
}

function caption() {
    const st = stage.journey?.stats;
    stage.title = defaultTitle(carName());
    stage.subtitle = st ? dateRange(st.start, st.end) : '';
}

/** (Re)builds the journey from the last response; keeps the relative position. */
function rebuild(restart) {
    if (!S.raw) return false;
    const was = restart || !stage.total ? 0 : stage.time / stage.total;
    const j = makeJourney();
    if (!j) return false;
    sound.stop();
    stage.freeCamera = false;
    $('recentre').hidden = true;
    stage.setJourney(j, { mode: mode(), run: runSeconds(j) });
    caption();
    stage.time = was * stage.total;
    stage.render();
    syncDock();
    return true;
}

const toInput = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function setDays(days) {
    const end = new Date(), start = new Date();
    end.setHours(23, 59, 0, 0);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    // The server rejects windows above 365 days; a DST shift must not tip it over.
    if (end - start > 365 * 864e5) start.setTime(end - 365 * 864e5);
    $('from').value = toInput(start);
    $('to').value = toInput(end);
}
function markRange() {
    for (const b of $('ranges').children) b.classList.toggle('on', S.days ? +b.dataset.days === S.days : b.classList.contains('custom'));
}

async function load() {
    const a = new Date($('from').value), b = new Date($('to').value);
    if (isNaN(a) || isNaN(b)) return toast(t('badDate'), true);
    if (a >= b) return toast(t('orderDate'), true);
    if (b - a > 365 * 864e5) return toast(t('yearMax'), true);
    S.busy?.abort();
    const ctl = S.busy = new AbortController();
    const btn = $('load');
    btn.firstElementChild.textContent = t('loading');
    btn.disabled = true;
    try {
        const q = new URLSearchParams({ start_date: a.toISOString().slice(0, 19), end_date: b.toISOString().slice(0, 19), max_points: 2000 });
        if (S.carId) q.set('car_id', S.carId);
        const res = await fetch('trips?' + q, { signal: ctl.signal });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.message || `HTTP ${res.status}`);
        S.raw = body.data || [];
        if (!rebuild(true)) {
            S.raw = null;
            stop();
            toast(t('noData'), true);
            return;
        }
        play();
        const { stats, pointCount } = stage.journey;
        toast(`${stats.drives} ${t('drives')} · ${km(stats.dist)} ${t('km')} · ${pointCount.toLocaleString()} ${t('points')}`);
    } catch (e) {
        if (e.name === 'AbortError') return;
        console.error(e);
        S.raw = null;
        stop();
        toast(`${t('loadFail')}: ${e.message}`, true);
    } finally {
        if (S.busy === ctl) {
            S.busy = null;
            btn.disabled = false;
            btn.firstElementChild.textContent = t('show');
        }
    }
}

/** No data to show: clear what an earlier query left on the map. */
function stop() {
    S.playing = false;
    sound.stop();
    stage.journey = null;
    stage.path = null;
    stage.time = 0;
    stage.layer.setJourney(null, {});
    stage.render();
    syncDock();
}

// ── player ─────────────────────────────────────────────────────────────────
let last = 0;
const sound = new Soundtrack(() => syncSound());
const trackId = () => (TRACKS[S.music] ? S.music : S.theme);
stage.beat = at => {
    const rate = stage.exporting ? 1 : S.rate;
    return stage.path ? beatPulse(trackId(), (stage.path.intro + stage.run) / rate, at / rate) : 0;
};
/** Seconds between picture and sound, positive when the sound is ahead. */
function soundLead() {
    if (S.music === 'off' || !sound.level) { sound.stop(); return 0; }
    // At 2× the piece is half as long rather than twice as fast.
    const heard = sound.follow(trackId(), stage.total / S.rate, (stage.path.intro + stage.run) / S.rate, stage.time / S.rate);
    return heard === null ? 0 : heard - stage.time / S.rate;
}
function tick(now) {
    if (!S.playing || stage.exporting) return;
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000), lead = soundLead();
    last = now;
    stage.time = Math.min(stage.total, stage.time + (Math.abs(lead) > 0.3 ? lead : dt + lead * 0.08) * S.rate);
    if (stage.time >= stage.total) { S.playing = false; sound.stop(); }
    stage.render();
    syncDock();
    if (S.playing) requestAnimationFrame(tick);
}
function play() {
    if (!stage.journey) return;
    if (stage.time >= stage.total) stage.time = 0;
    if (S.playing) return;
    S.playing = true;
    last = performance.now();
    requestAnimationFrame(tick);
    syncDock();
}
function pause() { S.playing = false; sound.stop(); syncDock(); }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function syncDock() {
    const has = !!stage.journey, ended = has && stage.time >= stage.total;
    const icon = S.playing ? 'pause' : ended ? 'replay' : 'play';
    $('play').dataset.icon = icon;
    $('play').title = $('play').ariaLabel = t(icon);
    $('play').disabled = $('seek').disabled = $('openExport').disabled = !has;
    $('seek').value = has ? stage.time / stage.total * 1000 : 0;
    $('clock').textContent = has ? `${mmss(stage.time)} / ${mmss(stage.total)}` : '–';
}

// ── appearance ─────────────────────────────────────────────────────────────
function setTheme(id) {
    const wasTogether = !!THEMES[S.theme].together;
    S.theme = id;
    store.set('theme', id);
    const th = THEMES[id], light = ['poster', 'classic'].includes(id);
    document.body.dataset.tone = light ? 'light' : 'dark';
    document.documentElement.style.setProperty('--accent', th.hud.accent);
    stage.setTheme(id);
    if (S.raw) {
        if (wasTogether !== !!th.together) rebuild(false);
        else { stage.mode = mode(); stage.replan(); stage.time = Math.min(stage.time, stage.total); stage.render(); }
    }
    drawPanels();
}

function setCamera(m) {
    S.camera = m;
    store.set('camera', m);
    stage.freeCamera = false;
    $('recentre').hidden = true;
    if (stage.journey) {
        const f = stage.time / stage.total;
        stage.mode = mode(); stage.replan();
        stage.time = f * stage.total;
        stage.render();
    }
    drawPanels();
}

const DEFAULT_PAINT = 'black';
// v2.0.0 handed out these paints by itself and saved them with any other
// garage change. Drop them once, so that those cars get today's default.
const OLD_PAINT = ['red', 'white', 'blue', 'grey', 'silver', 'black'];
function fillGarage() {
    const old = !store.get('garageV2', false);
    S.cars.forEach((c, i) => {
        const g = S.garage[c.id] ??= {};
        if (old && g.paint === OLD_PAINT[i % OLD_PAINT.length]) delete g.paint;
        if (!CAR_MODELS[g.model]) g.model = guessModel(c);
        if (!PAINTS[g.paint]) g.paint = DEFAULT_PAINT;
    });
    store.set('garage', S.garage);
    store.set('garageV2', true);
    stage.garage = S.garage;
    stage.cars = S.cars;
}

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const button = (on, click, ...kids) => el('button', { type: 'button', className: on ? 'on' : '', onclick: click }, ...kids);

function drawPanels() {
    $('themeCards').replaceChildren(...Object.entries(THEMES).map(([id, th]) => {
        const sw = el('i'); sw.style.background = th.swatch;
        const b = button(false, () => setTheme(id), sw, el('b', { textContent: pick(th.name) }), el('small', { textContent: pick(th.hint) }));
        b.className = 'card' + (id === S.theme ? ' on' : '');
        return b;
    }));
    $('cameraList').replaceChildren(...['cinematic', 'follow', 'overview'].map(m => {
        const b = button(mode() === m, () => setCamera(m), t(m));
        b.disabled = !!THEMES[S.theme].together && m !== 'overview';
        return b;
    }));
    if (!$('garage').hidden) drawGarage();
    drawMusic();
    const pickCar = (id) => button(S.carId === id, () => { if (S.carId === id) return; S.carId = id; drawPanels(); load(); },
        id ? S.cars.find(c => c.id === id).name : t('all'));
    $('cars').replaceChildren(...(S.cars.length > 1 ? [0, ...S.cars.map(c => c.id)].map(pickCar) : []));
    $('cars').hidden = S.cars.length < 2;
}

function drawMusic() {
    const choose = id => { S.music = id; store.set('music', id); drawMusic(); syncSound(); };
    const row = (id, name, hint) => button(S.music === id, () => choose(id), el('b', { textContent: name }), el('small', { textContent: hint }));
    $('musicList').replaceChildren(
        row('auto', t('musicAuto'), pick(TRACKS[S.theme].name)),
        ...Object.entries(TRACKS).map(([id, m]) => row(id, pick(m.name), pick(m.hint))),
        row('off', t('musicOff'), ''));
}
function syncSound() {
    const off = S.music === 'off' || !sound.level;
    $('musicBtn').dataset.icon = off ? 'off' : 'on';
    $('musicBtn').classList.toggle('wait', !off && sound.blocked);
    $('musicBtn').title = !off && sound.blocked ? t('musicWait') : '';
}
function setVolume(v) {
    sound.volume = v / 100;
    $('volume').value = v;
    $('volumeOut').textContent = v + '%';
    syncSound();
}

/** Detailed models of the cars in use; the others follow once the garage is opened. */
const loadGarageModels = () => loadModels(Object.values(S.garage).map(g => g.model)).then(() => stage.render());

function drawGarage() {
    if (!S.cars.length) return;
    if (!S.cars.some(c => c.id === S.editing)) S.editing = S.carId || S.cars[0].id;
    const g = S.garage[S.editing];
    const change = patch => { Object.assign(g, patch); store.set('garage', S.garage); stage.render(); drawGarage(); };
    $('garageCars').replaceChildren(...S.cars.map(c => button(c.id === S.editing, () => { S.editing = c.id; drawGarage(); }, c.name)));
    const hex = PAINTS[g.paint].hex || stage.trailHex(S.editing);
    $('models').replaceChildren(...Object.entries(CAR_MODELS).map(([id, m]) => {
        const b = button(false, () => change({ model: id }),
            el('img', { src: carThumbnail(id, hex), alt: '' }),
            el('b', { textContent: m.name }),
            el('small', { textContent: [pick(m.tag), m.years].filter(Boolean).join(' ') }));
        b.className = 'card' + (id === g.model ? ' on' : '');
        return b;
    }));
    const { credit } = CAR_MODELS[g.model];
    $('credit').textContent = credit ? `${t('modelBy')} ${credit}` : '';
    $('paints').replaceChildren(...Object.entries(PAINTS).map(([id, p]) => {
        const b = button(id === g.paint, () => change({ paint: id }));
        b.style.background = p.hex || `conic-gradient(${THEMES[S.theme].cars.slice(0, 4).join()},${THEMES[S.theme].cars[0]})`;
        b.title = b.ariaLabel = pick(p);
        return b;
    }));
}

// ── export ─────────────────────────────────────────────────────────────────
const CHOICES = {
    seconds: { mp4: [10, 15, 30, 60], gif: [6, 10, 15] },
    short: { mp4: [[1080, '1080p'], [720, '720p']], gif: [[320, '320p'], [480, '480p']] },
};
function drawExport() {
    const secs = CHOICES.seconds[exp.format], shorts = CHOICES.short[exp.format];
    if (!secs.includes(exp.seconds)) exp.seconds = secs[1];
    if (!shorts.some(s => s[0] === exp.short)) exp.short = shorts[0][0];
    $('optSeconds').replaceChildren(...secs.map(s => el('button', { type: 'button', value: s, textContent: `${s} ${t('sec')}` })));
    $('optShort').replaceChildren(...shorts.map(([v, n]) => el('button', { type: 'button', value: v, textContent: n })));
    for (const seg of document.querySelectorAll('[data-opt]')) {
        for (const b of seg.children) {
            b.classList.toggle('on', b.value === String(exp[seg.dataset.opt]));
            b.onclick = () => {
                const v = b.value, key = seg.dataset.opt;
                exp[key] = key === 'seconds' || key === 'short' ? +v : v;
                store.set('export', exp);
                drawExport();
            };
        }
    }
    $('gifHint').hidden = exp.format !== 'gif';
    $('expMusicRow').hidden = exp.format === 'gif';
    $('expMusic').checked = exp.music;
    $('expMusicName').textContent = pick(TRACKS[trackId()].name);
}

let clipUrl = null, clipFile = null, job = null;
async function runExport() {
    const privacy = $('expPrivacy').checked;
    const journey = makeJourney(privacy ? 700 : 0);
    if (!journey.visible || !journey.drives.some(d => d.pts.some((p, i) => i && !p.hidden && !d.pts[i - 1].hidden))) {
        return toast(t('allHidden'), true);
    }
    pause();
    $('exporter').close();
    document.body.classList.add('exporting');
    $('progress').hidden = false;
    const live = stage.journey, run = stage.run, at = stage.time, hudOn = stage.hudOn;
    job = new AbortController();
    try {
        stage.exporting = true;              // no live repaint while swapping journeys
        stage.hudOn = $('expHud').checked;
        stage.setJourney(journey, { mode: mode(), run });
        if ($('caption').value.trim()) stage.title = $('caption').value.trim();
        const { blob, ext, complete } = await exportClip(stage, {
            ...exp, music: exp.music ? trackId() : null, fps: exp.format === 'gif' ? 12.5 : 30, signal: job.signal,
            onProgress(f, left) {
                $('bar').value = f;
                $('pct').textContent = Math.round(f * 100) + '%';
                $('eta').textContent = f > 0.03 ? `${t('left')} ${left >= 60 ? Math.floor(left / 60) + ' ' + t('minute') + ' ' : ''}${Math.round(left % 60)} ${t('second')}` : '';
            },
        });
        showClip(blob, ext);
        if (!complete) toast(t('tilesSlow'));
    } catch (e) {
        if (e.name !== 'AbortError') { console.error(e); toast(`${t('expFail')}: ${e.message}`, true); }
    } finally {
        job = null;
        document.body.classList.remove('exporting');
        $('progress').hidden = true;
        $('bar').value = 0; $('pct').textContent = '0%'; $('eta').textContent = '';
        stage.exporting = false;
        stage.hudOn = hudOn;
        stage.setJourney(live, { mode: mode(), run });
        caption();
        stage.time = at;
        stage.render();
        syncDock();
    }
}

function showClip(blob, ext) {
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = URL.createObjectURL(blob);
    const d = new Date(), name = `tesla-trail-${toInput(d).replace(/[-:]/g, '').replace('T', '-')}.${ext}`;
    clipFile = new File([blob], name, { type: blob.type });
    $('preview').replaceChildren(ext === 'gif'
        ? el('img', { src: clipUrl, alt: name })
        : el('video', { src: clipUrl, controls: true, loop: true, muted: !exp.music, autoplay: true, playsInline: true }));
    $('fileInfo').textContent = `${name} · ${(blob.size / 1048576).toFixed(1)} MB`;
    $('download').href = clipUrl;
    $('download').download = name;
    // The system share sheet only exists on https or localhost.
    $('shareBtn').hidden = !navigator.canShare?.({ files: [clipFile] });
    $('expForm').hidden = true;
    $('expDone').hidden = false;
    $('exporter').showModal();
}

// ── wiring ─────────────────────────────────────────────────────────────────
function measure() {
    if (stage.exporting) return;
    const H = innerHeight;
    stage.insets = {
        top: $('top').getBoundingClientRect().bottom, bottom: H - $('dock').getBoundingClientRect().top + 16, // + the map credits line
        left: 0, right: 0,
    };
    stage.map.resize();
    stage.replan();
    stage.render();
}
function openPanel(id) {
    for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== id || !p.hidden;
    for (const b of document.querySelectorAll('[data-panel]')) b.classList.toggle('on', !$(b.dataset.panel).hidden);
    if (id === 'garage' && !$('garage').hidden) {
        drawGarage();
        for (const model of Object.keys(CAR_MODELS)) loadModels([model]).then(() => { if (!$('garage').hidden) drawGarage(); stage.render(); });
    }
}
document.querySelectorAll('[data-panel]').forEach(b => { b.onclick = () => openPanel(b.dataset.panel); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.panel, [data-panel]')) openPanel(null); });

$('ranges').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    S.days = +b.dataset.days || 0;
    markRange();
    if (S.days) { setDays(S.days); load(); }
    measure();
};
for (const id of ['from', 'to']) $(id).onchange = () => { S.days = 0; markRange(); };
$('load').onclick = load;
$('play').onclick = () => (S.playing ? pause() : play());
$('seek').oninput = e => { stage.time = e.target.value / 1000 * stage.total; pause(); stage.render(); syncDock(); };
$('rate').onchange = e => { S.rate = +e.target.value; };
$('hudOn').onchange = e => { stage.hudOn = e.target.checked; stage.replan(); stage.render(); };
function setCarSize(pct) {
    stage.carSize = pct / 100;
    $('carSize').value = pct;
    $('carSizeOut').textContent = pct + '%';
}
// The panel can lie over the car, so only the slider stays while it moves.
$('carSize').oninput = e => { $('garage').classList.add('peek'); setCarSize(+e.target.value); store.set('carSize', +e.target.value); stage.render(); };
for (const ev of ['change', 'pointerup', 'pointercancel', 'blur']) $('carSize').addEventListener(ev, () => $('garage').classList.remove('peek'));
$('recentre').onclick = () => { stage.freeCamera = false; $('recentre').hidden = true; stage.render(); };
$('lang').onclick = () => { setLang(i18n.lang === 'zh' ? 'en' : 'zh'); $('lang').textContent = i18n.lang === 'zh' ? 'EN' : '中文'; caption(); setTheme(S.theme); syncDock(); measure(); };
$('openExport').onclick = () => { $('expForm').hidden = false; $('expDone').hidden = true; drawExport(); $('exporter').showModal(); };
$('expForm').onsubmit = e => { if (e.submitter?.value !== 'close') { e.preventDefault(); } };
$('make').onclick = runExport;
$('again').onclick = () => { $('expForm').hidden = false; $('expDone').hidden = true; drawExport(); };
$('closeDone').onclick = () => $('exporter').close();
$('exporter').onclose = () => $('preview').querySelector('video')?.pause();
$('expMusic').onchange = e => { exp.music = e.target.checked; store.set('export', exp); };
$('volume').oninput = e => { setVolume(+e.target.value); store.set('volume', +e.target.value); };
// No frames are drawn in a hidden tab, so the sound must not run on.
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.stop(); });
$('shareBtn').onclick = () => navigator.share({ files: [clipFile] }).catch(() => {});
$('cancelExp').onclick = () => job?.abort();
addEventListener('resize', measure);
addEventListener('beforeunload', e => { if (job) e.preventDefault(); });
addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'Enter') load();
    else if (e.code === 'Space' && !e.target.closest('input, button, select, dialog')) { e.preventDefault(); $('play').click(); }
    else if (e.key === 'Escape') openPanel(null);
});

applyI18n();
$('lang').textContent = i18n.lang === 'zh' ? 'EN' : '中文';
markRange();
setDays(S.days);
setCarSize(Math.min(200, Math.max(40, +store.get('carSize', 100) || 100)));
setVolume(Math.min(100, Math.max(0, +store.get('volume', 70))));
setTheme(S.theme);
measure();
syncDock();
globalThis.__stage = stage; // handy in the console and for automated checks

(async () => {
    fetch('version').then(r => r.json()).then(v => { $('version').textContent = 'v' + v.version; }).catch(() => {});
    try {
        const health = await fetch('health').then(r => r.json());
        if (health.status !== 'healthy') toast(t('dbFail'), true);
        const cars = await fetch('cars').then(r => r.json());
        S.cars = cars.data || [];
    } catch { toast(t('offline'), true); return; }
    if (!S.cars.length) { toast(t('noCars'), true); return; }
    if (S.cars.length === 1) S.carId = S.cars[0].id;
    fillGarage();
    drawPanels();
    measure();
    load();
    loadGarageModels();
})();
