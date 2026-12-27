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
