// Guia 3D como um visitante novo o vê: URLs sem parâmetro, desktop e 390. Chrome headless com perfil temporário.
// Uso: CHROME=google-chrome node testes/guia.e2e.mjs <pasta das capturas>. WebGL por software só neste teste local.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, rmSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";
import {wavPCM,MAX_AMOSTRAS,transcrever,TRANSCRICAO} from "../agente/microfone.js";
const PROVA_FACE = process.env.PROVA_FACE;

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PASTA = process.argv[2] ?? "prova-guia";
mkdirSync(PASTA, { recursive: true });
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const servidor = createServer((q, r) => {
  if (q.url === "/prova-face.png" && PROVA_FACE) return r.writeHead(200, { "content-type": "image/png" }).end(readFileSync(PROVA_FACE));
  let c = join(process.cwd(), normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
  try { if (statSync(c).isDirectory()) c = join(c, "index.html"); r.writeHead(200, { "content-type": TIPOS[extname(c)] ?? "application/octet-stream" }).end(readFileSync(c)); }
  catch { r.writeHead(404).end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${servidor.address().port}`;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const grupoVivo = (pid) => { try { process.kill(-pid, 0); return true; } catch { return false; } };

async function navegador(usar) {
  const perfil = mkdtempSync(join(tmpdir(), "guia-e2e-"));
  // detached: o Chrome e os filhos dele ficam num grupo próprio, para esperar todos saírem antes de apagar o perfil.
  const p = spawn(CHROME, ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${perfil}`, "--no-first-run", "--enable-unsafe-swiftshader"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], detached: true });
  const saiu = new Promise((ok) => p.once("exit", ok));
  p.stdio[3].on("error", () => {});
  const esperas = new Map(), eventos = []; let id = 0, resto = "";
  p.stdio[4].on("data", (d) => { const x = (resto + d).split("\0"); resto = x.pop(); for (const t of x) { const m = JSON.parse(t); if (m.id) esperas.get(m.id)?.(m); else eventos.push(m); } });
  const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { const n = ++id, t = setTimeout(() => erro(new Error("sem resposta: " + method)), 60000); esperas.set(n, (m) => { clearTimeout(t); m.error ? erro(new Error(m.error.message)) : ok(m.result); }); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + "\0"); });
  try {
    const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
    const { sessionId: s } = await cdp("Target.attachToTarget", { targetId, flatten: true });
    for (const d of ["Runtime", "Page", "Network"]) await cdp(d + ".enable", {}, s);
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `window.pediuMidia = 0; const m = navigator.mediaDevices; if (m) m.getUserMedia = async () => { window.pediuMidia++; throw new Error("não"); };` }, s);
    const js = async (e) => { const r = await cdp("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
    const ate = async (e, seg = 45) => { const fim = Date.now() + seg * 1000; while (Date.now() < fim) { try { if (await js(e)) return; } catch {} await espera(150); } throw new Error("tempo: " + e + " :: " + await js(`location.pathname + " | " + document.querySelector(".cao-fala")?.textContent`)); };
    const ir = async (caminho) => { await cdp("Page.navigate", { url: base + caminho }, s); await ate(`location.pathname === ${JSON.stringify(caminho)} && document.readyState === 'complete'`); };
    // Clique de mouse de verdade, só quando o alvo é o que está por cima.
    const clicar = async (seletor) => {
      await ate(`!!(${seletor})`);
      await js(`(${seletor}).scrollIntoView({ block: "center", behavior: "instant" })`); await espera(200);
      // Logo depois de navegar, a transição entre páginas (@view-transition) pode segurar o teste de
      // toque por um instante. Espera no máximo 5 s, registra o que estava por cima e reprova se persistir.
      let x, y, livre, topo;
      for (let fim = Date.now() + 5000, avisou = false; ; await espera(150)) {
        ({ x, y, livre, topo } = await js(`(() => { const e = ${seletor}, b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, t = document.elementFromPoint(x, y); return { x, y, livre: e.contains(t), topo: (t ? t.tagName + "#" + t.id + "." + t.className : "nada") + " em " + location.pathname + " " + Math.round(x) + "," + Math.round(y) + " de " + innerWidth + "x" + innerHeight + ", animações " + document.getAnimations().map((a) => a.effect?.pseudoElement || a.animationName || a.transitionProperty).join(" ") }; })()`));
        if (livre || Date.now() > fim) break;
        if (!avisou) { avisou = true; console.log("coberto:", topo); }
      }
      assert.ok(livre, "alvo coberto: " + seletor + " por " + topo);
      for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }, s);
    };
    const tecla = async (key, code, texto) => { await cdp("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode: code, text: texto }, s); await cdp("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: code }, s); };
    // Só teclado: foca o campo, digita e envia com Enter.
    const pedir = async (t) => { await ate(`!!document.querySelector('#cao-agente input[type=text]')`); await js(`document.querySelector('#cao-agente input[type=text]').focus()`); await cdp("Input.insertText", { text: t }, s); await tecla("Enter", 13, "\r"); };
    const foto = async (nome) => { const { data } = await cdp("Page.captureScreenshot", { format: "png" }, s); writeFileSync(join(PASTA, nome + ".png"), Buffer.from(data, "base64")); };
    await usar({ cdp, s, js, ate, ir, clicar, pedir, foto, tecla, eventos });
  } finally {
    await cdp("Browser.close").catch(() => {});
    await Promise.race([saiu, espera(10000)]);
    for (let i = 0; i < 100 && grupoVivo(p.pid); i++) await espera(100);
    if (grupoVivo(p.pid)) { process.kill(-p.pid, "SIGKILL"); await saiu; for (let i = 0; i < 100 && grupoVivo(p.pid); i++) await espera(100); }
    rmSync(perfil, { recursive: true, force: true });
  }
}

