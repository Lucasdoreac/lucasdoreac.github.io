// Fonemizador (@semfence/dizione-ptbr, TypeScript) + modelo (ONNX Runtime Web, WASM) fora da thread principal.
// Mensagens de entrada: {type: "load"} e {type: "speak", id, text, voice, speed}.
// Saída: status, ready, sentence (com o áudio assim que fica pronto), done (clipe inteiro), error.
//
// Motor de síntese (mesmo contrato do PiVo, Apache-2.0):
//   encoder.onnx      tokens, stress, voice, lengths      -> encoded, log_durations
//   (host)            durações, repetição por quadro, 4 sinais de fase por quadro
//   decoder.onnx      expanded(96+4), position, cache     -> 20 features por quadro de 10 ms (em pedaços, com cache)
//   conditioning.onnx features + períodos de pitch        -> condicionamento do vocoder
//   vocoder_step.onnx FARGAN (Xiph/Opus, BSD-3-Clause)    -> 40 amostras por passo, 4 passos por quadro
//   (host)            de-ênfase 0,85                      -> áudio de 16 kHz
// O vocoder é sequencial e minúsculo: roda em WASM (CPU); WebGPU não ajudaria.

import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs";
import { Dizione } from "./assets/dizione/engine.js";
import * as symbols from "./assets/dizione/symbols.js";
const symbols_ = symbols;
import { makeTokenizer } from "./tokens.js";

const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
let dizione, tokenize, config, sessions = {}, phoneIds;
const status = (text, progress) => postMessage({ type: "status", text, progress });

// Suba quando os arquivos de assets/ mudarem, para os navegadores baixarem de novo.
const VERSION = "1";

// Arquivos baixados ficam no cache do navegador: a segunda visita começa sem rede.
async function download(url, label) {
  const key = `${url}?v=${VERSION}`;
  let store = null;
  try {
    store = await caches.open("pingo-ptbr-" + VERSION);
    const hit = await store.match(key);
    if (hit) return new Uint8Array(await hit.arrayBuffer());
  } catch (error) { store = null; }
  const bytes = await fetchBytes(key, label);
  if (store) store.put(key, new Response(bytes)).catch(() => {});
  return bytes;
}

async function fetchBytes(url, label) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body || !total) return new Uint8Array(await response.arrayBuffer());
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    status(label, received / total);
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

async function loadPhonemizer() {
  status("Carregando o fonemizador");
  const [lexicon, table] = await Promise.all([
    download("assets/dizione/data/lexicon.tsv", "Carregando o dicionário").then((b) => new TextDecoder().decode(b)),
    download("assets/dizione/data/open_table.json", "Carregando o dicionário").then((b) => JSON.parse(new TextDecoder().decode(b))),
  ]);
  dizione = new Dizione(lexicon, table);
  tokenize = makeTokenizer(symbols);
  // Fonemas e <unk> são os únicos tokens com pelo menos 1 quadro (como no treino).
  const index = new Map(symbols.SYMBOLS.map((s, i) => [s, i]));
  phoneIds = new Set([...symbols.PHONES, "<unk>"].map((s) => index.get(s)));
}

async function loadModel() {
  config = await (await fetch("assets/model.json")).json();
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1;
  for (const name of ["encoder", "decoder", "conditioning", "vocoder_step"]) {
    const bytes = await download(`assets/${name}.onnx`, "Carregando o modelo");
    status("Iniciando o modelo");
    sessions[name] = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "basic" });   // "basic": os níveis maiores fundem DequantizeLinear com perda
  }
  await synthesize(tokenize(dizione.pieces("Olá.")), 0, 1);   // aquece e confere que o navegador roda tudo
}

const ABBREVIATIONS = /(?:(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9_])(?:dr|dra|prof|profa|sr|sra|srta|av|tel|obs|etc|ex|nº|vs)|(?<![A-Za-zÀ-ÖØ-öø-ÿ0-9_])[A-ZÀ-ÖØ-Ý])\.$/i;

