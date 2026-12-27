// Painel do CAO no próprio site (candidato). Uso: node testes/painel.e2e.mjs <pasta das capturas>
// Chrome instalado, headless, perfil temporário e CDP por pipe (sem porta aberta).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const PASTA = process.argv[2];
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
      const js = async (expression) => {
        const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
        return r.result.value;
      };
      js.cdp = (m, p) => cdp(m, p, sessionId);
      return js;
    };
    await usar(abrir);
  } finally {
    p.kill();
    await new Promise((ok) => (p.exitCode === null ? p.once("exit", ok) : ok()));
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} // o Chrome ainda pode estar escrevendo;
  }
}

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ate = async (js, expr, voltas = 60) => { const fim = Date.now() + voltas * 500; let ultimo; while (Date.now() < fim) { try { if (await js(expr)) return true; } catch (e) { ultimo = e.message; } await espera(500); } const onde = await js(`location.href + " | " + document.querySelector(".cao-fala")?.textContent`).catch((e) => e.message); throw new Error("tempo esgotado: " + expr + " :: " + ultimo + " :: " + onde); };
const foto = async (js, nome) => { const { data } = await js.cdp("Page.captureScreenshot", { format: "png" }); writeFileSync(join(PASTA, nome + ".png"), Buffer.from(data, "base64")); };
const pedir = (js, texto) => js(`(() => { const f = document.querySelector('#cao-agente form'); f.querySelector('input').value = ${JSON.stringify(texto)}; f.requestSubmit(); })()`);

try {
  const larguras = [[1280, 800, false], [390, 844, true]].filter(([l]) => !process.env.LARGURA || l === Number(process.env.LARGURA));
  for (const [largura, alto, movel] of larguras) {
    await navegador([...(process.env.CHROME_FLAGS?.split(" ") ?? []), "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"], async (abrir) => {
    const js = await abrir("about:blank");
    const passo = (t) => console.log(`.. ${new Date().toTimeString().slice(0, 8)} ${t}`);
      await js.cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: alto, deviceScaleFactor: 1, mobile: movel });
      await js.cdp("Page.navigate", { url: base });
      await espera(1500);
      assert.equal(await js(`!!document.getElementById('cao-agente') || !!document.getElementById('cao-chamar')`), false, "visitante comum não pode ver o protótipo");
      await js(`sessionStorage.clear()`);
      await js.cdp("Page.navigate", { url: base + "?agente" });
      await ate(js, `!!document.getElementById('cao-chamar')`);
      await js(`document.getElementById('cao-chamar').click()`);
      await ate(js, `document.getElementById('cao-rosto')?.dataset.pronto === '1'`);
      await ate(js, `document.querySelector('.cao-fala').textContent.startsWith('Oi')`);
      const medidas = await js(`(() => { const p = document.getElementById('cao-agente').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(), c = document.getElementById('cao-rosto'); return { largura: document.documentElement.scrollWidth, painel: [p.x, p.y, p.width, p.height].map(Math.round), mainDireita: Math.round(m.right), rosto: [c.clientWidth, c.clientHeight] }; })()`);
      assert.ok(medidas.largura <= largura, "rolagem lateral " + medidas.largura);
      if (!movel) assert.ok(medidas.mainDireita <= medidas.painel[0] + 1, "o painel cobre o conteúdo");
      await foto(js, `inicio-${largura}`);
      passo("inicio " + largura);
      // Três tarefas em páginas reais, com a conversa lembrada a pedido.
      await js(`document.querySelectorAll('#cao-agente label input')[0].click()`);
      for (const [texto, caminho] of [["abre o currículo", "/cv/"], ["abre o editorial", "/editorial/"], ["abre o agora", "/agora/"]]) {
        await pedir(js, texto);
        await ate(js, `location.pathname === '${caminho}'`, 30);
        await ate(js, `document.getElementById('cao-rosto')?.dataset.pronto === '1' && document.querySelector('.cao-fala').textContent.startsWith('Chegamos')`);
        console.log(`ok ${largura}: "${texto}" -> ${caminho} | ${await js("document.querySelector('.cao-fala').textContent")}`);
      }
      await pedir(js, "destaque a seção " + await js(`document.querySelector("main h2").textContent.trim().split(" ")[0]`));
      await ate(js, `!!document.querySelector('[data-cao-destaque]')`, 10);
      await foto(js, `destaque-${largura}`);
      // Interrupção
      await pedir(js, "xyzqw");
      await js(`[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === 'Parar').click()`);
      assert.equal(await js(`document.querySelector('.cao-fala').textContent`), "Parei.");
      assert.equal(await js(`window.__cao.aoVivo.ler()`), null);
      console.log(`ok ${largura}: parar interrompe`, JSON.stringify(medidas));
      if (!movel) {
        // Câmera falsa (sem rosto): baixa biblioteca e modelo, liga, desliga. Registra para onde a página enviou dados.
        await js.cdp("Network.enable", {});
        await js(`[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === 'Usar minha câmera').click()`);
        await ate(js, `/Câmera ligada|Não consegui/.test(document.querySelector('.cao-fala').textContent)`, 80);
        const fala = await js(`document.querySelector('.cao-fala').textContent`);
        const envios = await js(`performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'beacon').length`);
        console.log(`camera: ${fala} | beacons=${envios} | servidores: ${await js("[...new Set(performance.getEntriesByType('resource').map((e) => new URL(e.name).host))].join(' ')")}`);
        if (fala.startsWith("Câmera ligada")) await js(`[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === 'Desligar câmera').click()`);
      }
      await js(`[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === 'Fechar') && setTimeout(() => [...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === 'Fechar').click(), 100)`);
      await espera(1500);
      assert.equal(await js(`sessionStorage.length`), 0);
      console.log(`ok ${largura}: fechar apaga a sessão`);
    });
  }
} finally {
  servidor?.close();
}
