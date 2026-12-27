// O painel do site com a voz e o motor 3D, num perfil novo (download real). Roda na CI: baixa ~63 MB.
// Uso: CHROME=google-chrome node testes/voz-painel.e2e.mjs <pasta>. WebGL por software (SwiftShader) só neste teste local.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, normalize, extname } from "node:path";
import assert from "node:assert/strict";

const PASTA = process.argv[2] ?? "prova-voz";
mkdirSync(PASTA, { recursive: true });
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const servidor = createServer((q, r) => {
  let c = join(process.cwd(), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
  try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
  catch { r.writeHead(404).end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${servidor.address().port}/`;
const perfil = mkdtempSync(join(tmpdir(), "voz-painel-"));
const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--mute-audio", "--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
p.stdio[3].on("error", () => {});
const esperas = new Map(), excecoes = []; let id = 0, resto = "";
p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); if (m.method === "Runtime.exceptionThrown") excecoes.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); esperas.get(m.id)?.(m); } });
const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), 60000); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
let s;
const js = async (e) => (await cdp("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }, s)).result.value;
const estado = `document.querySelector('#cao-agente')?.dataset.voz`;
const texto = `document.querySelector('.cao-fala')?.textContent`;
const ate = async (e, seg = 90) => { for (let i = 0; i < seg * 10; i++) { try { if (await js(e)) return; } catch {} await espera(100); } throw new Error("tempo: " + e + " :: " + await js(`JSON.stringify([${estado}, ${texto}])`)); };
const clicar = async (seletor) => { const { x, y } = await js(`(() => { const e = ${seletor}; e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`); for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }, s); };
const botao = (t) => `[...document.querySelectorAll('#cao-agente button')].find((b) => b.textContent === ${JSON.stringify(t)})`;
const caixaVoz = `[...document.querySelectorAll('#cao-agente label')].find((l) => l.textContent.includes('Voz em português'))?.querySelector('input')`;
const pedir = async (t) => {
  await js(`document.querySelector('#cao-agente input[type=text]').value = ${JSON.stringify(t)}`); await clicar(botao("Pedir")); await espera(300);
  console.log("PEDIDO", JSON.stringify(await js(`(() => { const b = ${botao("Pedir")}.getBoundingClientRect(), alvo = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { t: ${JSON.stringify(t)}, campo: document.querySelector('#cao-agente input[type=text]').value, fala: ${texto}, alvo: alvo?.tagName + " " + alvo?.textContent?.slice(0, 30), pos: [Math.round(b.x), Math.round(b.y)], estados: window.estados }; })()`)), excecoes.slice(-3).join(" | ").slice(0, 400));
};
const foto = async (nome) => { const { data } = await cdp("Page.captureScreenshot", { format: "png" }, s); writeFileSync(join(PASTA, nome + ".png"), Buffer.from(data, "base64")); };
// Grava dentro da página os estados da voz e a maior boca vista no motor por fonte: a fala dura poucos
// segundos e, com WebGL por software, perguntar de fora pode perder a janela inteira.
const GRAVADOR = `(() => { const painel = document.querySelector('#cao-agente'); window.estados = []; window.boca = {};
  new MutationObserver(() => window.estados.push(painel.dataset.voz)).observe(painel, { attributes: true, attributeFilter: ['data-voz'] });
  setInterval(() => { const v = window.__cao?.aoVivo.ler(); if (v && painel.dataset.voz === 'falando') window.boca[v.fonte] = Math.max(window.boca[v.fonte] ?? 0, v.boca ?? 0); }, 30); })()`;
let falas = 0;
const falando = async () => { await ate(`window.estados.filter((e) => e === 'falando').length > ${falas}`); falas = await js(`window.estados.filter((e) => e === 'falando').length`); };
const bocaNoMotor = async () => { await ate(`${estado} !== 'falando'`); const b = await js(`window.boca`); await js(`window.boca = {}`); return b; };
const chamar = async (url) => { await cdp("Page.navigate", { url }, s); await ate(`!!document.getElementById('cao-chamar')`); await espera(1000); await clicar(`document.getElementById('cao-chamar')`); await espera(1500);
  if (!(await js(`!!document.getElementById('cao-agente')`))) { // diagnóstico: o que recebeu o toque
    console.log("TOQUE", await js(`(() => { const b = document.getElementById('cao-chamar').getBoundingClientRect(), a = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return JSON.stringify([b.x, b.y, b.width, b.height, innerWidth, innerHeight, a?.tagName, a?.id, a?.className]); })()`));
    await clicar(`document.getElementById('cao-chamar')`);
  }
  await ate(`document.getElementById('cao-rosto')?.dataset.pronto === '1' && /^Oi/.test(${texto})`); };
const abrirOpcoes = () => clicar(`document.querySelector('#cao-agente summary')`);
const resultado = {};
try {
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
  s = (await cdp("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await cdp("Runtime.enable", {}, s);
  for (const [nome, width, height, mobile] of [["desktop", 1280, 800, false], ["celular", 390, 844, true]]) {
    const m = (resultado[nome] = {});
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }, s);
    await cdp("Page.navigate", { url: base }, s); await espera(1000); await js(`sessionStorage.clear()`);
    // Desligada por padrão.
    await chamar(base + "?agente");
    assert.equal(await js(`!!(${caixaVoz})`), false, "a voz não pode aparecer sem ?voz-experimental");
    await js(`sessionStorage.clear()`);
    await chamar(base + "?agente&voz-experimental");
    assert.equal(await js(estado) ?? null, null, "nada é baixado antes da escolha");
    await js(GRAVADOR); falas = 0;
    await abrirOpcoes();
    if (nome === "desktop") {
      // Retira o consentimento no meio do download (perfil sem o modelo).
      await clicar(caixaVoz); await espera(300); assert.equal(await js(estado), "baixando-modelo");
      await clicar(caixaVoz); assert.equal(await js(estado), "liberado");
      await espera(8000);
      assert.deepEqual(await js(`window.estados`), ["baixando-modelo", "liberado"]);
      m.guardadoAposDesistir = await js(`(async () => { try { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('piper'); const o = []; for await (const k of d.keys()) o.push(k + ':' + (await (await d.getFileHandle(k)).getFile()).size); return o; } catch { return []; } })()`);
    }
    await clicar(caixaVoz);
    await falando();
    assert.match(await js(texto), /^Voz ligada/, "saudação falada depois do toque");
    await foto(`${nome}-falando`);
    m.bocaSaudacao = await bocaNoMotor();
    await ate(`${estado} === 'repouso'`); await espera(800);
    await foto(`${nome}-repouso`);
    assert.ok(m.bocaSaudacao.voz > 0.1, "a boca do motor não seguiu a voz: " + JSON.stringify(m.bocaSaudacao));
    assert.equal(await js(`window.__cao.aoVivo.ler()`), null);
    await pedir("qualquer coisa estranha"); await falando();
    await clicar(botao("Parar")); await ate(`${estado} === 'repouso'`, 2);
    // Câmera falsa junto: ela manda no resto, a voz manda na boca.
    await clicar(botao("Usar minha câmera")); await ate(`/Câmera ligada|Não consegui usar/.test(${texto})`);
    m.camera = await js(texto);
    if (m.camera.startsWith("Câmera ligada")) {
      await pedir("outra coisa estranha"); await falando();
      m.bocaComCamera = await bocaNoMotor();
      assert.ok(m.bocaComCamera.webcam > 0.1, "com câmera a boca não seguiu o áudio: " + JSON.stringify(m.bocaComCamera));
      await clicar(botao("Desligar câmera"));
    }
    // Outra página: a escolha continua; com ou sem áudio liberado, o texto e a navegação seguem.
    await ate(`${estado} !== 'sintetizando'`);
    await pedir("abre o currículo");
    await ate(`location.pathname === '/cv/' && document.getElementById('cao-rosto')?.dataset.pronto === '1'`);
    await espera(6000);
    m.aposNavegar = await js(`({ estado: ${estado}, fala: ${texto}, marcada: (${caixaVoz})?.checked })`);
    await js(`history.back()`);
    await ate(`location.pathname === '/' && !!document.getElementById('cao-agente') && document.getElementById('cao-rosto')?.dataset.pronto === '1'`);
    await espera(5000);
    m.aposVoltar = await js(`({ estado: ${estado}, fala: ${texto}, marcada: (${caixaVoz})?.checked })`);
    assert.equal(m.aposVoltar.marcada, true);
    assert.match(m.aposNavegar.fala, /^Chegamos/, "a voz restaurada não pode apagar a chegada");
    await clicar(botao("Fechar")); await espera(2000);
    assert.equal(await js(`!!document.getElementById('cao-agente')`), false);
    assert.equal(await js(`sessionStorage.length`), 0);
    console.log("ok", nome, JSON.stringify(m));
  }
} finally {
  writeFileSync(join(PASTA, "painel.json"), JSON.stringify(resultado, null, 1));
  p.kill("SIGKILL"); await espera(300); try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} // o Chrome ainda pode estar escrevendo; servidor.close();
}
process.exit();
