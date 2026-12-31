// E2E no Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
// Uso: node testes/webmcp.e2e.mjs [URL_BASE]   (sem URL, serve esta pasta em 127.0.0.1)
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CDP_TIMEOUT_MS = 12_000;
const PAGE_TIMEOUT_MS = 15_000;
const REGISTRATION_TIMEOUT_MS = 12_000;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".xml": "application/xml" };
let base = process.argv[2], servidor;
if (!base) {
  servidor = createServer((q, r) => {
    let c = join(process.cwd(), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
    try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
    catch { r.writeHead(404).end(); }
  });
  await new Promise((ok, erro) => {
    servidor.once("error", erro);
    servidor.listen(0, "127.0.0.1", () => { servidor.removeListener("error", erro); ok(); });
  });
  base = `http://127.0.0.1:${servidor.address().port}/`;
}

async function comPrazo(promessa, ms) {
  let timer;
  try { return await Promise.race([promessa, new Promise((ok) => { timer = setTimeout(() => ok(null), ms); })]); }
  finally { clearTimeout(timer); }
}

async function navegador(flags, usar) {
  const perfil = mkdtempSync(join(tmpdir(), "webmcp-e2e-"));
  let p;
  try {
    p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", ...flags], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  } catch (e) {
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5 });
    throw new Error(`não iniciou Chrome (${CHROME}): ${e.message}`);
  }

  const espera = new Map(), eventos = new Map();
  let id = 0, resto = "", falha = null, estadoExit = null, fechouResolve;
  const fechou = new Promise((ok) => { fechouResolve = ok; });
  const rejeitarPendentes = (e) => {
    falha ??= e;
    for (const item of espera.values()) { clearTimeout(item.timer); item.reject(falha); }
    espera.clear();
    for (const listas of eventos.values()) for (const item of listas) { clearTimeout(item.timer); item.reject(falha); }
    eventos.clear();
  };
  const receber = (d) => {
    try {
      const partes = (resto + d).split("\0"); resto = partes.pop();
      for (const t of partes) {
        if (!t) continue;
        const m = JSON.parse(t);
        if (m.id !== undefined) {
          const item = espera.get(m.id);
          if (!item) continue;
          espera.delete(m.id); clearTimeout(item.timer);
          m.error ? item.reject(new Error(m.error.message)) : item.resolve(m.result);
        } else if (m.method) {
          const chave = `${m.sessionId ?? ""}:${m.method}`;
          const listas = eventos.get(chave);
          if (listas?.length) {
            const restantes = [];
            for (const item of listas) {
              if (item.aceita(m.params)) { clearTimeout(item.timer); item.resolve(m.params); }
              else restantes.push(item);
            }
            restantes.length ? eventos.set(chave, restantes) : eventos.delete(chave);
          }
        }
      }
    } catch (e) { rejeitarPendentes(new Error(`CDP retornou frame inválido: ${e.message}`)); }
  };
  p.once("error", (e) => rejeitarPendentes(new Error(`falha ao iniciar/controlar Chrome (${CHROME}): ${e.message}`)));
  p.once("exit", (code, signal) => {
    estadoExit = { code, signal };
    if (!falha) rejeitarPendentes(new Error(`Chrome saiu antes do fechamento do CDP (code=${code}, signal=${signal})`));
  });
  p.once("close", (code, signal) => {
    fechouResolve({ code, signal });
    if (!falha) rejeitarPendentes(new Error(`Chrome encerrou antes da resposta (code=${code}, signal=${signal})`));
  });
  for (const canal of [p.stdio[3], p.stdio[4]]) {
    canal?.on("error", (e) => rejeitarPendentes(new Error(`pipe CDP falhou: ${e.message}`)));
  }
  p.stdio[4]?.on("data", receber);

  const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (falha) { reject(falha); return; }
    const n = ++id;
    const timer = setTimeout(() => {
      espera.delete(n);
      reject(new Error(`CDP sem resposta em ${CDP_TIMEOUT_MS} ms: ${method}`));
    }, CDP_TIMEOUT_MS);
    espera.set(n, { resolve, reject, timer });
    const payload = JSON.stringify({ id: n, method, params, sessionId }) + "\0";
    try {
      p.stdio[3].write(payload, (e) => {
        if (e) {
          const item = espera.get(n);
          if (item) { espera.delete(n); clearTimeout(item.timer); item.reject(new Error(`CDP write falhou (${method}): ${e.message}`)); }
        }
      });
    } catch (e) {
      const item = espera.get(n);
      if (item) { espera.delete(n); clearTimeout(item.timer); item.reject(new Error(`CDP write falhou (${method}): ${e.message}`)); }
    }
  });
  const esperarEvento = (method, sessionId, prazo = PAGE_TIMEOUT_MS, aceita = () => true) => new Promise((resolve, reject) => {
    const chave = `${sessionId ?? ""}:${method}`;
    const timer = setTimeout(() => {
      const listas = eventos.get(chave) ?? [];
      const nova = listas.filter((x) => x.timer !== timer);
      nova.length ? eventos.set(chave, nova) : eventos.delete(chave);
      reject(new Error(`CDP sem evento ${method} em ${prazo} ms`));
    }, prazo);
    const listas = eventos.get(chave) ?? [];
    listas.push({ resolve, reject, timer, aceita });
    eventos.set(chave, listas);
  });
  const avaliar = async (sessionId, expression) => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "Runtime.evaluate falhou");
    return r.result.value;
  };

  let erroTrabalho;
  try {
    await new Promise((resolve, reject) => {
      const onSpawn = () => { p.removeListener("error", onErrorStart); resolve(); };
      const onErrorStart = (e) => { p.removeListener("spawn", onSpawn); reject(new Error(`não iniciou Chrome (${CHROME}): ${e.message}`)); };
      p.once("spawn", onSpawn); p.once("error", onErrorStart);
    });
    const version = await cdp("Browser.getVersion");
    const abrir = async (url, { webmcp = false, semJavaScript = false } = {}) => {
      const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
      await cdp("Page.enable", {}, sessionId);
      await cdp("Runtime.enable", {}, sessionId);
      await cdp("Network.enable", {}, sessionId);
      if (semJavaScript) {
        await cdp("Emulation.setScriptExecutionDisabled", { value: true }, sessionId);
        await cdp("Page.addScriptToEvaluateOnNewDocument", { source: "document.addEventListener('DOMContentLoaded', () => document.documentElement?.setAttribute('data-r09-js-probe', 'ran'))" }, sessionId);
      }
      const carregou = esperarEvento("Page.loadEventFired", sessionId);
      const respondeu = esperarEvento("Network.responseReceived", sessionId, PAGE_TIMEOUT_MS, (r) => r.type === "Document");
      const [navegacao, resposta] = await Promise.all([cdp("Page.navigate", { url }, sessionId), carregou, respondeu]).then(([nav, , resp]) => [nav, resp]);
      if (navegacao.errorText) throw new Error(`Page.navigate falhou para ${url}: ${navegacao.errorText}`);
      const frame = await cdp("Page.getFrameTree", {}, sessionId);
      const status = resposta.response.status;
      if (webmcp) {
        await avaliar(sessionId, `(async () => {
          const fim = Date.now() + ${REGISTRATION_TIMEOUT_MS};
          if (!document.modelContext || typeof document.modelContext.getTools !== "function")
            throw new Error("Chrome não expôs document.modelContext.getTools; WebMCP real ausente");
          while (Date.now() < fim) {
            const nomes = (await document.modelContext.getTools()).map((x) => x.name);
            if (nomes.includes("search_site") && nomes.includes("get_project_details")) return nomes;
            await new Promise((r) => setTimeout(r, 100));
          }
          throw new Error("WebMCP real não registrou search_site e get_project_details no prazo");
        })()`);
      }
      const pagina = (expression) => avaliar(sessionId, expression);
      pagina.status = status;
      pagina.url = frame.frameTree.frame.url;
      pagina.dom = async () => {
        const { root } = await cdp("DOM.getDocument", { depth: -1 }, sessionId);
        const outer = async (selector) => {
          const { nodeId } = await cdp("DOM.querySelector", { nodeId: root.nodeId, selector }, sessionId);
          if (!nodeId) return "";
          return (await cdp("DOM.getOuterHTML", { nodeId }, sessionId)).outerHTML;
        };
        const { nodeIds } = await cdp("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "a[href]" }, sessionId);
        return { html: await outer("html"), title: await outer("title"), h1: await outer("h1"), links: nodeIds.length };
      };
      return pagina;
    };
    await usar(abrir, version);
  } catch (e) { erroTrabalho = e; }
  finally {
    if (p.exitCode === null && p.signalCode === null && !estadoExit && !falha) {
      try { await cdp("Browser.close"); } catch {}
    }
    if (p.exitCode === null && p.signalCode === null && !estadoExit) {
      if (p.pid) p.kill("SIGTERM");
      if (!(await comPrazo(fechou, 1200))) {
        if (p.pid) p.kill("SIGKILL");
        if (!(await comPrazo(fechou, 1800))) erroTrabalho ??= new Error("Chrome não encerrou após SIGTERM/SIGKILL dentro do prazo");
      }
    } else {
      if (!(await comPrazo(fechou, 1500))) erroTrabalho ??= new Error("Chrome sinalizou exit, mas os pipes não fecharam no prazo");
    }
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); }
    catch (e) { erroTrabalho ??= new Error(`não limpou o perfil temporário próprio: ${e.message}`); }
  }
  if (erroTrabalho) throw erroTrabalho;
}

