// Inferência PT-BR de verdade num Chrome: duas vozes, duas frases, barge-in e boca pelo relógio do áudio.
// Baixa ~63 MB por voz; roda na CI (.github/workflows/voz-prova.yml). Uso: CHROME=google-chrome node testes/voz-piper.e2e.mjs <pasta>
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, normalize, extname } from "node:path";
import assert from "node:assert/strict";

const PASTA = process.argv[2] ?? "prova-voz";
mkdirSync(PASTA, { recursive: true });
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PAGINA = `<button style="position:fixed;inset:0">falar</button><script type="module">
import { criarVoz } from "./components/voz/voz.js";
import { carregarPiper } from "./components/voz/piper.js";
const wav = (a, sr) => { const d = new DataView(new ArrayBuffer(44 + a.length * 2)); const t = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); t(0, "RIFF"); d.setUint32(4, 36 + a.length * 2, true); t(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); t(36, "data"); d.setUint32(40, a.length * 2, true); a.forEach((x, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true)); let s = ""; new Uint8Array(d.buffer).forEach((b) => (s += String.fromCharCode(b))); return btoa(s); };
const medir = async (nome) => {
  let ultimo, boca = [], buraco = 0, antes = performance.now();
  const relogio = setInterval(() => { const agora = performance.now(); buraco = Math.max(buraco, agora - antes); antes = agora; }, 20);
  const carregar = carregarPiper({ voz: nome });
  const voz = criarVoz({ aoAmplitude: (a) => boca.push(a), carregarModelo: async () => { const m = await carregar(); return { ...m, generate: async (t, o) => (ultimo = await m.generate(t, o)) }; } });
  let t = performance.now(); await voz.autorizar(true); const carga = performance.now() - t;
  const falas = [];
  for (const texto of ["Olá, eu sou o CAO. O que você procura neste site?", "Abri a página do currículo, com formação e experiência."]) {
    boca = []; t = performance.now();
    const r = await voz.sintetizar(texto, { voz: nome, timeoutMs: 120000 });
    const geracao = performance.now() - t, segundos = ultimo.audio.length / ultimo.sampling_rate;
    const rms = Math.sqrt(ultimo.audio.reduce((s, x) => s + x * x, 0) / ultimo.audio.length);
    await new Promise((ok) => setTimeout(ok, segundos * 1000 + 600));
    falas.push({ texto, r, geracao, segundos, rms, taxa: ultimo.sampling_rate, bocaPico: Math.max(...boca), bocaFinal: boca.at(-1), quadros: boca.length, wav: wav(ultimo.audio, ultimo.sampling_rate) });
  }
  const longa = voz.sintetizar("Esta frase longa vai ser interrompida antes de terminar, porque você começou a falar por cima de mim.", { voz: nome, timeoutMs: 120000 });
  await new Promise((ok) => setTimeout(ok, 100));
  t = performance.now(); const depois = voz.sintetizar("Certo, parei.", { voz: nome, timeoutMs: 120000 });
  const cancelada = await longa, volta = performance.now() - t;
  const seguinte = await depois; const atraso = performance.now() - t;
  voz.liberar(); clearInterval(relogio);
  return { carga, falas, barge: { cancelada, volta, seguinte, atraso }, maiorBuraco: buraco };
};
document.querySelector("button").onclick = async () => {
  try { window.saida = { "pt_BR-faber-medium": await medir("pt_BR-faber-medium") }; }
  catch (e) { window.saida = { erro: String(e?.stack ?? e) }; }
};
</script>`;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp" };
const servidor = createServer((q, r) => {
  const rota = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (rota === "/prova-voz.html") return r.writeHead(200, { "content-type": TIPOS[".html"] }).end(PAGINA);
  let c = join(process.cwd(), rota);
  try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
  catch { r.writeHead(404).end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const perfil = mkdtempSync(join(tmpdir(), "voz-piper-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--mute-audio"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
p.stdio[3].on("error", () => {});
const esperas = new Map(); let id = 0, resto = "";
p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); esperas.get(m.id)?.(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), 60000); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
try {
  const { targetId } = await cdp("Target.createTarget", { url: `http://127.0.0.1:${servidor.address().port}/prova-voz.html` });
  const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  await espera(1500);
  for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: 50, y: 50, button: "left", clickCount: 1 }, s);
  let r;
  for (let i = 0; i < 480 && !r; i++) { await espera(1000); r = (await cdp("Runtime.evaluate", { expression: "window.saida", returnByValue: true }, s)).result.value; }
  assert.ok(r && !r.erro, r?.erro ?? "sem resultado em 8 min");
  for (const [voz, v] of Object.entries(r)) v.falas.forEach((f, i) => { writeFileSync(join(PASTA, `${voz}-${i + 1}.wav`), Buffer.from(f.wav, "base64")); delete f.wav; });
  writeFileSync(join(PASTA, "medidas.json"), JSON.stringify(r, null, 1));
  console.log(JSON.stringify(r));
  for (const v of Object.values(r)) {
    for (const f of v.falas) { assert.equal(f.r.ok, true, f.r.erro); assert.ok(f.segundos > 1 && f.rms > 0.01 && f.bocaPico > 0.1 && f.bocaFinal === 0, JSON.stringify(f)); }
    assert.notEqual(v.falas[0].segundos, v.falas[1].segundos);
    assert.equal(v.barge.cancelada.cancelado, true);
    assert.ok(v.barge.volta < 200, "cancelar demorou " + v.barge.volta);
    assert.equal(v.barge.seguinte.ok, true, v.barge.seguinte.erro);
  }
  console.log("ok PT-BR no navegador");
  // O painel do próprio site: liga a voz por escolha, fala, é interrompido e fala de novo.
  const js = async (e) => (await cdp("Runtime.evaluate", { expression: e, returnByValue: true }, s)).result.value;
  const ate = async (e, seg = 90) => { for (let i = 0; i < seg * 10; i++) { if (await js(e)) return; await espera(100); } throw new Error("tempo: " + e + " :: " + await js(`JSON.stringify([document.querySelector('#cao-agente')?.dataset.voz, document.querySelector('.cao-fala')?.textContent])`)); };
  const clicar = async (seletor) => { const { x, y } = await js(`(() => { const e = ${seletor}; e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`); for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }, s); };
  const botao = (t) => `[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === ${JSON.stringify(t)})`;
  const estado = `document.querySelector('#cao-agente').dataset.voz`;
  const pedir = async (t) => { await js(`document.querySelector('#cao-agente input[type=text]').value = ${JSON.stringify(t)}`); await clicar(botao("Pedir")); };
  await cdp("Page.navigate", { url: `http://127.0.0.1:${servidor.address().port}/?agente` }, s);
  await ate(`!!document.getElementById('cao-chamar')`);
  await clicar(`document.getElementById('cao-chamar')`);
  await ate(`/^Oi/.test(document.querySelector('.cao-fala')?.textContent)`);
  assert.equal(await js(estado) ?? null, null, "nada é baixado antes da escolha");
  await clicar(`document.querySelector('#cao-agente summary')`);
  await clicar(`document.querySelector('#cao-agente details input')`);
  await ate(`${estado} === 'pronto'`);
  await pedir("destaque a seção inexistente"); await ate(`${estado} === 'falando'`);
  await clicar(botao("Parar")); await ate(`${estado} === 'repouso'`, 2);
  await pedir("qualquer coisa estranha"); await ate(`${estado} === 'falando'`);
  await ate(`${estado} === 'repouso'`);
  console.log("ok painel com voz; rosto 3D:", await js(`document.getElementById('cao-rosto')?.dataset.pronto === '1'`));
} finally {
  p.kill("SIGKILL"); await espera(300); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); servidor.close();
}
process.exit();