// Frases, sem quebrar depois de títulos, iniciais ou dentro de números (igual a tiny_voca.infer.sentences).
function sentences(text) {
  const parts = [];
  let current = "";
  for (const piece of text.replace(/\s+/g, " ").trim().split(/(?<=[.!?…]["')\]]?)\s+(?=["'(\[]?[A-Z0-9À-ÖØ-Ý])/)) {
    current = current ? current + " " + piece : piece;
    if (!ABBREVIATIONS.test(current)) { parts.push(current); current = ""; }
  }
  if (current) parts.push(current);
  return parts.filter((part) => /[\p{L}\p{N}]/u.test(part));
}

// Um ponto final é acrescentado quando o texto termina sem pontuação (igual a tiny_voca.infer.finished).
function finished(text) {
  const body = text.replace(/\s+$/, "");
  if (!body) return text;
  const last = body.split(/\s+/).pop();
  const marked = /[\p{L}\p{N}]/u.test(last) ? /[.!?…,;:]["'”’)\]»]*$/.test(last) : /[.!?…]/.test(last) || /^[,;:]$/.test(last);
  return marked ? text : body + ".";
}

// Termos em inglês reescritos como se falam, antes do fonemizador (igual a pingo/pronunciation.py).
const RESPELLING = [
  [/\bHugging ?Face\b/g, "Ráguin Feice"], [/\bGitHub\b/g, "Guit rub"], [/\bstartups?\b/gi, "istártape"],
  [/\bdeploy\b/gi, "diplói"], [/\bMVP\b/g, "ême vê pê"], [/\bAPI\b/g, "a pê i"], [/\bGPU\b/g, "gê pê ú"],
  [/\bpitch\b/gi, "pítxi"], [/\bfeedback\b/gi, "fídbéque"], [/\bdatasets?\b/gi, "dêitasséti"],
  [/\bvocoder\b/gi, "vôcôder"], [/\bdecoder\b/gi, "decôder"], [/\bencoder\b/gi, "encôder"],
  [/\bONNX\b/g, "ôniks"], [/\bMLX\b/g, "ême éle xis"], [/\bWebAssembly\b/gi, "uébassémbli"],
  [/\bbrowser\b/gi, "bráuzer"], [/\bcloud\b/gi, "cláude"], [/\bsoftware\b/gi, "sófiuér"],
];
const spoken = (text) => RESPELLING.reduce((t, [pattern, said]) => t.replace(pattern, said), text);

// O fonemizador põe uma pausa entre as duas palavras de "Guit rub"; GitHub se fala numa palavra só e a vogal final é ɐ (igual a pronunciation.joined).
const JOIN = ["ɡ", "i", "t", "<sp>", "x", "u", "b"];
function joined(result) {
  const drop = new Set();
  for (let i = 0; i + JOIN.length <= result.symbols.length; i++) {
    if (JOIN.every((s, k) => result.symbols[i + k] === s)) { drop.add(i + 3); i += JOIN.length - 1; }
  }
  if (!drop.size) return result;
  const schwa = symbols_.SYMBOLS.indexOf("ɐ");
  const sym = result.symbols.map((s, k) => (drop.has(k - 2) ? "ɐ" : s)), id = result.ids.map((x, k) => (drop.has(k - 2) ? schwa : x));
  const keep = sym.map((_, k) => k).filter((k) => !drop.has(k));
  const symbols = keep.map((k) => sym[k]), stress = keep.map((k) => result.stress[k]);
  return { symbols, ids: keep.map((k) => id[k]), stress,
           text: symbols.map((s, i) => (stress[i] ? "ˈ" : "") + s).join(" ") };
}

class TooLong extends Error {}

// Uma fala tem no máximo max_tokens fonemas e 30 s; frases maiores são cortadas em vírgulas e depois em palavras.
async function pieces(sentence, voice, speed, emit) {
  const raw = tokenize(dizione.pieces(sentence));
  const result = raw && joined(raw);
  if (!result) return;
  if (result.ids.length <= config.max_tokens - 12) {
    try { emit(result, await synthesize(result, voice, speed)); return; }
    catch (error) { if (!(error instanceof TooLong)) throw error; }
  }
  const parts = sentence.split(/(?<=[,;:—])\s+/);
  if (parts.length > 1) { for (const part of parts) await pieces(part, voice, speed, emit); return; }
  const words = sentence.split(" ");
  if (words.length < 2) return;
  const half = Math.ceil(words.length / 2);
  await pieces(words.slice(0, half).join(" "), voice, speed, emit);
  await pieces(words.slice(half).join(" "), voice, speed, emit);
}

const i64 = (values, shape) => new ort.Tensor("int64", BigInt64Array.from(values, (v) => BigInt(v)), shape);
const rint = (x) => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; };   // como numpy.rint

async function synthesize(phones, voice, speed) {
  const n = phones.ids.length;
  const W = config.width, MAXT = config.max_token_frames;
  // 1. texto -> codificação por token + log(1 + duração)
  const enc = await sessions.encoder.run({
    tokens: i64(phones.ids, [1, n]), stress: i64(phones.stress, [1, n]), voice: i64([voice], [1]), lengths: i64([n], [1]) });
  const encoded = enc.encoded.data, logDur = enc.log_durations.data;
  // 2. durações em quadros de 10 ms: fonemas nunca têm menos de 1 quadro
  // Limites de duração (quadros de 10 ms), dos dados de treino: 20 por fonema (percentil 95 das vogais) e 17 no primeiro fonema da fala
  // (mediana). O modelo estreito alonga o começo de falas curtas ("Olá!" ganharia um "o" de 300 ms). Igual a pingo_mlx.acoustic_features.
  const dur = new Int32Array(n);
  let frames = 0, first = true;
  for (let i = 0; i < n; i++) {
    let d = rint(Math.expm1(Math.min(Math.max(logDur[i], 0), Math.log1p(MAXT))) / speed);
    if (phoneIds.has(phones.ids[i])) {
      d = Math.min(d, Math.max(1, rint((first ? 17 : 20) / speed)));
      d = Math.max(d, 1);
      first = false;
    }
    dur[i] = Math.min(d, MAXT);
    frames += dur[i];
  }
  if (frames > config.max_utterance_frames) throw new TooLong();
  // 3. repete cada token pela duração e junta 4 sinais de fase (progresso, sen, cos, log da duração)
  const D = W + 4;
  const expanded = new Float32Array(frames * D);
  let at = 0;
  for (let i = 0; i < n; i++) {
    const d = dur[i], size = Math.log1p(d) / Math.log1p(MAXT);
    for (let j = 0; j < d; j++, at++) {
      const f = (j + 0.5) / d, base = at * D;
      expanded.set(encoded.subarray(i * W, (i + 1) * W), base);
      expanded[base + W] = 2 * f - 1; expanded[base + W + 1] = Math.sin(Math.PI * f);
      expanded[base + W + 2] = Math.cos(Math.PI * f); expanded[base + W + 3] = size;
    }
  }
  // 4. decoder causal, em pedaços de 64 quadros, com cache de chaves/valores
  const hd = W / config.heads, names = ["key0", "value0", "key1", "value1"];
  let cache = Object.fromEntries(names.map((k) => [k, new ort.Tensor("float32", new Float32Array(0), [1, config.kv_heads, 0, hd])]));
  const features = new Float32Array(frames * 20);
  for (let p = 0; p < frames; p += 64) {
    const size = Math.min(64, frames - p);
    const out = await sessions.decoder.run({
      expanded: new ort.Tensor("float32", expanded.subarray(p * D, (p + size) * D), [1, size, D]),
      position: new ort.Tensor("int64", BigInt64Array.from([BigInt(p)]), []), ...cache });
    features.set(out.features.data, p * 20);
    cache = { key0: out.key0_out, value0: out.value0_out, key1: out.key1_out, value1: out.value1_out };
  }
  // 5. condicionamento do vocoder: quadro anterior, atual e seguinte (as pontas repetem)
  const padded = new Float32Array((frames + 2) * 20), periods = new Array(frames + 2);
  padded.set(features.subarray(0, 20), 0); padded.set(features, 20); padded.set(features.subarray((frames - 1) * 20), (frames + 1) * 20);
  for (let k = 0; k < frames + 2; k++) {
    const f18 = Math.min(Math.max(padded[k * 20 + 18], -10), 10);
    periods[k] = Math.min(Math.max(rint(256 / Math.pow(2, f18 + 1.5)), 32), 255);
  }
  const cond = (await sessions.conditioning.run({
    features: new ort.Tensor("float32", padded, [1, frames + 2, 20]), periods: i64(periods, [1, frames + 2]) })).conditioning.data;
  // 6. FARGAN: 4 passos de 40 amostras por quadro, com estado recorrente; de-ênfase 0,85 no final
  const widths = { memory: 256, gru1: 160, gru2: 128, gru3: 128, frame_state: 164 };
  let state = Object.fromEntries(Object.entries(widths).map(([k, w]) => [k, new ort.Tensor("float32", new Float32Array(w), [1, w])]));
  const audio = new Float32Array(frames * 160);
  let memory = 0;
  for (let k = 0; k < frames; k++) {
    const period = i64([periods[k + 1]], [1]);
    for (let s = 0; s < 4; s++) {
      const out = await sessions.vocoder_step.run({
        conditioning: new ort.Tensor("float32", cond.subarray(k * 320 + s * 80, k * 320 + (s + 1) * 80), [1, 80]),
        period, ...state });
      state = { memory: out.memory_out, gru1: out.gru1_out, gru2: out.gru2_out, gru3: out.gru3_out, frame_state: out.frame_state_out };
      const x = out.excitation.data;
      for (let i = 0; i < 40; i++) { memory = x[i] + 0.85 * memory; audio[k * 160 + s * 40 + i] = memory; }
    }
  }
  return audio;
}

// O vocoder às vezes passa de 1,0, o que cortaria no arquivo de 16 bits: reduz o clipe todo nesse caso.
const PEAK = 0.99;
function limitPeak(samples) {
  let loudest = 0;
  for (let i = 0; i < samples.length; i++) loudest = Math.max(loudest, Math.abs(samples[i]));
  if (loudest > PEAK) for (let i = 0; i < samples.length; i++) samples[i] *= PEAK / loudest;
}

const PORTUGUESE_ONLY = "O pingo-ptbr só lê português do Brasil (pt-BR) por enquanto.";

async function speak({ id, text, voice, speed }) {
  const started = performance.now();
  const list = sentences(finished(spoken(text)));
  const chunks = [];
  let modelTime = 0, phonemeTime = 0;
  for (let index = 0; index < list.length; index++) {
    let mark = performance.now();
    const emit = (phones, audio) => {
      modelTime += performance.now() - mark;
      chunks.push(audio);
      const heard = audio.slice();   // a página toca esta frase já, antes de saber o clipe todo
      limitPeak(heard);
      postMessage({ type: "sentence", id, index, total: list.length, phonemes: phones.text, audio: heard,
                    sampleRate: config.sample_rate }, [heard.buffer]);
      mark = performance.now();
    };
    await pieces(list[index], voice, speed, emit);
  }
  if (!chunks.length) {
    postMessage({ type: "error", id, message: PORTUGUESE_ONLY, plain: true });
    return;
  }
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const audio = new Float32Array(length);
  let offset = 0;
  for (const chunk of chunks) { audio.set(chunk, offset); offset += chunk.length; }
  limitPeak(audio);
  postMessage({ type: "done", id, audio, sampleRate: config.sample_rate, phonemeTime, modelTime, provider: "wasm",
                totalTime: performance.now() - started }, [audio.buffer]);
}

onmessage = async ({ data }) => {
  try {
    if (data.type === "load") {
      await loadPhonemizer();
      await loadModel();
      postMessage({ type: "ready", voices: config.voices, sampleRate: config.sample_rate, provider: "wasm" });
    } else if (data.type === "speak") {
      await speak(data);
    }
  } catch (error) {
    postMessage({ type: "error", id: data.id, message: String(error && error.message || error) });
  }
};
