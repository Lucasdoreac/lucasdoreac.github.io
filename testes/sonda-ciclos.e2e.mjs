// Ciclos de câmera, navegação e reabertura na MESMA sessão do navegador. Uso: [LARGURA=390] [CICLOS=2] node testes/sonda-ciclos.e2e.mjs <pasta>
// Neste Mac algo encerra Chrome headless com SIGTERM ~34 s após abrir (27/12/2026): cada rodada tem de ser curta.
// Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const PASTA = process.argv[2] ?? ".";
let base, servidor;
if (!base) {
  servidor = createServer((q, r) => {
    let c = join(process.cwd(), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
    catch { r.writeHead(404, { "content-type": "text/html" }).end("<p>404 nesta cópia</p>"); }
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${servidor.address().port}/`;
}

const perfil = mkdtempSync(join(tmpdir(), "webmcp-e2e-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--enable-logging=stderr", "--v=0"], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] });
p.stdio[3].on("error", () => {}); // Chrome encerrado por fora: a falha aparece no passo, sem EPIPE
let log = ""; p.stderr.on("data", (d) => (log += d));
p.on("exit", (codigo, sinal) => console.log("CHROME SAIU", JSON.stringify({ codigo, sinal, passo: typeof passo === "string" ? passo : "", hora: new Date().toTimeString().slice(0, 8) })));
const esperas = new Map(), eventos = []; let id = 0, resto = "";
p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); if (m.id) { esperas.get(m.id)?.(m); esperas.delete(m.id); } else eventos.push(m); } });
const cdp = (method, params = {}, sessionId, prazo = 8000) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), prazo); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
await cdp("Runtime.enable", {}, s); await cdp("Debugger.enable", {}, s);
const js = async (e) => { const r = await cdp("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const ate = async (e, seg = 30) => { const fim = Date.now() + seg * 1000; while (Date.now() < fim) { if (await js(e)) return; await espera(300); } throw new Error("tempo: " + e + " :: " + await js(`document.querySelector('.cao-fala')?.textContent`)); };
const botao = (t) => js(`setTimeout(() => [...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === ${JSON.stringify(t)}).click()); true`);
const pronto = () => ate(`document.getElementById('cao-rosto')?.dataset.pronto === '1'`);
const inicio = Date.now();
let passo = "início", ciclo = 0;
const LARGURA = Number(process.env.LARGURA ?? 1280), MOVEL = LARGURA < 900;
const marca = async (nome, fn) => { passo = `ciclo ${ciclo}: ${nome}`; const i = Date.now(); await fn(); console.log(`ok ${passo} (${Date.now() - i} ms)`); };
const ligada = () => ate(`/Câmera ligada|Não consegui/.test(document.querySelector('.cao-fala').textContent)`, 20);
const rotulo = (t) => js(`[...document.querySelectorAll('#cao-agente button')].some((b) => b.textContent === ${JSON.stringify(t)} && !b.disabled)`);
const abrir = async () => { await cdp("Page.navigate", { url: base + "?agente" }, s); await ate(`!!document.getElementById('cao-chamar')`); await js(`document.getElementById('cao-chamar').click()`); await pronto(); };
try {
  await cdp("Emulation.setDeviceMetricsOverride", { width: LARGURA, height: Number(process.env.ALTURA ?? (MOVEL ? 844 : 800)), deviceScaleFactor: 1, mobile: MOVEL }, s);
  // Conta as trilhas de vídeo ainda vivas em cada página carregada.
  await cdp("Page.enable", {}, s);
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { const o = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__trilhas = []; navigator.mediaDevices.getUserMedia = async (c) => { const f = await o(c); window.__trilhas.push(...f.getTracks()); return f; }; })()` }, s);
  const vivas = () => js(`window.__trilhas.filter((t) => t.readyState === 'live').length`);
  await abrir();
  for (ciclo = 1; ciclo <= Number(process.env.CICLOS ?? 2); ciclo++) {
    await marca("liga", async () => { await botao("Usar minha câmera"); await ligada(); assert.equal(await vivas(), 1); });
    await marca("desliga", async () => { await botao("Desligar câmera"); await espera(400); assert.equal(await vivas(), 0); assert.equal(await js(`window.__cao.aoVivo.ler()`), null); });
    await marca("para durante o carregamento", async () => { await js(`(() => { const b = [...document.querySelectorAll('#cao-agente button')]; b.find((x) => x.textContent === 'Usar minha câmera').click(); setTimeout(() => b.find((x) => x.textContent === 'Parar').click(), 0); })()`); await espera(1500); assert.equal(await vivas(), 0); assert.ok(await rotulo("Usar minha câmera")); });
    await marca("navega com a câmera ligada e volta", async () => {
      await botao("Usar minha câmera"); await ligada();
      await js(`setTimeout(() => location.assign('/cv/')); true`); await espera(800); await pronto();
      await js(`setTimeout(() => history.back()); true`); await espera(800); await pronto();
      assert.equal(await vivas(), 0); assert.ok(await rotulo("Usar minha câmera"), "botão incoerente depois de voltar");
    });
    await marca("fecha e reabre", async () => { await botao("Fechar"); await espera(1200); await abrir(); });
  }
  const m = await js(`(() => { const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }, p = document.getElementById('cao-agente'); return { painel: r(p), rosto: r(document.getElementById('cao-rosto')), cortado: p.scrollHeight - p.clientHeight, lateral: document.documentElement.scrollWidth }; })()`);
  console.log("medidas", LARGURA, JSON.stringify(m));
  const { data } = await cdp("Page.captureScreenshot", { format: "png" }, s); writeFileSync(join(PASTA, `painel-${LARGURA}x${process.env.ALTURA ?? "padrao"}.png`), Buffer.from(data, "base64"));
  console.log(`SEM TRAVAR em ${Math.round((Date.now() - inicio) / 1000)} s`);
} catch (e) {
  process.exitCode = 1; console.log("TRAVOU/FALHOU em " + passo + " :: " + e.message);
  try { await cdp("Debugger.pause", {}, s, 4000); await espera(2000); const ev = eventos.filter((m) => m.method === "Debugger.paused").at(-1); console.log("pilha JS:", ev ? ev.params.callFrames.slice(0, 8).map((f) => f.functionName + " " + f.url.split("/").pop() + ":" + f.location.lineNumber).join(" <- ") : "sem pausa (preso fora do JavaScript)"); } catch (x) { console.log("pausa: " + x.message); }
  console.log("eventos:", eventos.slice(-6).map((m) => m.method).join(" "));
  try { const { execSync } = await import("node:child_process"); const lista = execSync("ps -axo pid=,pcpu=,command=", { maxBuffer: 1 << 24 }).toString().split("\n").filter((l) => l.includes(perfil.split("/").pop())).map((l) => { const [pid, cpu] = l.trim().split(/\s+/); return { pid, cpu: +cpu, tipo: l.match(/--type=([\w-]+)/)?.[1] ?? "browser" }; }).sort((x, y) => y.cpu - x.cpu); console.log("processos:", lista.slice(0, 4).map((x) => x.tipo + ":" + x.cpu + "%").join(" "), "total", lista.length); for (const x of lista.filter((x) => x.tipo === "renderer" || x.tipo === "gpu-process").slice(0, 2)) execSync(`sample ${x.pid} 2 -f ${join(PASTA, "sample-" + x.tipo + "-" + x.pid + ".txt")} >/dev/null 2>&1 || true`); } catch (x) { console.log("sample: " + x.message.slice(0, 120)); }
} finally {
  writeFileSync(join(PASTA, "chrome.log"), log);
  p.kill("SIGKILL"); await espera(500); rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); servidor?.close();
}
process.exit(); // sem isto o processo ficou minutos vivo depois da prova (conexões abertas)
