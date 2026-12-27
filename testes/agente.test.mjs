import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { criarAgente, enderecos, ORIGEM } from "../agente/ferramentas.js";

const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const titulo = (t) => ({ textContent: t, attrs: new Set(), rolou: false, setAttribute(n) { this.attrs.add(n); }, removeAttribute(n) { this.attrs.delete(n); }, scrollIntoView() { this.rolou = true; } });
function montar() {
  const hs = [titulo("Trabalho"), titulo("Laboratório")], loja = new Map(), idas = [];
  const documento = { querySelectorAll: (s) => (s.startsWith("main") ? hs : hs.filter((h) => h.attrs.has("data-cao-destaque"))) };
  const sessao = { getItem: (k) => loja.get(k) ?? null, setItem: (k, v) => loja.set(k, v), removeItem: (k) => loja.delete(k) };
  return { hs, loja, idas, sessao, agente: criarAgente({ dados, documento, sessao, navegar: (u) => idas.push(u) }) };
}

import { planejarRoteiro } from "../agente/planejador.js";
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

test("histórico somente opt-in, destino transitório confirmado uma vez na chegada", () => {
  const { agente, loja } = montar();
  const url = ORIGEM + "/hako-team/";
  agente.anotar({ de: "pessoa", texto: "oi" });
  assert.equal(loja.size, 0);
  agente.chamar("open_page", { url });
  assert.equal(loja.size, 1);
  assert.deepEqual(Object.keys(JSON.parse(loja.get("cao-destino-pendente"))).sort(), ["ate", "url"]);
  const semHistorico = agente.retomar(url);
  assert.equal(semHistorico.lembrando, false);
  assert.deepEqual(semHistorico.turnos, []);
  assert.equal(semHistorico.navegacao.confirmed, true);
  assert.equal(loja.size, 0);
  assert.equal(agente.retomar(url), null);
  agente.chamar("open_page", { url });
  assert.equal(agente.retomar(ORIGEM + "/").navegacao.confirmed, false);
  assert.equal(loja.size, 0);
  loja.set("cao-destino-pendente", JSON.stringify({ url, ate: Date.now() - 1 }));
  assert.equal(agente.retomar(url), null);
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


test("o artefato não inclui motor de voz nem síntese de fala", () => {
  const fontes = readdirSync("agente").filter((f) => /\.(js|css)$/.test(f)).map((f) => readFileSync("agente/" + f, "utf8")).join("\n");
  for (const proibido of [/piper/i, /voz-experimental/, /components\/voz/, /speechSynthesis/])
    assert.doesNotMatch(fontes, proibido);
  assert.equal(existsSync("components/voz"), false);
});

import { consultarIA, ENDPOINT } from "../agente/consulta.js";
const fonteIA = ORIGEM + "/hako-team/";
const respostaIA = () => ({
  status: "generated", answer: "CAO (IA) — Java 25.", sources: [{ url: fonteIA, title: "HAKO Team" }],
  message: { role: "assistant", content: "CAO (IA) — Java 25.", tool_calls: [{ id: "a", type: "function", function: { name: "search_site", arguments: '{"query":"Guardião"}' } }] },
});
const opcoesIA = { consentiu: true, permitidos: new Set([fonteIA]) };
test("IA exige consentimento, envia apenas uma pergunta e não executa ferramentas no navegador", async () => {
  let chamadas = 0;
  const buscar = async (url, req) => {
    chamadas++; assert.equal(url, ENDPOINT);
    assert.equal(req.credentials, "omit"); assert.equal(req.redirect, "error");
    assert.deepEqual(JSON.parse(req.body), { consent: true, locale: "pt-BR", messages: [{ role: "user", content: "Guardião" }] });
    return Response.json(respostaIA());
  };
  assert.match((await consultarIA("Guardião", { ...opcoesIA, consentiu: false, buscar })).fala, /Autorize/);
  assert.equal(chamadas, 0);
  const r = await consultarIA("Guardião", { ...opcoesIA, buscar });
  assert.equal(chamadas, 1); assert.equal(r.fala, respostaIA().answer);
  assert.deepEqual(r.opcoes, [{ url: fonteIA, titulo: "HAKO Team" }]);
  assert.deepEqual(r.ferramentas, ["search_site"]);
  assert.equal(r.acoes, undefined);
});
test("fontes externas, chamada de escrita, resposta incorreta e rate limit não executam ações", async () => {
  for (const adulterar of [
    d => d.sources[0].url = "https://exemplo.invalid/",
    d => d.message.tool_calls[0].function.name = "open_page",
    d => d.message.content = "outro",
    d => d.message.tool_calls = [],
  ]) {
    const d = respostaIA(); adulterar(d);
    const r = await consultarIA("Guardião", { ...opcoesIA, buscar: async () => Response.json(d) });
    assert.equal(r.opcoes.length, 0); assert.equal(r.acoes, undefined);
  }
  assert.match((await consultarIA("Guardião", { ...opcoesIA, buscar: async () => new Response(null, { status: 429 }) })).fala, /Limite temporário/);
});
test("consulta cancelada rejeita resposta tardia e limite de tamanho antes do envio", async () => {
  const c = new AbortController(); let chamadas = 0;
  const r = await consultarIA("Guardião", { ...opcoesIA, signal: c.signal, buscar: async () => { chamadas++; c.abort(); return Response.json(respostaIA()); } });
  assert.equal(chamadas, 1); assert.equal(r.fala, "Consulta cancelada."); assert.equal(r.opcoes.length, 0);
  const l = await consultarIA("x".repeat(301), { ...opcoesIA, buscar: async () => { chamadas++; return Response.json(respostaIA()); } });
  assert.match(l.fala, /300 caracteres/); assert.equal(chamadas, 1);
});

import { ligarCamera } from "../agente/camera.js";
import { paraRig } from "../agente/rosto.js";
test("espelho só usa três canais geométricos e retorna ao repouso sem rosto", () => {
  const r = paraRig([{categoryName:"jawOpen",score:1},{categoryName:"eyeBlinkLeft",score:1},{categoryName:"eyeBlinkRight",score:1},{categoryName:"smile",score:1}],{x:40,y:-20,z:2});
  assert.deepEqual(r,{boca:1,piscada:1,rx:0.3,ry:-0.45,rz:0.25});
  assert.deepEqual(paraRig([]),{boca:0,piscada:0,rx:0,ry:0,rz:0});
});
test("cancelamento durante download encerra a câmera imediatamente e fecha detector tardio", async () => {
  const c=new AbortController(); let parou=0, fechou=0, liberar;
  const video={pause(){},play:async()=>{},srcObject:null};
  const stream={getTracks:()=>[{stop(){parou++;}}]};
  const p=ligarCamera({enviar(){},signal:c.signal,midia:{getUserMedia:async()=>stream}, detector:()=>new Promise(ok=>{liberar=ok}),video,quadro(){},cancelarQuadro(){}});
  await Promise.resolve(); await Promise.resolve();
  assert.equal(typeof liberar,"function");
  c.abort(); assert.equal(parou,1);
  liberar({close(){fechou++;}});
  await assert.rejects(p,{name:"AbortError"});
  assert.equal(fechou,1); assert.equal(parou,1); assert.equal(video.srcObject,null);
});
test("cancelar a solicitação de câmera encerra um stream que chega depois", async () => {
  const c=new AbortController(); let resolver,parou=0,detetou=0;
  const p=ligarCamera({enviar(){},signal:c.signal,midia:{getUserMedia:()=>new Promise(ok=>{resolver=ok;})},detector:async()=>{detetou++;},video:{pause(){}},quadro(){},cancelarQuadro(){}});
  c.abort(); resolver({getTracks:()=>[{stop(){parou++;}}]});
  await assert.rejects(p,{name:"AbortError"});
  assert.equal(parou,1);assert.equal(detetou,0);
});


test("navegação explícita não confunde citação ou negação", async () => {
 const {pedidoDeAcao}=await import("../agente/planejador.js");
 for(const x of ["abre o currículo","CAO, me leva para o site","pode abrir o editorial","destaque a seção trabalho"]) assert.equal(pedidoDeAcao(x),true,x);
 for(const x of ["não abre o currículo","se eu disser abre o currículo","por que ele abre o currículo?","Busque Guardião e diga qual Java"]) assert.equal(pedidoDeAcao(x),false,x);
});
test("espelho converte formas em letras existentes, sem reação a piscada breve",async()=>{
 const {formaEspelho,criarEspelhoExpressao}=await import("../agente/rosto.js");
 const c=(categoryName,score)=>({categoryName,score});
 const sorriso=[c("mouthSmileLeft",.8),c("mouthSmileRight",.8)];
 const olhos=[c("eyeBlinkLeft",.9),c("eyeBlinkRight",.9)];
 assert.equal(formaEspelho(sorriso),"feliz");assert.equal(formaEspelho([]),null);
 const f=criarEspelhoExpressao();assert.equal(f(olhos,0),"neutro");
 assert.equal(f(olhos,80),"neutro");assert.equal(f(sorriso,100),"neutro");assert.equal(f(sorriso,360),"feliz");
 assert.equal(f([],400),null);
});


test("Farol mostra eventos reais e volta ao contexto quando a voz termina",async()=>{
 const {estadoDoFarol}=await import("../agente/farol.js");
 assert.equal(estadoDoFarol({contexto:"certo",voz:"falando"}),"audio");
 assert.equal(estadoDoFarol({contexto:"certo",voz:"repouso"}),"certo");
 assert.equal(estadoDoFarol({contexto:"conversa",mic:"gravando"}),"audio");
 assert.equal(estadoDoFarol({mic:"transcrevendo"}),"pensando");
 assert.equal(estadoDoFarol({voz:"baixando-modelo"}),"lendo");
 assert.equal(estadoDoFarol({contexto:"cota"}),"conversa");
});
