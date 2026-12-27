// E2E no Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
// Uso: node testes/webmcp.e2e.mjs [URL_BASE]   (sem URL, serve esta pasta em 127.0.0.1)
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

const usarFerramentas = `(async () => {
  const c = document.modelContext, t = await c.getTools();
  const chamar = async (nome, entrada) => {
    const f = t.find((x) => x.name === nome);
    return JSON.parse(await c.executeTool(f, entrada).catch(() => c.executeTool(f, JSON.stringify(entrada))));
  };
  const busca = await chamar("search_site", { query: "hako team" });
  const detalhe = await chamar("get_project_details", { url: busca.results[0].url });
  const parte = (await chamar("search_site", { query: "Estudo e simulação" })).results[0];
  const volta = await chamar("get_project_details", { url: parte.url });
  const api = { chrome: navigator.userAgent.match(/Chrome\\/([\\d.]+)/)?.[1], metodos: ["registerTool", "getTools", "executeTool", "waitForToolsUntil"].filter((m) => typeof c[m] === "function") };
  return { api, parteOk: volta.pageUrl === parte.pageUrl && parte.url !== parte.pageUrl, nomes: t.map((x) => x.name).sort(), primeiro: busca.results[0].titulo, provas: detalhe.provas.length };
})()`;

try {
  await navegador(["--enable-features=WebMCPTesting,WebMCP", "--enable-blink-features=WebMCP,WebMCPTesting"], async (abrir) => {
    for (const pagina of ["", "mapa/"]) {
      const js = await abrir(base + pagina);
      assert.equal(await js("'modelContext' in document"), true, "este Chrome não expõe document.modelContext");
      const r = await js(usarFerramentas);
      assert.deepEqual(r.nomes, ["get_project_details", "search_site"]);
      assert.equal(r.primeiro, "HAKO Team");
      assert.ok(r.provas > 0);
      assert.ok(r.parteOk, "URL de parte não volta à página");
      console.log(`ok com WebMCP: /${pagina}`, JSON.stringify(r));
    }
  });
  await navegador([], async (abrir) => {
    const js = await abrir(base);
    const r = await js(`({ suporte: 'modelContext' in document, indice: performance.getEntriesByName(new URL('dados/mapa-paginas.json', location).href).length, titulo: document.title, h1: !!document.querySelector('h1') })`);
    assert.equal(r.suporte, false);
    assert.ok(r.h1);
    console.log("ok sem WebMCP:", JSON.stringify(r));
  });
} finally {
  servidor?.close();
}
