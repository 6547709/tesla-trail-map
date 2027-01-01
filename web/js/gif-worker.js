// GIF encoding off the main thread: one palette per frame, built by gifenc.
import { GIFEncoder, quantize, applyPalette } from '../vendor/gifenc.esm.js';

let gif;
onmessage = ({ data: m }) => {
    try {
        if (m.type === 'start') gif = GIFEncoder();
        else if (m.type === 'frame') {
            const rgba = new Uint8ClampedArray(m.buffer);
            const palette = quantize(rgba, 256, { format: 'rgb565' });
            gif.writeFrame(applyPalette(rgba, palette, 'rgb565'), m.width, m.height, { palette, delay: m.delay });
            postMessage({ type: 'ack' });
        } else {
            gif.finish();
            const bytes = gif.bytes();
            postMessage({ type: 'done', bytes }, [bytes.buffer]);
        }
    } catch (e) { postMessage({ type: 'error', message: String(e?.message || e) }); }
};
