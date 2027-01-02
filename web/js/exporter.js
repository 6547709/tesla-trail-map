// Frame-by-frame export. Time is stepped, not recorded: a slow computer takes
// longer but never drops a frame. Encoding is WebAssembly because the browser's
// own encoder (WebCodecs) is unavailable on plain-http LAN addresses, which is
// how most people open this app.
import { musicForExport } from './soundtrack.js';
import { addAudio } from './mp4-audio.js';

const SIZES = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:3': [4, 3] };

/** Output pixels and layout size (CSS px) for a setting. */
export function frameSize(ratio, short) {
    const [a, b] = SIZES[ratio];
    const even = v => Math.round(v / 2) * 2;
    const width = even(a >= b ? short * a / b : short), height = even(a >= b ? short : short * b / a);
    const scale = short / 540;       // lay out as if 540 px on the short side
    return { width, height, scale, cssW: width / scale, cssH: height / scale };
}

// Yielding through a message keeps running at full speed in hidden tabs,
// where timers are throttled to one per second.
const channel = new MessageChannel();
const waiting = [];
channel.port1.onmessage = () => waiting.shift()?.();
const breathe = () => new Promise(r => { waiting.push(r); channel.port2.postMessage(0); });

async function settle(stage, ms) {
    const until = performance.now() + ms;
    stage.map.redraw();
    while (!stage.map.areTilesLoaded() || !stage.map.isStyleLoaded()) {
        if (performance.now() > until) return false;
        await new Promise(r => setTimeout(r, 12));
        stage.map.redraw();
    }
    return true;
}

function loadScript(src) {
    return new Promise((ok, fail) => {
        const s = document.createElement('script');
        s.src = src; s.onload = ok; s.onerror = () => fail(new Error('encoder'));
        document.head.append(s);
    });
}

async function videoSink(width, height, fps, busy) {
    if (!globalThis.HME) await loadScript(new URL('../vendor/h264-mp4-encoder.min.js', import.meta.url).href);
    const enc = await HME.createH264MP4WorkerEncoder({
        width, height, frameRate: fps, speed: 3, // Scenes in motion everywhere would otherwise make very large files.
        quantizationParameter: (Math.min(width, height) < 1000 ? 24 : 26) + (busy ? 3 : 0), groupOfPictures: fps,
    });
    return {
        type: 'video/mp4', ext: 'mp4',
        add: canvas => enc.addFrame(canvas),
        finish: async () => { const b = await enc.finalize(); enc.delete(); return b; },
        abort: () => enc.delete(),
    };
}

function gifSink(width, height, fps) {
    const w = new Worker(new URL('./gif-worker.js', import.meta.url), { type: 'module' });
    let pending = 0, wake = null, fail = null, done = null;
    w.onmessage = ({ data }) => {
        if (data.type === 'ack') pending--;
        if (data.type === 'done') done = data.bytes;
        if (data.type === 'error') fail = new Error(data.message);
        wake?.();
    };
    w.onerror = e => { fail = new Error(e.message || 'worker'); wake?.(); };
    const until = async cond => { while (!cond()) { if (fail) throw fail; await new Promise(r => { wake = r; }); } if (fail) throw fail; };
    w.postMessage({ type: 'start' });
    return {
        type: 'image/gif', ext: 'gif',
        async add(canvas) {
            await until(() => pending < 4);
            const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
            pending++;
            w.postMessage({ type: 'frame', buffer: data.buffer, width, height, delay: Math.round(1000 / fps) }, [data.buffer]);
        },
        async finish() { w.postMessage({ type: 'end' }); await until(() => done); w.terminate(); return done; },
        abort: () => w.terminate(),
    };
}

/**
 * @param {Stage} stage  already holding the journey to export
 * @param {object} o {format, ratio, short, seconds (whole clip), fps, music (track or null), signal, onProgress}
 * @returns {Promise<{blob: Blob, ext: string, complete: boolean}>}
 */
export async function exportClip(stage, o) {
    const size = frameSize(o.ratio, o.short);
    const box = stage.container, view = box.parentElement;
    const before = {
        css: box.style.cssText, ratio: stage.map.getPixelRatio(), insets: stage.insets,
        run: stage.run, time: stage.time, free: stage.freeCamera,
    };
    const out = document.createElement('canvas');
    out.width = size.width; out.height = size.height;
    const ctx = out.getContext('2d', { alpha: false, willReadFrequently: o.format === 'gif' });
    const hud = document.createElement('canvas');
    hud.width = size.width; hud.height = size.height;
    const hctx = hud.getContext('2d');
    hctx.setTransform(size.scale, 0, 0, size.scale, 0, 0);

    let sink = null, music = null, complete = true;
    stage.exporting = true;
    try {
        sink = o.format === 'gif' ? gifSink(size.width, size.height, o.fps) : await videoSink(size.width, size.height, o.fps, !!stage.theme.scene);
        // The map itself takes on the output shape, scaled to fit the window.
        const fit = Math.min(view.clientWidth * 0.92 / size.cssW, view.clientHeight * 0.8 / size.cssH, 1);
        box.style.cssText = `position:absolute;left:50%;top:46%;right:auto;bottom:auto;width:${size.cssW}px;height:${size.cssH}px;transform:translate(-50%,-50%) scale(${fit})`;
        stage.map.setPixelRatio(size.scale);
        stage.map.resize();
        stage.insets = { top: 0, right: 0, bottom: 0, left: 0 };
        stage.freeCamera = false;
        stage.clip = o.seconds;
        stage.replan();
        if (o.music && o.format === 'mp4') {
            music = musicForExport(o.music, stage.total, stage.path.intro + stage.run);
            music.result.catch(() => {});            // reported when it is awaited below
        }
        await stage.liftDone;
        await document.fonts.load('600 20px "Chakra Petch"').catch(() => {});

        const frames = Math.round(stage.total * o.fps);
        const t0 = performance.now();
        stage.pose(0);
        complete = await settle(stage, 15000);
        let patience = 40000;                              // total time spent waiting for tiles
        for (let i = 0; i < frames; i++) {
            o.signal.throwIfAborted();
            stage.pose(i / o.fps);
            const w0 = performance.now();
            if (!await settle(stage, Math.min(4000, patience))) complete = false;
            patience = Math.max(150, patience - Math.max(0, performance.now() - w0 - 60));
            // settle() ends with a redraw and only microtasks lie in between,
            // so the WebGL buffer still holds that picture here.
            ctx.drawImage(stage.map.getCanvas(), 0, 0, size.width, size.height);
            stage.drawHud(hctx, size.cssW, size.cssH, { live: false, insets: stage.insets });
            ctx.drawImage(hud, 0, 0);
            await sink.add(out);
            const spent = (performance.now() - t0) / 1000;
            o.onProgress((i + 1) / frames, spent / (i + 1) * (frames - i - 1), out);
            await breathe();
        }
        const bytes = await sink.finish();
        sink = null;
        if (o.format === 'gif') return { blob: new Blob([bytes], { type: 'image/gif' }), ext: 'gif', complete };
        const blob = music ? addAudio(bytes, (await music.result).frames, stage.total) : new Blob([bytes], { type: 'video/mp4' });
        return { blob, ext: 'mp4', complete };
    } finally {
        sink?.abort();
        music?.cancel();
        box.style.cssText = before.css;
        stage.map.setPixelRatio(before.ratio);
        stage.map.resize();
        Object.assign(stage, { insets: before.insets, run: before.run, freeCamera: before.free, clip: 0, exporting: false });
        stage.replan();
        stage.time = before.time;
        stage.render();
    }
}