const usarFerramentas = `(async () => {
  const c = document.modelContext, t = await c.getTools();
  const chamar = async (nome, entrada) => {
    const f = t.find((x) => x.name === nome);
    if (!f) throw new Error("ferramenta ausente: " + nome);
    return JSON.parse(await c.executeTool(f, entrada).catch(() => c.executeTool(f, JSON.stringify(entrada))));
  };
  const casos = [
    { categoria: "cao", query: "CAO", titulo: "CAO", url: "https://lucasdoreac.github.io/cao/" },
    { categoria: "portao", query: "escudo-mcp", titulo: "escudo-mcp", url: "https://lucasdoreac.github.io/escudo-mcp/" },
    { categoria: "jogos", query: "hako team", titulo: "HAKO Team", url: "https://lucasdoreac.github.io/hako-team/" },
    { categoria: "estudos", query: "LUDOC Academy", titulo: "LUDOC Academy", url: "https://lucasdoreac.github.io/academy/" },
    { categoria: "sociedade", query: "Racismo religioso", titulo: "Racismo religioso e pânico satânico", url: "https://lucasdoreac.github.io/magia-negra-analysis/" },
    { categoria: "ferramentas", query: "Troca Justa", titulo: "Troca Justa", url: "https://lucasdoreac.github.io/alternativas-software-ptbr/" },
    { categoria: "portfolio", query: "Início", titulo: "Início", url: "https://lucasdoreac.github.io/" },
  ];
  const encontrados = [];
  for (const caso of casos) {
    const busca = await chamar("search_site", { query: caso.query });
    const item = busca.results.find((x) => x.pageUrl === caso.url || x.url === caso.url);
    if (!item) throw new Error("busca não encontrou " + caso.categoria + ": " + caso.query);
    if (item.titulo !== caso.titulo) throw new Error("título inesperado para " + caso.categoria + ": " + item.titulo);
    const detalhe = await chamar("get_project_details", { url: item.url });
    if (detalhe.pageUrl !== caso.url) throw new Error("detalhe não voltou à página canônica de " + caso.categoria);
    encontrados.push({ categoria: caso.categoria, provas: detalhe.provas?.length ?? 0 });
  }

  const buscaParte = await chamar("search_site", { query: "Estudo e simulação" });
  const parte = buscaParte.results.find((x) => x.url !== x.pageUrl);
  if (!parte) throw new Error("busca não retornou URL de parte");
  const detalheParte = await chamar("get_project_details", { url: parte.url });
  const volta = await chamar("get_project_details", { url: detalheParte.pageUrl });
  const roundtrip = detalheParte.pageUrl === parte.pageUrl && detalheParte.parte?.url === parte.url && volta.pageUrl === parte.pageUrl;

  const vazia = await chamar("search_site", { query: "" });
  const detalheVazio = await chamar("get_project_details", { url: "" });
  const semResultado = await chamar("search_site", { query: "zzqv-r09-sem-resultado-731" });
  const api = { chrome: navigator.userAgent.match(/Chrome\\/([\\d.]+)/)?.[1], metodos: ["registerTool", "getTools", "executeTool", "waitForToolsUntil"].filter((m) => typeof c[m] === "function") };
  return {
    api, nomes: t.map((x) => x.name).sort(), categorias: encontrados.map((x) => x.categoria),
    academy: encontrados.some((x) => x.categoria === "estudos"), provasHakoTeam: encontrados.find((x) => x.categoria === "jogos")?.provas ?? 0,
    roundtrip, invalidos: !!vazia.error && !!detalheVazio.error,
    semResultado: semResultado.total === 0 && semResultado.results.length === 0,
  };
})()`;

