import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { montarIndice, procurar, limpo } from "../busca.js";

const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const indice = montarIndice(dados);
const titulos = (q) => procurar(indice, q).map((r) => r.parte?.nome ?? r.item.titulo);

test("o índice é o mapa: todas as páginas vivas e nenhuma em preparo", () => {
  assert.equal(indice.length, dados.paginas.filter((p) => p.situacao === "viva").length);
  for (const p of dados.paginas.filter((p) => p.situacao !== "viva")) assert.ok(!indice.some((i) => i.titulo === p.titulo));
});

test("acento e caixa não mudam o resultado", () => {
  for (const [a, b] of [["segurança", "seguranca"], ["currículo", "CURRICULO"], ["impressão", "impressao"], ["mágicos", "Magicos"]]) {
    assert.deepEqual(titulos(a), titulos(b));
    assert.ok(titulos(a).length > 0, a);
  }
});

test("perguntas reais trazem a página certa em primeiro", () => {
  for (const [q, esperado] of [["taverna", /Taverna/], ["mutley", /Mutley/], ["escudo", /escudo-mcp/i], ["crivo", /crivo-ia/i], ["curriculo", /Currículo/], ["redes", /redes/i], ["tonnetz", /Tonnetz/i], ["2uni", /2UNI/i], ["mercado pago", /Mercado Pago/i]])
    assert.match(titulos(q)[0] ?? "", esperado, q);
});

test("área de atuação acha os projetos do portfólio", () => {
  assert.ok(titulos("seguranca").includes("escudo-mcp") && titulos("seguranca").includes("trilha-controle"));
  assert.equal(titulos("segurança")[0], "escudo-mcp");
  const ia = procurar(indice, "ia");
  assert.ok(ia.length > 3 && ia.length < indice.length / 2, String(ia.length));
  assert.ok(titulos("swift").includes("SOBER"));
});

test("busca por tecnologia e por categoria", () => {
  const react = dados.paginas.filter((p) => p.portfolio?.pilha.includes("React")).map((p) => p.titulo);
  for (const t of react) assert.ok(titulos("react").includes(t), t);
  const jogos = dados.categorias.find((c) => c.id === "jogos");
  assert.ok(titulos("jogos").length >= dados.paginas.filter((p) => p.categoria === jogos.id && p.situacao === "viva").length);
});

test("todas as palavras precisam combinar; vazio, símbolo e lixo não quebram", () => {
  assert.ok(titulos("minecraft fabric").length <= titulos("minecraft").length);
  for (const q of ["", "   ", "zzzqqq", "((", "a+b[", "\\"]) assert.ok(Array.isArray(titulos(q)));
  assert.equal(titulos("zzzqqq").length, 0);
});

test("todo resultado abre um endereço que o mapa já publica", () => {
  const publicos = new Set(dados.paginas.flatMap((p) => [p.url, ...(p.partes ?? []).map((s) => s.url)]));
  for (const q of ["a", "e", "o"]) for (const r of procurar(indice, q)) assert.ok(publicos.has((r.parte ?? r.item).url));
});

test("não existe segunda cópia do índice no código", () => {
  for (const f of ["busca.js", "menu.js"]) for (const p of dados.paginas) assert.ok(!limpo(readFileSync(f, "utf8")).includes(limpo(p.assunto)), `${f}: ${p.titulo}`);
});


test("kits sob o Harness são localizáveis por título e abrem o endereço exato", () => {
  for (const [query, url] of [
    ["Kits portáteis", "https://lucasdoreac.github.io/kits/"],
    ["Ajax-9B", "https://lucasdoreac.github.io/kits/ajax-inference/"],
    ["Ajax Router e notebooks", "https://lucasdoreac.github.io/kits/ajax-router-notebooks/"],
  ]) assert.ok(procurar(indice, query).some(r => r.parte?.url === url && r.item.url === "https://lucasdoreac.github.io/harness/"), query);
});
