import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarAgente, enderecos, ORIGEM } from "../agente/ferramentas.js";
import { paraRig, suavizar, REPOUSO } from "../agente/rosto.js";
import { criarGuia } from "../agente/guia.js";
import { quadroSintetico } from "../agente/fixture-sintetica.js";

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
