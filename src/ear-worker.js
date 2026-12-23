// Runs the speech model away from the page, so the wheels keep turning while it listens.
import * as ort from '../vendor/ort/ort.wasm.bundle.min.mjs';
import { createShruti } from '../vendor/shruti/index.mjs';

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL('../vendor/ort/ort-wasm-simd-threaded.wasm', import.meta.url).href };
const BASE = 'https://huggingface.co/udgamlabs/Shruti-ONNX/resolve/main/';
const SIZE = 54e6;
let asr = null, tongue = null;

async function load(lang) {
  // the Hindi model also knows Indian English, so it listens for the English page
  const code = lang === 'en' ? 'hi' : lang; tongue = lang;
  let got = 0; const shelf = await caches.open('viva-ears-1').catch(() => null);
  const get = async (url) => {
    const kept = await shelf?.match(url);
    if (kept) { const b = await kept.arrayBuffer(); got += b.byteLength; postMessage({ type: 'progress', p: Math.min(0.97, got / SIZE) }); return new Response(b); }
    const r = await fetch(url); if (!r.ok) return r;
    const parts = [], rd = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; postMessage({ type: 'progress', p: Math.min(0.97, got / SIZE) }); }
    const b = await new Blob(parts).arrayBuffer(); await shelf?.put(url, new Response(b.slice(0))).catch(() => {}); return new Response(b);
  };
  asr = await createShruti({ ort, language: code, variant: 'int8', baseUrl: `${BASE}${code}/onnx-int8/`, fetchFn: get });
  await asr.transcribe(new Float32Array(8000).map(() => (Math.random() - 0.5) * 0.01), { beams: 1 });
}

onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'load') { await load(m.lang); postMessage({ type: 'ready' }); }
    if (m.type === 'hear') {
      let peak = 0.01; for (const v of m.samples) peak = Math.max(peak, Math.abs(v));
      const x = m.samples.map((v) => v * Math.min(8, 0.8 / peak)), t = performance.now();
      const { text } = await asr.transcribe(x, { beams: 3, language: tongue === 'en' ? 'en' : null, loops: 'cut' });
      postMessage({ type: 'text', id: m.id, text, ms: Math.round(performance.now() - t) });
    }
  } catch (e) { postMessage({ type: 'error', id: m.id, error: String(e?.message ?? e) }); }
};
