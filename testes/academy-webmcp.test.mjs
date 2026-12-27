import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { montarItens, criarFerramentas } from "../academy/webmcp.js";

const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const rotas = JSON.parse(readFileSync("academy/paginas.js", "utf8").replace(/^const academyPaginas = /, "").replace(/;\s*$/, ""));
const itens = montarItens(dados, rotas);
const [buscar, ler] = criarFerramentas(itens, async () => 'trecho "com aspas" '.repeat(300));

test("todo item tem conteúdo neste repositório", () => {
  assert.ok(itens.length > 30);
  for (const i of itens.filter((i) => !i.rota)) {
    const c = i.url.replace("https://lucasdoreac.github.io/", "");
    assert.ok(existsSync(c.endsWith("/") ? c + "index.html" : c), i.url);
  }
});

test("busca e leitura fazem ida e volta, em trechos dentro do orçamento", async () => {
  for (const i of itens) {
    const r = buscar.execute({ query: i.titulo.slice(0, 100) });
    assert.ok(r.results.length && JSON.stringify(r).length <= 1500, i.titulo);
    const lido = await ler.execute({ url: r.results[0].url });
    assert.equal(lido.error, undefined);
    assert.ok(JSON.stringify(lido).length <= 1500);
  }
  const url = itens[0].url;
  let offset = 0, tudo = "";
  while (offset !== undefined) { const t = await ler.execute({ url, offset }); tudo += t.text; offset = t.nextOffset; }
  assert.equal(tudo, 'trecho "com aspas" '.repeat(300).trim());
});

test("entrada fora do índice ou grande demais é recusada", async () => {
  assert.ok(buscar.execute({ query: "a".repeat(101) }).error);
  assert.ok((await ler.execute({ url: "https://exemplo.invalid/" })).error);
  assert.ok((await ler.execute({ url: itens[0].url, offset: -1 })).error);
});
