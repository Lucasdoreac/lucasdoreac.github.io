// E2E no Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
// Visita guiada do agente (candidato, não publicado) em páginas reais deste repositório. Uso: node testes/agente.e2e.mjs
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

// O candidato não está no ar: os módulos são injetados pela prova e os endereços públicos apontam para esta cópia.
const montar = `(async () => {
  const [{ criarAgente, ORIGEM }, { criarGuia }] = await Promise.all([import('/agente/ferramentas.js'), import('/agente/guia.js')]);
  const dados = await (await fetch('/dados/mapa-paginas.json')).json();
  window.__ORIGEM = ORIGEM;
  const agente = criarAgente({ dados, documento: document, sessao: sessionStorage, navegar: (u) => setTimeout(() => location.assign(u.replace(ORIGEM, location.origin))) });
  window.__guia = criarGuia({ agente, sessao: sessionStorage });
  window.__agente = agente;
  return true;
})()`;
const aqui = `location.href.replace(location.origin, window.__ORIGEM)`;

try {
  await navegador([], async (abrir) => {
    const js = await abrir(base);
    const dormir = () => new Promise((ok) => setTimeout(ok, 2000));
    await js(montar);
    const tarefas = [["escudo-mcp estudo", "/trabalho/escudo-mcp/"], ["curriculo", "/cv/"], ["mapa", "/mapa/"]];
    for (const [nome, caminho] of tarefas) {
      const ida = await js(`window.__guia.iniciar([{ nome: 'open_page', args: { url: window.__ORIGEM + '${caminho}' } }, { nome: 'list_sections', args: {} }])`);
      assert.equal(ida.parou, "navegando", JSON.stringify(ida));
      await dormir();
      await js(montar);
      const volta = await js(`window.__guia.retomar(${aqui})`);
      assert.equal(volta.parou, "fim", JSON.stringify(volta));
      const secoes = volta.feitos[0].resultado.sections;
      assert.ok(secoes.length, nome + ": página sem seções");
      const destaque = await js(`window.__agente.chamar('highlight_section', { section: "secao que nao existe" })`);
      assert.ok(destaque.error);
      const marcado = await js(`window.__agente.chamar('highlight_section', { section: window.__agente.chamar('list_sections').sections[0] })`);
      assert.ok(marcado.highlighted, JSON.stringify({ marcado, secoes: secoes.slice(0, 3) }));
      assert.ok(await js(`!!document.querySelector('[data-cao-destaque]')`));
      console.log(`ok tarefa ${nome}: ${caminho} -> ${marcado.highlighted}`);
    }
    await js(`window.__guia.parar()`);
    assert.equal(await js(`sessionStorage.length`), 0);
    console.log("ok parar: nada guardado");
  });
} finally {
  servidor?.close();
}
