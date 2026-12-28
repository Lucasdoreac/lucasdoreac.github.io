// Custo do guia numa árvore do site: bytes antes e depois do clique, tempo de CPU e quadros em repouso.
// Uso: CHROME=google-chrome node testes/medir-guia.mjs <pasta do site> <rótulo>. Só mede; não aprova nada.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize, resolve } from "node:path";

const [pasta = ".", rotulo = "candidato"] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const servidor = createServer((q, r) => {
  let c = join(resolve(pasta), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
  try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
  catch { r.writeHead(404).end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const perfil = mkdtempSync(join(tmpdir(), "medir-guia-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--enable-unsafe-swiftshader"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
const saiu = new Promise((ok) => p.once("exit", ok));
const esperas = new Map(); let id = 0, resto = "";
p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); if (m.id) esperas.get(m.id)?.(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), 60000); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
try {
  for (const [largura, altura, mobile] of [[1280, 800, false], [390, 844, true]]) {
    const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
    const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
    const js = async (e) => (await cdp("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }, s)).result.value;
    await cdp("Performance.enable", {}, s);
    await cdp("Network.enable", {}, s); await cdp("Network.setCacheDisabled", { cacheDisabled: true }, s);
    await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile }, s);
    await cdp("Page.navigate", { url: `http://127.0.0.1:${servidor.address().port}/` }, s);
    for (let i = 0; i < 200 && !(await js(`!!document.getElementById('cao-chamar')`)); i++) await espera(100);
    await espera(4000);
    const bytes = () => js(`performance.getEntriesByType('resource').filter((e) => e.name.includes('/agente/')).reduce((t, e) => t + e.decodedBodySize, 0)`);
    const metrica = async () => Object.fromEntries((await cdp("Performance.getMetrics", {}, s)).metrics.map((m) => [m.name, m.value]));
    const antes = await bytes();
    await js(`document.getElementById('cao-chamar').click()`);
    for (let i = 0; i < 600 && !(await js(`document.getElementById('cao-rosto')?.dataset.pronto === '1'`)); i++) await espera(100);
    await espera(5000);
    const depois = await bytes(), a = await metrica(); await espera(5000); const b = await metrica();
    console.log(`medida ${rotulo} ${largura}: ${JSON.stringify({ bytesAntesDoClique: antes, bytesDepois: depois, cpuEmRepousoPorCento: +(((b.TaskDuration - a.TaskDuration) / (b.Timestamp - a.Timestamp)) * 100).toFixed(1), memoriaJsMB: +(b.JSHeapUsedSize / 1e6).toFixed(1) })}`);
    await cdp("Target.closeTarget", { targetId });
  }
} finally {
  await cdp("Browser.close").catch(() => {});
  await Promise.race([saiu, espera(8000)]);
  p.kill("SIGKILL"); await saiu;
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
  servidor.close();
}
