// E2E no Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
// Uso: node testes/academy-webmcp.e2e.mjs [URL_BASE_DO_SITE]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
let base = process.argv[2], servidor;
if (!base) {
  servidor = createServer((q, r) => {
    let c = join(process.cwd(), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
    catch { r.writeHead(404).end(); }
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${servidor.address().port}/`;
}

async function navegador(flags, usar) {
  const perfil = mkdtempSync(join(tmpdir(), "webmcp-e2e-"));
  const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", ...flags], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const espera = new Map(); let id = 0, resto = "";
  p.stdio[4].on("data", (d) => {
    const partes = (resto + d).split("\0"); resto = partes.pop();
    for (const t of partes) { const m = JSON.parse(t); espera.get(m.id)?.(m); espera.delete(m.id); }
  });
  const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => {
    const n = ++id, prazo = setTimeout(() => erro(new Error(`sem resposta: ${method}`)), 20000);
    espera.set(n, (m) => { clearTimeout(prazo); m.error ? erro(new Error(m.error.message)) : ok(m.result); });
    p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0");
  });
  try {
    const abrir = async (url) => {
      const { targetId } = await cdp("Target.createTarget", { url });
      const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
      await new Promise((ok) => setTimeout(ok, 2500));
      return async (expression) => {
        const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
        return r.result.value;
      };
    };
    await usar(abrir);
  } finally {
    p.kill();
    await new Promise((ok) => (p.exitCode === null ? p.once("exit", ok) : ok()));
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
  }
}

const usar = `(async () => {
  const c = document.modelContext, t = await c.getTools();
  const chamar = async (nome, entrada) => {
    const f = t.find((x) => x.name === nome);
    return JSON.parse(await c.executeTool(f, entrada).catch(() => c.executeTool(f, JSON.stringify(entrada))));
  };
  const busca = async (query) => (await chamar("search_lessons", { query })).results[0];
  const estatica = await chamar("read_lesson", { url: (await busca("um acordo")).url });
  const interna = await chamar("read_lesson", { url: (await busca("worktree")).url });
  return { nomes: t.map((x) => x.name).sort(), estatica: estatica.text?.slice(0, 40), interna: interna.text?.slice(0, 40), erro: estatica.error ?? interna.error };
})()`;

try {
  await navegador(["--enable-features=WebMCPTesting,WebMCP", "--enable-blink-features=WebMCP,WebMCPTesting"], async (abrir) => {
    const r = await (await abrir(base + "academy/"))(usar);
    assert.deepEqual(r.nomes, ["read_lesson", "search_lessons"]);
    assert.ok(!r.erro && r.estatica && r.interna, JSON.stringify(r));
    console.log("ok com WebMCP: /academy/", JSON.stringify(r));
  });
  await navegador([], async (abrir) => {
    const r = await (await abrir(base + "academy/"))(`({ suporte: 'modelContext' in document, h1: !!document.querySelector('#conteudo h1'), indice: performance.getEntriesByType('resource').filter((x) => x.name.includes('mapa-paginas')).length })`);
    assert.deepEqual(r, { suporte: false, h1: true, indice: 0 });
    console.log("ok sem WebMCP:", JSON.stringify(r));
  });
} finally {
  servidor?.close();
}
