import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarAgente, enderecos, ORIGEM } from "../agente/ferramentas.js";
import { paraRig, suavizar, misturar, REPOUSO } from "../agente/rosto.js";
import { criarGuia } from "../agente/guia.js";
import { planejarRoteiro, planejarPeloSuporte } from "../agente/planejador.js";
import { ligarCamera, angulos } from "../agente/camera.js";
import { interpretar, retornoParaModelo, ferramentasParaModelo } from "../agente/contrato.js";
import { quadroSintetico } from "./fixture-sintetica.js";

const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const titulo = (t) => ({ textContent: t, attrs: new Set(), rolou: false, setAttribute(n) { this.attrs.add(n); }, removeAttribute(n) { this.attrs.delete(n); }, scrollIntoView() { this.rolou = true; } });
function montar() {
  const hs = [titulo("Trabalho"), titulo("Laboratório")], loja = new Map(), idas = [];
  const documento = { querySelectorAll: (s) => (s.startsWith("main") ? hs : hs.filter((h) => h.attrs.has("data-cao-destaque"))) };
  const sessao = { getItem: (k) => loja.get(k) ?? null, setItem: (k, v) => loja.set(k, v), removeItem: (k) => loja.delete(k) };
  return { hs, loja, idas, sessao, agente: criarAgente({ dados, documento, sessao, navegar: (u) => idas.push(u) }) };
}

test("só a allowlist é chamável", () => {
  const { agente } = montar();
  assert.deepEqual(agente.nomes, ["search_site", "get_project_details", "list_sections", "highlight_section", "open_page"]);
  for (const nome of ["eval", "constructor", "__proto__"]) assert.ok(agente.chamar(nome, {}).error, nome);
  assert.ok(agente.chamar("search_site", "x").error);
});

test("navega só para endereço do índice, na mesma origem", () => {
  const { agente, idas } = montar();
  for (const url of ["https://exemplo.invalid/", ORIGEM + "/nao-existe/", "javascript:alert(1)", undefined]) assert.ok(agente.chamar("open_page", { url }).error);
  assert.equal(idas.length, 0);
  for (const u of enderecos(dados)) assert.equal(new URL(u).origin, ORIGEM);
  const url = agente.chamar("search_site", { query: "hako team" }).results[0].url;
  assert.deepEqual(agente.chamar("open_page", { url }), { navigating: url, confirmed: false });
  assert.deepEqual(idas, [url]);
});

test("destaque devolve o que foi marcado de verdade", () => {
  const { agente, hs } = montar();
  assert.deepEqual(agente.chamar("highlight_section", { section: "laboratorio" }), { highlighted: "Laboratório" });
  assert.ok(hs[1].attrs.has("data-cao-destaque") && hs[1].rolou);
  assert.ok(agente.chamar("highlight_section", { section: "inexistente" }).error);
});

test("sessão só existe se a pessoa pedir, e a navegação é confirmada na chegada", () => {
  const { agente, loja } = montar();
  const url = ORIGEM + "/hako-team/";
  agente.anotar({ de: "pessoa", texto: "oi" });
  agente.chamar("open_page", { url });
  assert.equal(loja.size, 0);
  agente.lembrarNestaAba(true);
  agente.anotar({ de: "pessoa", texto: "oi" });
  agente.chamar("open_page", { url });
  const r = agente.retomar(url);
  assert.equal(r.turnos.length, 1);
  assert.equal(r.navegacao.confirmed, true);
  assert.equal(agente.retomar(url).navegacao, undefined);
  agente.lembrarNestaAba(false);
  assert.equal(loja.size, 0);
});

test("rosto sintético move só o previsto e respeita os limites", () => {
  const b = (o) => Object.entries(o).map(([categoryName, score]) => ({ categoryName, score }));
  assert.deepEqual(paraRig([]), REPOUSO);
  assert.equal(paraRig(b({ jawOpen: 1 })).boca, 1);
  assert.equal(paraRig(b({ eyeBlinkLeft: 1, eyeBlinkRight: 1 })).piscada, 1);
  assert.deepEqual(paraRig(b({ eyeLookUpLeft: 1 })), REPOUSO);
  assert.deepEqual(paraRig(b({ mouthSmileLeft: 1, browDownLeft: 1 })), REPOUSO);
  assert.equal(paraRig(b({ jawOpen: 0 }), { y: 9 }).ry, 0.45);
  const meio = suavizar(REPOUSO, paraRig(b({ jawOpen: 1 })), 0.08);
  assert.ok(meio.boca > 0.5 && meio.boca < 0.7);
});

test("guia atravessa a navegação e só continua na página certa", () => {
  const passos = [{ nome: "search_site", args: { query: "hako team" } }, { nome: "open_page", args: { url: ORIGEM + "/hako-team/" } }, { nome: "highlight_section", args: { section: "Trabalho" } }];
  const { agente, sessao, idas, loja } = montar();
  const guia = criarGuia({ agente, sessao });
  assert.equal(guia.iniciar(passos).parou, "navegando");
  assert.deepEqual(idas, [ORIGEM + "/hako-team/"]);
  assert.equal(guia.retomar(ORIGEM + "/hako-team/").parou, "fim");
  assert.equal(guia.retomar(ORIGEM + "/hako-team/"), null);
  guia.iniciar(passos);
  assert.equal(guia.retomar(ORIGEM + "/cv/").parou, "outra página");
  guia.parar();
  assert.equal(loja.size, 0);
});

test("fixture sintética fica dentro dos limites e se identifica", () => {
  for (let t = 0; t < 6; t += 0.05) {
    const q = quadroSintetico(t);
    assert.equal(q.fonte, "sintetica");
    assert.ok(q.boca >= 0 && q.boca <= 1 && Math.abs(q.ry) <= 0.45 && Math.abs(q.rx) <= 0.3);
  }
});