try {
  await navegador(["--enable-features=WebMCPTesting,WebMCP", "--enable-blink-features=WebMCP,WebMCPTesting"], async (abrir, version) => {
    console.log("Chrome nativo WebMCP habilitado:", JSON.stringify(version));
    for (const pagina of ["", "mapa/", "cv/", "agora/", "catalogo/"]) {
      const js = await abrir(new URL(pagina, base).href, { webmcp: true });
      assert.equal(await js("'modelContext' in document"), true, "este Chrome não expõe document.modelContext");
      const r = await js(usarFerramentas);
      assert.deepEqual(r.nomes, ["get_project_details", "search_site"]);
      assert.deepEqual(r.categorias, ["cao", "portao", "jogos", "estudos", "sociedade", "ferramentas", "portfolio"]);
      assert.equal(r.academy, true, "caso da Academy ausente");
      assert.ok(r.provasHakoTeam > 0, "HAKO Team não retornou links de prova");
      assert.equal(r.invalidos, true, "casos inválidos não retornaram erro");
      assert.equal(r.semResultado, true, "termo sem resultado encontrou páginas");
      assert.equal(r.roundtrip, true, "URL de parte não fez roundtrip até a página canônica");
      console.log(`ok descoberta com WebMCP: /${pagina}`, JSON.stringify(r));
    }
  });

  await navegador(["--disable-features=WebMCPTesting,WebMCP", "--disable-blink-features=WebMCP,WebMCPTesting"], async (abrir, version) => {
    console.log("Chrome nativo WebMCP desabilitado:", JSON.stringify(version));
    const js = await abrir(base);
    const r = await js(`(async () => {
      const raiz = new URL('/', location.href);
      const [mapaResp, sitemapResp] = await Promise.all([
        fetch(new URL('dados/mapa-paginas.json', raiz)),
        fetch(new URL('sitemap.xml', raiz)),
      ]);
      const mapa = await mapaResp.json();
      const xml = new DOMParser().parseFromString(await sitemapResp.text(), 'application/xml');
      return { suporte: 'modelContext' in document, indice: mapa.paginas.length, sitemap: xml.querySelectorAll('urlset > url').length };
    })()`);
    assert.equal(r.suporte, false);
    assert.equal(r.indice, 52, "contagem de entradas do mapa mudou");
    assert.equal(r.sitemap, 128, "contagem de URLs do sitemap mudou");
    console.log("ok invariantes sem WebMCP:", JSON.stringify(r));
  });

  await navegador(["--disable-features=WebMCPTesting,WebMCP", "--disable-blink-features=WebMCP,WebMCPTesting"], async (abrir, version) => {
    console.log("Chrome nativo fallback sem JavaScript:", JSON.stringify(version));
    const paginas = [
      { route: "", path: "/", title: "Lucas Dórea Cardoso (Hako) · Segurança digital, IA e Sistemas", heading: "Sistemas que passam no crivo." },
      { route: "mapa/", path: "/mapa/", title: "Mapa do site · Lucas Dórea Cardoso (Hako)", heading: "Mapa do site" },
      { route: "academy/", path: "/academy/", title: "LUDOC Academy", heading: "Estude computação com exemplos e exercícios" },
      { route: "cv/", path: "/cv/", title: "Currículo · Lucas Dórea Cardoso (Hako) — Segurança digital, IA e Sistemas", heading: "Lucas Dórea Cardoso" },
      { route: "agora/", path: "/agora/", title: "Agora: Lucas Dórea Cardoso", heading: "O que estou fazendo agora." },
      { route: "catalogo/", path: "/catalogo/", title: "Catálogo de servidores · Lucas Dórea Cardoso", heading: "Catálogo de servidores" },
    ];
    for (const pagina of paginas) {
      const js = await abrir(new URL(pagina.route, base).href, { semJavaScript: true });
      const dom = await js.dom();
      const texto = (html) => html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
      const r = { status: js.status, rota: new URL(js.url).pathname, titulo: texto(dom.title), h1: texto(dom.h1), links: dom.links, probe: dom.html.includes("data-r09-js-probe") };
      assert.equal(r.status, 200, `HTTP status incorreto para /${pagina.route}`);
      assert.equal(r.probe, false, "sentinela provou que scripts executaram após disable");
      assert.equal(r.rota, pagina.path, `rota canônica incorreta para /${pagina.route}`);
      assert.equal(r.titulo, pagina.title, `title incorreto para /${pagina.route}`);
      assert.equal(r.h1, pagina.heading, `heading incorreto para /${pagina.route}`);
      assert.ok(r.links > 0, `sem JavaScript, /${pagina.route} não tem links de navegação`);
      console.log(`ok fallback sem JavaScript e sem WebMCP: /${pagina.route}`, JSON.stringify(r));
    }
  });
} finally {
  servidor?.close();
}
