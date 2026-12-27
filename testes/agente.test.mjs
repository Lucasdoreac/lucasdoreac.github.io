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


test("o artefato publicado não leva voz, câmera, modelo remoto nem movimento de boca", () => {
  const fontes = readdirSync("agente").filter((f) => /\.(js|css)$/.test(f)).map((f) => readFileSync("agente/" + f, "utf8")).join("\n");
  for (const proibido of [/getUserMedia/, /piper/i, /voz-experimental/, /components\/voz/, /mediapipe/i, /api\/support/, /aoVivo/, /speechSynthesis/])
    assert.doesNotMatch(fontes, proibido);
  assert.equal(existsSync("components/voz"), false);
});