test("roteiro de teste só propõe ações da allowlist, com argumentos que passam", () => {
  const { agente, idas } = montar();
  const p = planejarRoteiro("abre o escudo-mcp", agente);
  assert.equal(p.acoes[0].nome, "open_page");
  assert.equal(agente.chamar(p.acoes[0].nome, p.acoes[0].args).error, undefined);
  assert.equal(idas.length, 1);
  assert.deepEqual(planejarRoteiro("destaque a seção laboratório", agente).acoes[0].args, { section: "laboratorio" });
  assert.ok(planejarRoteiro("hako team", agente).opcoes.length);
  assert.deepEqual(planejarRoteiro("xyzqw", agente).acoes, []);
});

test("sem consentimento nada é enviado; fonte do modelo vira sugestão, não ação", async () => {
  const nada = () => assert.fail("não devia chamar a rede");
  assert.deepEqual((await planejarPeloSuporte([], { consentiu: false, buscar: nada })).acoes, []);
  const buscar = async () => ({ status: 200, ok: true, json: async () => ({ status: "generated", answer: "FIXTURE", sources: [{ title: "x", url: "https://exemplo.invalid/" }] }) });
  const p = await planejarPeloSuporte([{ role: "user", content: "oi" }], { consentiu: true, buscar, endpoint: "https://exemplo.invalid/" });
  assert.deepEqual(p.acoes, []);
  assert.ok(montar().agente.chamar("open_page", { url: p.opcoes[0].url }).error);
});

test("câmera falsa: envia só controles do rig e desligar solta a câmera", async () => {
  let parou = 0, fila = [];
  const midia = { getUserMedia: async (o) => { assert.equal(o.audio, false); return { getTracks: () => [{ stop: () => parou++ }] }; } };
  let fechados = 0;
  const detector = async () => ({ detectForVideo: () => ({ faceBlendshapes: [{ categories: [{ categoryName: "jawOpen", score: 1 }] }] }), close: () => fechados++ });
  const enviados = [];
  const video = { currentTime: 1, play: async () => {} };
  const c = await ligarCamera({ enviar: (v) => enviados.push(v), midia, detector, video, quadro: (f) => fila.push(f) });
  fila.shift()();
  assert.deepEqual(Object.keys(enviados[0]).sort(), ["boca", "fonte", "piscada", "rx", "ry", "rz"]);
  c.desligar(); c.desligar();
  assert.equal(parou, 1);
  fila.shift()();
  assert.equal(enviados.length, 1);
  c.desligar();
  assert.equal(fechados, 1, "o detector é fechado uma única vez");
  await assert.rejects(ligarCamera({ enviar() {}, midia, detector: async () => { throw new Error("sem modelo"); }, video, quadro() {} }), /sem modelo/);
  assert.equal(parou, 2);
  assert.deepEqual(angulos([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), { x: 0, y: -0, z: 0 });
});

test("chamada do modelo (fixture no formato do Workers AI): valida, executa, devolve o observado e para", async () => {
  const { agente, idas } = montar();
  const chamada = (id, name, args) => ({ id, type: "function", function: { name, arguments: typeof args === "string" ? args : JSON.stringify(args) } });
  // Primeira interação: buscar.
  const um = { content: "", tool_calls: [chamada("a", "search_site", { query: "hako team" }), chamada("b", "delete_all", {}), chamada("c", "open_page", "{ruim")] };
  const p1 = interpretar(um);
  assert.deepEqual(p1.acoes.map((a) => a.nome), ["search_site"]);
  assert.deepEqual(p1.recusadas.map((r) => r.erro), ["unknown tool", "arguments are not JSON"]);
  const r1 = agente.chamar(p1.acoes[0].nome, p1.acoes[0].args);
  const volta = retornoParaModelo(um, [{ id: "a", resultado: r1 }]);
  assert.equal(volta[1].tool_call_id, "a");
  assert.ok(volta[1].content.includes("HAKO Team"));
  // Segunda interação: abrir o que a busca devolveu.
  const p2 = interpretar({ tool_calls: [chamada("d", "open_page", { url: r1.results[0].url })] });
  assert.equal(agente.chamar("open_page", p2.acoes[0].args).error, undefined);
  assert.equal(idas.length, 1);
  for (const args of [{ url: 1 }, { url: "x", extra: "y" }, {}, [], { url: "a".repeat(201) }])
    assert.equal(interpretar({ tool_calls: [chamada("e", "open_page", args)] }).acoes.length, 0, JSON.stringify(args));
  assert.equal(interpretar({ tool_calls: Array(5).fill(chamada("f", "list_sections", {})) }).acoes.length, 3);
  assert.equal(ferramentasParaModelo().length, 5);
  // Parar: o pedido ao modelo é cancelado e nada é executado.
  const parar = new AbortController();
  const buscar = (_, { signal }) => new Promise((_ok, erro) => signal.addEventListener("abort", () => erro(new Error("abortado"))));
  const pendente = planejarPeloSuporte([{ role: "user", content: "oi" }], { consentiu: true, buscar, signal: parar.signal, endpoint: "x" });
  parar.abort();
  await assert.rejects(pendente, /abortado/);
  assert.equal(idas.length, 1);
});

test("com a voz falando a mandíbula segue o áudio, não a câmera", () => {
  const camera = { fonte: "webcam", boca: 0.9, piscada: 1, ry: 0.2 };
  assert.deepEqual(misturar(camera, 0.1), { ...camera, boca: 0.1 });
  assert.deepEqual(misturar(camera, 0), { ...camera, boca: 0 });
  assert.equal(misturar(camera, null), camera);
});
