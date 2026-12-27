// Adaptador de voz num Chrome real (WebAudio de verdade, áudio de teste: um tom, sem motor de voz).
// Uso: node testes/voz.e2e.mjs — curto de propósito (ver sonda-ciclos.e2e.mjs).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const servidor = createServer((q, r) => q.url === "/voz.js"
  ? r.writeHead(200, { "content-type": "text/javascript" }).end(readFileSync("components/voz/voz.js"))
  : r.writeHead(200, { "content-type": "text/html" }).end(`<button style="position:fixed;inset:0">falar</button><script type="module">
import { criarVoz } from "./voz.js";
window.log = []; window.pico = 0;
const tom = () => ({ sampling_rate: 24000, audio: Float32Array.from({ length: 12000 }, (_, i) => 0.3 * Math.sin(i / 9)) });
const voz = criarVoz({ aoAmplitude: (a) => (window.pico = Math.max(window.pico, a)), aoEstado: (e) => window.log.push(e), carregarModelo: async () => ({ generate: async (t) => t === "trava" ? new Promise(() => {}) : tom() }) });
document.querySelector("button").onclick = async () => {
  await voz.autorizar(true);
  const r1 = await voz.sintetizar("um");
  await new Promise((ok) => setTimeout(ok, 900));
  const fim = window.log.at(-1);
  const t = performance.now(), p = voz.sintetizar("trava"); voz.cancelar(); const r2 = await p;
  const r3 = await voz.sintetizar("dois"); voz.cancelar(); voz.liberar();
  window.saida = { r1, fim, r2, ms: performance.now() - t, r3, pico: window.pico, estados: window.log };
};
</script>`));
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const perfil = mkdtempSync(join(tmpdir(), "voz-e2e-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--mute-audio"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
p.stdio[3].on("error", () => {});
const esperas = new Map(); let id = 0, resto = "";
p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); esperas.get(m.id)?.(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), 15000); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
try {
  const { targetId } = await cdp("Target.createTarget", { url: `http://127.0.0.1:${servidor.address().port}/` });
  const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  await espera(1500);
  for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: 50, y: 50, button: "left", clickCount: 1 }, s); // gesto real
  let r;
  for (let i = 0; i < 20 && !r; i++) { await espera(500); r = (await cdp("Runtime.evaluate", { expression: "window.saida", returnByValue: true }, s)).result.value; }
  console.log(JSON.stringify(r));
  assert.equal(r.r1.ok, true);
  assert.equal(r.fim, "repouso");
  assert.equal(r.r2.cancelado, true);
  assert.equal(r.r3.ok, true);
  assert.ok(r.pico > 0.3);
  console.log("ok voz no navegador");
} finally {
  p.kill("SIGKILL"); await espera(300); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); servidor.close();
}
process.exit();
