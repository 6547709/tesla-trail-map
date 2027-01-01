// Composes, and for export also encodes, away from the page's own thread.
import { renderMusic } from './music.js';
import { encodeAac } from './aac.js';

onmessage = ({ data: { id, duration, arrival, encode } }) => {
    try {
        const [left, right] = renderMusic(id, duration, arrival);
        if (encode) postMessage({ frames: encodeAac(left, right) });
        else postMessage({ left, right }, [left.buffer, right.buffer]);
    } catch (e) { postMessage({ error: String(e?.message || e) }); }
};
