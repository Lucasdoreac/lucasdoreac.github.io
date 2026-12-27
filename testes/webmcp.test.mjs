import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarFerramentas, registrar } from "../webmcp.js";

const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const [buscar, detalhar] = criarFerramentas(dados);

test("sem suporte no navegador nada é carregado", async () => {
  assert.deepEqual(await registrar(undefined, () => assert.fail("não devia carregar")), []);
});

test("registra só ferramentas de leitura", async () => {
  const registradas = [];
  const nomes = await registrar({ registerTool: async (f) => registradas.push(f) }, async () => dados);
  assert.deepEqual(nomes, ["search_site", "get_project_details"]);
  assert.ok(registradas.every((f) => f.annotations.readOnlyHint && f.inputSchema.type === "object"));
});

test("busca acha o projeto e o detalhe traz as provas", () => {
  const { results } = buscar.execute({ query: "hako team" });
  assert.equal(results[0].titulo, "HAKO Team");
  const d = detalhar.execute({ url: results[0].url });
  assert.ok(d.provas.some((p) => p.url.endsWith("SHA256SUMS")));
});

test("entrada inválida e página planejada não vazam", () => {
  assert.ok(buscar.execute({}).error);
  assert.ok(detalhar.execute({ url: "https://exemplo.invalid/" }).error);
  for (const p of dados.paginas.filter((p) => p.situacao !== "viva"))
    assert.ok(!buscar.execute({ query: p.titulo }).results.some((r) => r.titulo === p.titulo));
});

const vivas = dados.paginas.filter((p) => p.situacao === "viva");
const partes = vivas.flatMap((p) => p.partes ?? []);
const consultas = vivas.flatMap((p) => [p.titulo, ...(p.partes ?? []).map((s) => s.nome)]).concat(dados.categorias.map((c) => c.nome), "Estudo e simulação");

test("todo endereço devolvido pela busca é aceito pelo detalhe", () => {
  for (const query of consultas) {
    for (const r of buscar.execute({ query: query.slice(0, 100) }).results) {
      for (const url of [r.url, r.pageUrl]) assert.equal(detalhar.execute({ url }).error, undefined, `${query}: ${url}`);
      assert.equal(detalhar.execute({ url: r.pageUrl }).pageUrl, r.pageUrl);
    }
  }
});

test("cada parte do índice resolve para uma página dona", () => {
  assert.ok(partes.length > 0);
  for (const s of partes) assert.ok(detalhar.execute({ url: s.url }).pageUrl, s.url);
});

test("entrada grande é recusada e a saída cabe no orçamento", () => {
  assert.ok(buscar.execute({ query: "a".repeat(101) }).error);
  assert.ok(detalhar.execute({ url: "https://" + "a".repeat(200) }).error);
  assert.ok(detalhar.execute({ url: 1 }).error);
  for (const query of consultas) assert.ok(JSON.stringify(buscar.execute({ query: query.slice(0, 100) })).length <= 1500, query);
  for (const p of vivas) assert.ok(JSON.stringify(detalhar.execute({ url: p.url })).length <= 1500, p.url);
  for (const f of [buscar, detalhar]) {
    assert.ok(f.name.length <= 30 && f.description.length <= 500);
    for (const [nome, v] of Object.entries(f.inputSchema.properties)) assert.ok(nome.length <= 30 && v.description.length <= 150);
  }
});

test("falha no registro desfaz o que já entrou", async () => {
  let sinal;
  await assert.rejects(registrar({ registerTool: async (f, o) => { sinal = o.signal; if (f.name === "get_project_details") throw new Error("x"); } }, async () => dados));
  assert.ok(sinal.aborted);
});