// Busto 2.5D no painel: estados, farol, boca, olhar para o cursor e movimento reduzido.
async function provarBusto({ cdp, s, js, ate, pedir, foto }, largura) {
  // Soma dos pixels de um retângulo do busto (coordenadas da base 512x432).
  const soma = (x, y, w, h) => js(`(() => { const d = document.getElementById('cao-rosto').getContext('2d').getImageData(${x}, ${y}, ${w}, ${h}).data; let t = 0; for (let i = 0; i < d.length; i += 4) t = (t * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) % 1000000007; return t; })()`);
  const boca = [150, 300, 160, 75], chapeu = [100, 20, 200, 150], c = [114, 222, 82, 76], lente = [222, 210, 80, 80];
  // Farol: mesmos seis estados do motor, na lente redonda. O C de metal não muda em estado nenhum.
  await js(`window.__cao.trocar({ expr: "neutro" }); window.__cao.farol(null)`);
  const antes = { boca: await soma(...boca), chapeu: await soma(...chapeu), c: await soma(...c), lente: await soma(...lente) };
  const vistas = new Set([antes.lente]);
  for (const nome of ["conversa", "pensando", "audio", "certo", "erro", "lendo"]) {
    await js(`window.__cao.farol("${nome}")`);
    assert.equal(await js(`window.__cao.estado.pictograma`), nome);
    vistas.add(await soma(...lente));
    assert.equal(await soma(...boca), antes.boca); assert.equal(await soma(...chapeu), antes.chapeu); assert.equal(await soma(...c), antes.c);
    await foto(`busto-farol-${nome}-${largura}`);
  }
  assert.equal(vistas.size, 7, "cada estado precisa de um pictograma próprio na lente");
  // Referência independente dos olhos neutros, recortada do render original: reprova pupila, fenda ou outro C.
  const desvio = (pupila) => js(`(async () => {
    const ref = new Image(); ref.src = "/testes/ref/olhos-neutro.png"; await ref.decode();
    const plano = (fonte, sx, sy) => { const c = document.createElement("canvas"); c.width = ref.width; c.height = ref.height; const x = c.getContext("2d"); x.fillStyle = "rgb(16,16,16)"; x.fillRect(0, 0, c.width, c.height); x.drawImage(fonte, sx, sy, c.width, c.height, 0, 0, c.width, c.height); return x; };
    const atual = plano(document.getElementById("cao-rosto"), 116, 220);
    if (${pupila}) { atual.fillStyle = "#140c14"; atual.beginPath(); atual.moveTo(145, 23); atual.lineTo(150, 29); atual.lineTo(145, 35); atual.lineTo(140, 29); atual.fill(); }
    const a = atual.getImageData(0, 0, ref.width, ref.height).data, b = plano(ref, 0, 0).getImageData(0, 0, ref.width, ref.height).data;
    let fora = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) * 0.299 + Math.abs(a[i + 1] - b[i + 1]) * 0.587 + Math.abs(a[i + 2] - b[i + 2]) * 0.114 > 48) fora++;
    return fora / (a.length / 4);
  })()`);
  await js(`window.__cao.trocar({ expr: "neutro" }); window.__cao.farol(null)`);
  assert.ok(await desvio(false) < 0.001, "olhos neutros diferem do render original");
  assert.ok(await desvio(true) > 0.001, "a referência não detectaria uma pupila");
  // Expressões: as oito combinações de letras do motor, cada uma distinta, sem mexer no chapéu.
  await js(`window.__cao.farol(null)`);
  const rostos = new Set();
  for (const expr of ["neutro", "desconfiado", "sonolento", "feliz", "surpreso", "irritado", "cetico", "pensando"]) {
    await js(`window.__cao.trocar({ expr: "${expr}" })`);
    rostos.add(`${await soma(...c)}/${await soma(...lente)}`);
    assert.equal(await soma(...chapeu), antes.chapeu);
    await foto(`busto-expr-${expr}-${largura}`);
  }
  assert.equal(rostos.size, 8, "cada expressão precisa de um rosto próprio");
  await js(`window.__cao.trocar({ expr: "neutro" })`);
  assert.equal(await js(`(()=>{try{window.__cao.farol("inventado");return false}catch{return true}})()`), true);
  await pedir("xyzqwk"); await ate(`window.__cao.estado.pictograma === "erro"`);
  await foto(`busto-erro-real-${largura}`);
  await js(`window.__cao.trocar({ expr: "neutro" }); window.__cao.farol("audio"); window.__cao.aoVivo.enviar({ fonte: "voz", boca: 1, piscada: 0, rx: 0, ry: 0, rz: 0 })`);
  assert.notEqual(await soma(...boca), antes.boca, "a boca não abriu");
  assert.equal(await soma(...chapeu), antes.chapeu); assert.equal(await soma(...c), antes.c, "falar mexeu fora da boca e da lente");
  await foto(`busto-falando-${largura}`);
  await js(`window.__cao.aoVivo.parar(); window.__cao.farol("conversa")`);
  assert.equal(await soma(...boca), antes.boca, "a boca não voltou");
  // Três quartos: só com o farol apagado, cursor à esquerda e sem movimento reduzido.
  // O pedido sem resposta deixou a expressão cética; três quartos só vale em repouso neutro.
  await js(`window.__cao.trocar({ expr: "neutro" }); window.__cao.farol(null)`);
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] }, s);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 4 }, s);
  // No painel o busto fica à direita; em tela estreita o cursor pode não chegar longe o bastante.
  if (largura >= 1000) {
    await ate(`window.__cao.estado.lado`);
    await foto(`busto-tres-quartos-${largura}`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: largura - 4, y: 4 }, s);
    await ate(`!window.__cao.estado.lado`);
    assert.equal(await soma(...lente), antes.lente, "a lente aprovada não voltou");
  }
  await js(`window.__cao.farol("conversa")`);
  // Parado, o busto não redesenha sozinho além da piscada.
  const desenhos = await js(`window.__cao.estado.desenhos`); await espera(2000);
  assert.ok(await js(`window.__cao.estado.desenhos`) - desenhos <= 2, "redesenho contínuo em repouso");
  const giro = () => js(`document.getElementById('cao-rosto').style.transform`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4 }, s); await espera(300);
  const esquerda = await giro();
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: largura - 4, y: 4 }, s); await espera(300);
  assert.notEqual(await giro(), esquerda, "o busto não acompanhou o cursor");
  // Inclinado para qualquer lado, o busto não cobre a barra de botões (inclusive a borda de cima).
  for (const x of [4, largura - 4]) {
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x, y: 4 }, s); await espera(300);
    assert.deepEqual(await js(`[...document.querySelectorAll('#cao-agente .cao-principal button')].filter((b) => { const r = b.getBoundingClientRect(); return [r.x + 3, r.right - 3].some((px) => !b.contains(document.elementFromPoint(px, r.y + 2))); }).map((b) => b.getAttribute("aria-label"))`), [], "busto cobre a barra");
  }
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }, s);
  const parado = await giro();
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4 }, s); await espera(300);
  assert.equal(await giro(), parado, "seguiu o cursor com movimento reduzido");
  assert.equal(await js(`getComputedStyle(document.getElementById('cao-rosto')).animationName`), "none");
  await cdp("Emulation.setEmulatedMedia", { features: [] }, s);
  console.log(`ok ${largura}: busto com estados, boca, cursor e movimento reduzido`);
}

