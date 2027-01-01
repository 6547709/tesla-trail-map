// Adds an AAC track to the video-only MP4 that the H.264 encoder writes.
import { ASC, RATE } from './aac.js';

const u16 = v => [v >>> 8 & 255, v & 255];
const u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255];
const text = s => [...s].map(c => c.charCodeAt(0));
const box = (type, ...parts) => { const body = parts.flat(); return [...u32(body.length + 8), ...text(type), ...body]; };
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);

function* boxes(b, from, to) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (let p = from; p + 8 <= to;) {
        let size = v.getUint32(p), head = 8;
        if (size === 1) { size = v.getUint32(p + 8) * 2 ** 32 + v.getUint32(p + 12); head = 16; }
        if (size === 0) size = to - p;
        if (size < head || p + size > to) throw new Error('mp4');
        yield { type: String.fromCharCode(...b.subarray(p + 4, p + 8)), at: p, body: p + head, end: p + size };
        p += size;
    }
}
function find(b, path, from = 0, to = b.length) {
    for (const x of boxes(b, from, to)) if (x.type === path[0]) return path.length > 1 ? find(b, path.slice(1), x.body, x.end) : x;
    throw new Error('mp4 ' + path[0]);
}

function audioTrack(id, frames, seconds, movieScale, perChunk, offsets) {
    const total = frames.length * 1024, matrix = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);
    const long = Math.round(seconds * movieScale), rate = Math.round(frames.reduce((a, f) => a + f.length, 0) * 8 * RATE / total);
    const runs = [];
    perChunk.forEach((n, i) => { if (!runs.length || runs[runs.length - 1][1] !== n) runs.push([i + 1, n]); });
    const config = [0x40, 0x15, 0, 0x18, 0, ...u32(rate * 2), ...u32(rate), 5, ASC.length, ...ASC];
    const es = [0, 0, 0, 4, config.length, ...config, 6, 1, 2];
    return box('trak',
        full('tkhd', 3, u32(0), u32(0), u32(id), u32(0), u32(long), u32(0), u32(0), u16(0), u16(0), u16(0x100), u16(0), matrix, u32(0), u32(0)),
        // The first 1024 samples only prime the decoder.
        box('edts', full('elst', 0, u32(1), u32(long), u32(1024), u32(0x10000))),
        box('mdia',
            full('mdhd', 0, u32(0), u32(0), u32(RATE), u32(total), u16(0x55c4), u16(0)),
            full('hdlr', 0, u32(0), text('soun'), u32(0), u32(0), u32(0), text('Sound'), 0),
            box('minf',
                full('smhd', 0, u32(0)),
                box('dinf', full('dref', 0, u32(1), full('url ', 1))),
                box('stbl',
                    full('stsd', 0, u32(1), box('mp4a', u32(0), u16(0), u16(1), u32(0), u32(0), u16(2), u16(16), u32(0), u16(RATE), u16(0),
                        full('esds', 0, 3, es.length, es))),
                    full('stts', 0, u32(1), u32(frames.length), u32(1024)),
                    full('stsc', 0, u32(runs.length), runs.flatMap(([c, n]) => [...u32(c), ...u32(n), ...u32(1)])),
                    full('stsz', 0, u32(0), u32(frames.length), frames.flatMap(f => u32(f.length))),
                    full('stco', 0, u32(offsets.length), offsets.flatMap(u32))))));
}

/**
 * @param {Uint8Array} mp4         file with one video track
 * @param {Uint8Array[]} frames    AAC access units, the first one is priming
 * @param {number} seconds         playing time
 * @returns {Blob}
 */
export function addAudio(mp4, frames, seconds) {
    const view = new DataView(mp4.buffer, mp4.byteOffset, mp4.byteLength);
    const ftyp = find(mp4, ['ftyp']), moov = find(mp4, ['moov']), mdat = find(mp4, ['mdat']);
    const mvhd = find(mp4, ['moov', 'mvhd']), stco = find(mp4, ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stco']);
    const n = view.getUint32(stco.body + 4);
    const video = Array.from({ length: n }, (_, i) => view.getUint32(stco.body + 8 + i * 4));

    // Interleave: after each video chunk, the sound that goes with it.
    const perChunk = [], parts = [], at = { video: [], audio: [] };
    let pos = 0, used = 0;
    for (let i = 0; i < n; i++) {
        const chunk = mp4.subarray(video[i], i + 1 < n ? video[i + 1] : mdat.end);
        at.video.push(pos); parts.push(chunk); pos += chunk.length;
        const upTo = Math.round(frames.length * (i + 1) / n);
        if (upTo === used) continue;
        at.audio.push(pos); perChunk.push(upTo - used);
        for (; used < upTo; used++) { parts.push(frames[used]); pos += frames[used].length; }
    }
    const old = mp4.slice(moov.body, moov.end), scale = view.getUint32(mvhd.body + (mp4[mvhd.body] ? 20 : 12));
    const nextId = mvhd.end - 4 - moov.body, id = view.getUint32(mvhd.end - 4);
    const build = base => audioTrack(id, frames, seconds, scale, perChunk, at.audio.map(o => o + base));
    const moovSize = 8 + old.length + build(0).length;
    const base = ftyp.end - ftyp.at + moovSize + 8;
    const w = new DataView(old.buffer);
    w.setUint32(nextId, id + 1);
    at.video.forEach((o, i) => w.setUint32(stco.body - moov.body + 8 + i * 4, o + base));
    return new Blob([
        mp4.subarray(ftyp.at, ftyp.end), new Uint8Array([...u32(moovSize), ...text('moov')]), old, new Uint8Array(build(base)),
        new Uint8Array([...u32(pos + 8), ...text('mdat')]), ...parts,
    ], { type: 'video/mp4' });
}