const fala = `document.querySelector('.cao-fala')?.textContent`;
const botao = (t) => `[...document.querySelectorAll('#cao-agente button')].find((b) => (b.getAttribute("aria-label") || b.textContent) === ${JSON.stringify(t)})`;
const visivel = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').length`;
const pronto = `document.getElementById('cao-rosto')?.dataset.pronto === '1'`;

// Prova real de integração, ativada separadamente uma única vez na CI deste candidato.
if(process.env.PROVA_ASR_PUBLICA==="1"){
  try{
    await navegador(async ({cdp,s,js,ate})=>{
      // Origem real do aplicativo, sem falsificar Origin, user agent, headers ou CORS.
      await cdp("Page.navigate",{url:"https://lucasdoreac.github.io/"},s);
      await ate(`location.origin==="https://lucasdoreac.github.io" && document.readyState==="complete"`,30);
      const resultado=await js(`(async()=>{
        const {criarMotorPingo}=await import("/agente/voz.js");
        const motor=criarMotorPingo();
        let resultado;
        try{resultado=await motor.gerar("Abra o currículo.","M_sm4");}finally{motor.liberar();}
        const MAX_AMOSTRAS=${MAX_AMOSTRAS},TRANSCRICAO=${JSON.stringify(TRANSCRICAO)};
        const wav=(${wavPCM.toString()})(resultado.audio);
        const inicio=performance.now();
        const texto=await (${transcrever.toString()})(wav,{consentiu:true});
        return {texto,bytes:wav.size,ms:Math.round(performance.now()-inicio)};
      })()`);
      assert.match(resultado.texto.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase(),/curriculo/);
      writeFileSync(join(PASTA,"asr-real.json"),JSON.stringify(resultado));
      console.log("ASR público: transcrição sintética verificada",JSON.stringify(resultado));
    });
  }finally{servidor.close();}
  process.exit(0);
}
try {
  for (const [largura, altura, movel] of [[1280, 800, false], [390, 844, true]]) {
    await navegador(async ({ cdp, s, js, ate, ir, clicar, pedir, foto, tecla, eventos }) => {
      await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: movel }, s);
      // Visitante novo, endereço canônico: um único lançador, nada ligado, nada de outro servidor baixado pelo guia.
      await ir("/");
      await ate(`!!document.getElementById('cao-chamar')`);
      assert.equal(await js(visivel("#cao-chamar, .cao-suporte-lancador")), 1, "um só botão flutuante");
      assert.equal(await js(`!!document.getElementById('cao-agente')`), false);
      assert.equal(eventos.filter((e) => e.method === "Network.requestWillBeSent" && /cao-motor|painel\.js|mediapipe|pingo/.test(e.params.request.url)).length, 0, "painel, voz e câmera só depois do clique");
      // O lançador é só o busto: sem texto, com nome acessível, alvo de toque e foco pelo teclado.
      await ate(`!!document.querySelector('#cao-chamar canvas')?.dataset.pronto`);
      const lancador = await js(`(() => { const b = document.getElementById('cao-chamar'), r = b.getBoundingClientRect(); b.focus(); return { texto: b.textContent.trim(), nome: b.getAttribute('aria-label'), w: r.width, h: r.height, foco: document.activeElement === b, baixado: performance.getEntriesByType('resource').filter((e) => e.name.includes('/agente/busto/')).reduce((t, e) => t + e.decodedBodySize, 0) }; })()`);
      assert.equal(lancador.texto, ""); assert.equal(lancador.nome, "Abrir o guia do CAO");
      assert.ok(lancador.w >= 44 && lancador.h >= 44 && lancador.foco, JSON.stringify(lancador));
      assert.ok(lancador.baixado > 0 && lancador.baixado < 80_000, "arte do busto: " + lancador.baixado + " bytes");
      console.log(`ok ${largura}: busto como único lançador, ${lancador.baixado} bytes`);
      await foto(`entrada-${largura}`);
      await clicar(`document.getElementById('cao-chamar')`);
      await ate(`${pronto} && /^Oi/.test(${fala})`);
      const m = await js(`(() => { const p = document.getElementById('cao-agente').getBoundingClientRect(), main = document.querySelector('main').getBoundingClientRect(); return { rolagem: document.documentElement.scrollWidth, painelX: p.x, mainDireita: main.right }; })()`);
      assert.ok(m.rolagem <= largura, "rolagem lateral");
      if (!movel) assert.ok(m.mainDireita <= m.painelX + 1, "o painel cobre o conteúdo");
      await ate(`window.__cao.estado.expr === "feliz"`);
      await foto(`guia-${largura}`);
      await provarBusto({ cdp, s, js, ate, pedir, foto }, largura);
      // Três rotas reais, por teclado.
      for (const [texto, caminho, titulo] of [["abre o currículo", "/cv/", "Currículo"], ["abre o editorial", "/editorial/", "Editorial"], ["abre o agora", "/agora/", "Agora"]]) {
        await pedir(texto);
        await ate(`location.pathname === '${caminho}' && ${pronto} && /^Chegamos/.test(${fala})`);
        assert.ok((await js(`document.title`)).includes(titulo), "página errada em " + caminho);
        console.log(`ok ${largura}: "${texto}" -> ${caminho}`);
      }
      await pedir("destaque a seção " + await js(`document.querySelector("main h2").textContent.trim().split(" ")[0]`));
      await ate(`!!document.querySelector('[data-cao-destaque]') && /^Destaquei/.test(${fala})`);
      await pedir("abre xyzqwk");
      await ate(`/^Não achei/.test(${fala})`);
      assert.equal(await js(`location.pathname`), "/agora/", "pedido desconhecido não pode navegar");
      // Chat antigo como reserva, na home.
      await ir("/"); await ate(`${pronto}`);
      await clicar(botao("Chat de suporte"));
      await ate(`document.querySelector('.cao-suporte-lancador').getAttribute('aria-expanded') === 'true' && ${visivel("#cao-suporte-painel")} === 1`);
      await foto(`chat-${largura}`);
      await tecla("Escape", 27);
      await ate(`document.querySelector('.cao-suporte-lancador').getAttribute('aria-expanded') === 'false'`);
      await ate(`document.activeElement?.getAttribute('aria-label') === 'Chat de suporte'`, 3);
      await clicar(botao("Fechar"));
      await ate(`!!document.getElementById('cao-chamar') && !document.getElementById('cao-agente')`);
      assert.equal(await js(`sessionStorage.length`), 0);
      // As outras páginas suportadas também têm a entrada sem parâmetro.
      for (const caminho of ["/mapa/", "/cv/", "/agora/", "/editorial/", "/trabalho/escudo-mcp/"]) { await ir(caminho); await ate(`!!document.getElementById('cao-chamar')`, 10); }
      assert.equal(await js(`window.pediuMidia`), 0, "nenhuma câmera ou microfone");
      const fora = [...new Set(eventos.filter((e) => e.method === "Network.requestWillBeSent").map((e) => new URL(e.params.request.url)).filter((u) => u.protocol.startsWith("http") && u.origin !== base).map((u) => u.host))];
      assert.ok(!fora.some((h) => /jsdelivr|huggingface|googleapis\.com$|cdnjs|workers\.dev/.test(h) && h !== "fonts.googleapis.com"), "servidor inesperado: " + fora);
      console.log(`ok ${largura}: entrada padrão, chat de reserva, sem mídia; externos: ${fora.join(" ") || "nenhum"}`);
    });
  }
  // Prova determinística da integração, sem consumir inferência na CI. O contrato do Worker real é testado separadamente.
  await navegador(async ({ cdp, s, js, ate, ir, clicar, pedir, foto }) => {
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `
      window.consultas = [];
      const fetchReal = window.fetch.bind(window);
      window.fetch = async (url, req) => {
        if (String(url) !== "https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/v1/agent") return fetchReal(url, req);
        const corpo = JSON.parse(req.body); window.consultas.push(corpo);
        if (corpo.text === "cancelar") return new Promise((_, erro) => req.signal.addEventListener("abort", () => erro(req.signal.reason), { once: true }));
        const urlAlvo=corpo.text==="abre o currículo"?"https://lucasdoreac.github.io/cv/":"https://lucasdoreac.github.io/hako-team/",title=corpo.text==="abre o currículo"?"Currículo":"HAKO Team", result={title,url:urlAlvo};
        const navegar=corpo.text==="abre o currículo";
        return Response.json({status:"grounded",answer:navegar?"Abro o currículo.":"CAO (IA) — Java 25.",sources:[result],steps:[{tool:"search_site",status:"found",results:[result]}, {tool:navegar?"open_page":"get_project_details",status:navegar?"proposed":"found",results:[result]}],proposals:navegar?[{nome:"open_page",args:{url:urlAlvo},url:urlAlvo,requerClique:false}]:[]});
      };
    ` }, s);
    for (const [largura, altura, movel] of [[1280,800,false],[390,844,true]]) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: movel }, s);
      await ir("/");
      await ate(`!!document.getElementById('cao-chamar')`);
      await clicar(`document.getElementById('cao-chamar')`);
      await ate(`${pronto} && !!document.getElementById('cao-ia')`);
      assert.equal(await js(`document.getElementById('cao-ia').checked`), false);
      assert.equal(await js(`window.consultas.length`), 0);
      await clicar(`document.getElementById('cao-ia')`); await pedir("Guardião");
      await ate(`/Java 25/.test(${fala})`);
      assert.equal(await js(`location.pathname`), "/");
      assert.deepEqual(await js(`window.consultas`), [{ consent:true, locale:"pt-BR", text:"Guardião" }]);
      await ate(`!![...document.querySelectorAll('#cao-agente button')].find(b=>b.textContent === "Abrir fonte: HAKO Team") && document.querySelector(".cao-trilha summary").textContent.includes("2 ferramenta")`);
      await foto(`ia-fixture-${largura}`);
      await pedir("cancelar");
      await ate(`!document.querySelector('#cao-agente button[disabled]')`);
      await clicar(botao("Parar consulta")); await ate(`/Consulta cancelada/.test(${fala})`);
      await clicar(`document.getElementById('cao-ia')`);
      await pedir("destaque a seção trabalho"); await ate(`/^Destaquei/.test(${fala})`);
      assert.equal(await js(`window.consultas.length`), 2);
      await clicar(`document.getElementById('cao-ia')`);
      await pedir("abre o currículo");
      await ate(`location.pathname === "/cv/" && ${pronto} && /^Chegamos/.test(${fala})`);
      assert.equal(await js(`window.consultas.length`), 0,"nova página inicializa sem reenviar pedido");
      await clicar(botao("Fechar")); await ate(`!!document.getElementById('cao-chamar') && !document.getElementById('cao-agente')`);
      console.log(`ok IA fixture ${largura}: consentimento, fontes sem navegação automática, cancelar, retorno ao guia`);
    }
  });
  // API de reconhecimento nativa simulada no navegador para validar contratos ao vivo;
  // não afirmar inferência acústica real: o serviço do navegador depende de dispositivo e rede.
  for (const [largura, altura, movel] of [[1280,800,false],[390,844,true]]) {
    await navegador(async ({cdp,s,js,ate,ir,clicar,foto,eventos})=>{
      await cdp("Emulation.setDeviceMetricsOverride",{width:largura,height:altura,deviceScaleFactor:1,mobile:movel},s);
      await ir("/");
      await js(`(()=>{window.__escutas=[];window.SpeechRecognition=class {constructor(){window.__escutas.push(this)} start(){this.onstart?.()} abort(){this.aborted=true} emitir(t,final){const r=[{transcript:t}];r.isFinal=final;this.onresult?.({resultIndex:0,results:[r]})}};const f=window.fetch.bind(window);window.fetch=(url,req)=>{if(String(url)!=="https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/v1/agent")return f(url,req);const d=JSON.parse(req.body),urlAlvo="https://lucasdoreac.github.io/cv/",p={title:"Currículo",url:urlAlvo};if(d.text==="abre o currículo")return Promise.resolve(Response.json({status:"grounded",answer:"Abro o currículo.",steps:[{tool:"search_site",status:"found",results:[p]},{tool:"open_page",status:"proposed",results:[p]}],sources:[p],proposals:[{nome:"open_page",args:{url:urlAlvo},url:urlAlvo,requerClique:false}]}));return Promise.resolve(Response.json({status:"no_match",answer:"Posso orientar pelos projetos do site.",steps:[{tool:"search_site",status:"empty",results:[]}],sources:[],proposals:[]}));}})()`);
      await clicar(`document.getElementById('cao-chamar')`);await ate(pronto);
      assert.equal(await js(`window.__escutas.length`),0);
      assert.ok(await js(`(()=>{let b=document.querySelector('[aria-label="Conversar ao vivo com CAO"]');let r=b.getBoundingClientRect();return r.width>=44&&r.width<=50&&r.height>=44&&r.bottom<=innerHeight&&b.querySelector("svg")})()`));
      await clicar(botao("Conversar ao vivo com CAO"));
      await ate(`window.__escutas.length===1&&window.__escutas[0].lang==="pt-BR"&&window.__escutas[0].interimResults`);
      await js(`window.__escutas[0].emitir("abre o curr",false)`);
      await ate(`document.querySelector(".cao-live-texto").textContent==="abre o curr"`);
      assert.equal(await js(`location.pathname`),"/");
      await foto(`conversa-live-${largura}`);
      await js(`(()=>{window.vozAoVivo=[];const m=window.__cao.aoVivo,o=m.enviar.bind(m);m.enviar=v=>{if(v.fonte==="voz")window.vozAoVivo.push(v.boca);return o(v)};window.__escutas[0].emitir("o que você faz",true)})()`);
      await ate(`window.vozAoVivo.some(x=>x>.05)`,100);
      await ate(`window.__escutas.length===2 && document.querySelector("[aria-label='Encerrar conversa ao vivo']")?.getAttribute("aria-pressed")==="true"`,50);
      await js(`window.__escutas[1].emitir("abre o currículo",true)`);
      await ate(`location.pathname==="/cv/"`,30);
      assert.equal(eventos.filter(e=>e.method==="Network.requestWillBeSent"&&e.params.request.url.includes("/avatar/transcribe")).length,0);
      console.log(`ok voz ao vivo fixture ${largura}: ícone, parcial, navegação sem confirmação ou upload WAV`);
    });
  }
  // Modelo Pingo-PTBR real: WASM/CPU, Web Audio, dois turnos e mandíbula animada.
  for (const [largura, altura, movel] of [[1280,800,false],[390,844,true]]) {
    await navegador(async ({ cdp, s, js, ate, ir, clicar, pedir, foto, eventos }) => {
      await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: movel }, s);
      await ir("/"); await clicar(`document.getElementById('cao-chamar')`); await ate(pronto);
      assert.equal(eventos.filter(e=>e.method==="Network.requestWillBeSent" && /pingo\/|onnxruntime-web/.test(e.params.request.url)).length,0,"modelo não deve carregar antes do gesto");
      await js(`(() => {window.vozProva=[]; const motor=window.__cao.aoVivo, original=motor.enviar.bind(motor); motor.enviar=v=>{if(v.fonte==="voz")window.vozProva.push(v.boca);return original(v);};})()`);
      assert.ok(await js(`(() => { const b=[...document.querySelectorAll('#cao-agente button')].find(b=>b.getAttribute("aria-label")==="Ativar voz sintética"); const r=b.getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight && !!b.closest(".cao-principal") && b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)); })()`), "voz visível sem rolar no celular");
      await clicar(botao("Ativar voz sintética"));
      try {
        await ate(`window.vozProva.some(v=>v>.05)`,100);
        await ate(`document.querySelector('#cao-agente')?.textContent.includes("Voz local pronta.") && window.__cao.aoVivo.ler()===null`,30);
        const primeiro=await js(`window.vozProva.length`);
        assert.ok(primeiro>3, "amplitude real da saudação");
        await pedir("destaque a seção trabalho");
        await ate(`window.vozProva.slice(${primeiro}).some(v=>v>.05)`,40);
        const rostoVisivel=await js(`(() => {const c=document.getElementById('cao-rosto').getBoundingClientRect(), p=document.getElementById('cao-agente').getBoundingClientRect(); return c.top>=p.top && c.bottom<=p.bottom && c.height>=100;})()`);
        assert.ok(rostoVisivel,"rosto permanece visível ao falar mesmo quando os controles rolam");
        await foto(`voz-${largura}`);
        await clicar(botao("Desativar voz"));
        await ate(`window.__cao.aoVivo.ler()===null && !![...document.querySelectorAll('#cao-agente button')].find(b=>b.getAttribute("aria-label")==="Ativar voz sintética")`);
        const n=await js(`window.vozProva.length`); await espera(500);assert.equal(await js(`window.vozProva.length`),n,"sem fala/amplitude tardia");
        const posts=eventos.filter(e=>e.method==="Network.requestWillBeSent" && e.params.request.method==="POST");
        assert.equal(posts.length,0,"voz local não transmite texto ou áudio");
        await clicar(botao("Fechar"));await ate(`!!document.getElementById('cao-chamar')`);
        console.log(`ok Pingo real ${largura}: saudação e outro turno, mandíbula, cancelamento, zero POST, amostras=${n}`);
      } catch(e) {
        await foto(`voz-falha-${largura}`).catch(()=>{});
        const estado=await js(`[...document.querySelectorAll("#cao-agente .cao-nota")].map(x=>x.textContent)`);
        const falhas=eventos.filter(e=>e.method==="Network.loadingFailed").map(e=>({error:e.params.errorText,blocked:e.params.blockedReason}));
        throw Error(String(e)+" | voz: "+JSON.stringify(estado)+" | rede: "+JSON.stringify(falhas));
      }
    });
  }
  // Detector real com a foto pública de exemplo da documentação MediaPipe (CI). Nenhuma webcam física.
  if (PROVA_FACE) await navegador(async ({ cdp, s, js, ate, ir, clicar, foto, eventos }) => {
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `
      window.tracksProva = []; window.posesProva = []; window.framesProva = 0;
      navigator.mediaDevices.getUserMedia = async options => {
        if (options.audio !== false) throw Error("microfone indevido");
        window.pediuMidia++;
        const img = new Image(); img.src = "/prova-face.png"; await img.decode();
        const canvas = document.createElement("canvas"); canvas.width = 320; canvas.height = 240;
        const ctx = canvas.getContext("2d"); let fase = 0;
        const pintar = () => {
          ctx.fillStyle = "#eee"; ctx.fillRect(0,0,320,240); ctx.save(); ctx.translate(160,120);
          ctx.rotate(Math.sin(fase) * 0.10); const e = Math.min(320/img.width,240/img.height);
          ctx.drawImage(img,-img.width*e/2,-img.height*e/2,img.width*e,img.height*e); ctx.restore();
          fase += 0.1; window.framesProva++;
        };
        pintar(); const id = setInterval(pintar, 80); const stream = canvas.captureStream(12);
        for(const track of stream.getTracks()){ const stop=track.stop.bind(track); track.stop=()=>{clearInterval(id);stop();};window.tracksProva.push(track); }
        return stream;
      };
    ` }, s);
    for (const [largura, altura, movel] of [[1280,800,false],[390,844,true]]) {
      await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: movel }, s);
      await ir("/"); await ate(`!!document.getElementById('cao-chamar')`);
      await clicar(`document.getElementById('cao-chamar')`);
      await ate(`${pronto} && ![...document.querySelectorAll('#cao-agente button')].find(b=>b.getAttribute("aria-label")==="Usar minha câmera")?.disabled`);
      assert.equal(await js(`window.pediuMidia`), 0, "sem câmera antes do clique");
      await js(`(() => { const motor=window.__cao.aoVivo, original=motor.enviar.bind(motor); motor.enviar=v=>{if(v.fonte==="webcam")window.posesProva.push({boca:v.boca,piscada:v.piscada,rx:v.rx,ry:v.ry,rz:v.rz});return original(v);}; })()`);
      await js(`(() => {window.expressoesProva=[];const trocar=window.__cao.trocar.bind(window.__cao);window.__cao.trocar=p=>{window.expressoesProva.push(p.expr);return trocar(p);};})()`);
      await clicar(botao("Usar minha câmera"));
      try {
        await ate(`document.querySelector('#cao-agente')?.textContent.includes("Espelho ativo: letras mecânicas, boca, piscada e cabeça.") && window.posesProva.length>=6 && window.expressoesProva.length>=1`,60);
      } catch (e) {
        await foto(`camera-falha-${largura}`).catch(() => {});
        const estado = await js(`[...document.querySelectorAll("#cao-agente .cao-nota")].map(n=>n.textContent)`);
        const falhas = eventos.filter(e=>e.method==="Network.loadingFailed").map(e=>({error:e.params.errorText,blocked:e.params.blockedReason}));
        throw new Error(String(e) + " | camera: " + JSON.stringify(estado) + " | rede: " + JSON.stringify(falhas));
      }
      const poses = await js(`window.posesProva`); assert.ok(poses.length>=6 && poses.every(v=>Object.values(v).every(Number.isFinite)));
      assert.ok(poses.some(v=>Math.abs(v.rx)+Math.abs(v.ry)+Math.abs(v.rz)>0.01), "cabeça segue detector");
      await foto(`camera-${largura}`);
      await clicar(botao("Desligar câmera"));
      await ate(`window.tracksProva.every(t=>t.readyState==="ended")`);
      const n = await js(`window.posesProva.length`);
      await ate(`!document.querySelector('#cao-agente')?.textContent.includes("Espelho ativo:")`);
      assert.equal(await js(`window.posesProva.length`),n);
      await clicar(botao("Usar minha câmera")); await ate(`window.tracksProva.some(t=>t.readyState==="live")`);
      await clicar(`[...document.querySelectorAll("#cao-agente button")].find(b=>/^(Cancelar|Desligar) câmera$/.test(b.getAttribute("aria-label")))`); await ate(`window.tracksProva.every(t=>t.readyState==="ended")`);
      await clicar(botao("Fechar")); await ate(`!!document.getElementById('cao-chamar')`);
      const destinos = eventos.filter(e=>e.method==="Network.requestWillBeSent" && e.params.request.method==="POST");
      assert.equal(destinos.length,0,"nenhum vídeo ou dado facial enviado: " + destinos.map(e=>new URL(e.params.request.url).origin+new URL(e.params.request.url).pathname).join(", "));
      console.log(`ok câmera real ${largura}: detector, cabeça, encerramento; poses=${poses.length}`);
    }
  });
  // Captura real WebAudio/MediaRecorder; Whisper substituído por fixture explícita de contrato.
  for (const [largura, altura, movel] of [[1280,800,false],[390,844,true]]) await navegador(async ({cdp,s,js,ate,ir,clicar,foto})=>{
    await cdp("Emulation.setDeviceMetricsOverride",{width:largura,height:altura,deviceScaleFactor:1,mobile:movel},s);
    await cdp("Page.addScriptToEvaluateOnNewDocument",{source:`
      window.micProva={pedidos:0,posts:0,tracks:[]};
      navigator.mediaDevices.getUserMedia=async o=>{
        if(o.audio!==true||o.video!==false)throw Error("somente microfone");
        window.micProva.pedidos++;
        const a=new AudioContext();await a.resume();const os=a.createOscillator(),dest=a.createMediaStreamDestination();
        os.frequency.value=440;os.connect(dest);os.start();
        for(const t of dest.stream.getTracks()){const stop=t.stop.bind(t);t.stop=()=>{stop();os.stop();void a.close();};window.micProva.tracks.push(t);}
        return dest.stream;
      };
      const fetchReal=window.fetch.bind(window);
      window.fetch=async (url,opt)=>{
        if(String(url)!=="https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/avatar/transcribe")return fetchReal(url,opt);
        window.micProva.posts++;
        const v=new DataView(await opt.body.arrayBuffer());
        if(opt.headers["X-CAO-Audio-Consent"]!=="transcribe-pt-BR"||v.getUint32(24,true)!==16000||v.getUint16(22,true)!==1)throw Error("contrato inválido");
        return Response.json({status:"review_required",transcript:"abre o currículo"});
      };
    `},s);
    await ir("/");await clicar(`document.getElementById('cao-chamar')`);await ate(pronto);
    assert.equal(await js(`window.micProva.pedidos`),0);
    await js(`document.querySelector("#cao-agente .cao-alternativa").open=true`);await clicar(botao("Gravar áudio (alternativa)"));await ate(`window.micProva.tracks.some(t=>t.readyState==="live")`);
    await espera(650);await clicar(botao("Parar gravação"));
    await ate(`!document.querySelector(".cao-mic audio").hidden && window.micProva.tracks.every(t=>t.readyState==="ended")`);
    assert.equal(await js(`window.micProva.posts`),0);
    await foto(`microfone-previa-${largura}`);
    await clicar(botao("Enviar áudio à Cloudflare e transcrever"));
    await ate(`document.querySelector("#cao-agente textarea").value==="abre o currículo"`);
    assert.equal(await js(`window.micProva.posts`),1);assert.equal(await js(`location.pathname`),"/");
    assert.ok(await js(`(() => {const r=document.querySelector("#cao-agente textarea").getBoundingClientRect(), b=[...document.querySelectorAll("#cao-agente button")].find(x=>x.textContent==="Confirmar pergunta e ouvir resposta").getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight&&b.top>=0&&b.bottom<=innerHeight;})()`),"transcrição e confirmação visíveis sem caçar controles");
    await foto(`microfone-revisar-${largura}`);
    await clicar(botao("Confirmar pergunta e ouvir resposta"));
    await ate(`location.pathname==="/cv/" && ${pronto} && /^Chegamos/.test(${fala})`,60);
    await js(`document.querySelector("#cao-agente .cao-alternativa").open=true`);await clicar(botao("Gravar áudio (alternativa)"));await ate(`window.micProva.tracks.some(t=>t.readyState==="live")`);
    await clicar(botao("Descartar"));await ate(`window.micProva.tracks.every(t=>t.readyState==="ended")`);
    assert.equal(await js(`window.micProva.posts`),0);
    console.log(`ok microfone ${largura}: captura real, WAV, consentimento, fixture ASR revisável, navegação, cancelamento`);
  });
  // Se o guia não carregar, o chat antigo volta a ter botão e nada finge sucesso.
  await navegador(async ({ cdp, s, js, ate, ir, clicar, foto }) => {
    await cdp("Network.setBlockedURLs", { urls: ["*agente/painel.js*"] }, s);
    await ir("/");
    await clicar(`document.getElementById('cao-chamar')`);
    await ate(`document.getElementById('cao-chamar')?.getAttribute('role') === 'alert'`);
    assert.equal(await js(visivel(".cao-suporte-lancador")), 1);
    await foto("falha-guia");
    console.log("ok falha do guia: chat antigo de volta");
  });
  // Sem a tela do farol, o busto segue com a lente original e a navegação continua.
  await navegador(async ({ cdp, s, js, ate, ir, clicar, pedir, foto }) => {
    await cdp("Network.setBlockedURLs", { urls: ["*agente/busto/farol.webp*"] }, s);
    await ir("/");
    await clicar(`document.getElementById('cao-chamar')`);
    await ate(`document.getElementById('cao-rosto')?.dataset.pronto === "1"`);
    assert.equal(await js(`window.__cao.estado.pictograma`), null);
    await foto("busto-sem-tela-do-farol");
    await pedir("abre o currículo");
    await ate(`location.pathname === '/cv/' && /^Chegamos/.test(${fala})`);
    console.log("ok farol fallback: lente original e navegação permanecem");
  });
  // Sem a arte do busto, a navegação continua e a página diz que ele não abriu.
  await navegador(async ({ cdp, s, js, ate, ir, clicar, pedir }) => {
    await cdp("Network.setBlockedURLs", { urls: ["*agente/busto/*.webp*"] }, s);
    await ir("/");
    await clicar(`document.getElementById('cao-chamar')`);
    await ate(`/busto do CAO não abriu/.test(document.getElementById('cao-agente')?.textContent)`);
    await pedir("abre o currículo");
    await ate(`location.pathname === '/cv/' && /^Chegamos/.test(${fala})`);
    console.log("ok sem motor: navegação continua");
  });
} finally {
  servidor.close();
}
