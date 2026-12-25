// node --test testes/
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { passarNoCrivo, lerJson, linhaDe, cpfValido, REGRAS, RESPOSTAS } from "../vitrine/crivo.js";
import { linhasHtml, resumo } from "../vitrine/crivo-tela.js";

const texto = (id) => RESPOSTAS.find((r) => r.id === id).texto;
const passar = (t) => passarNoCrivo(t, REGRAS);
const barradas = (t) => passar(t).linhas.filter((l) => l.estado === "falha").map((l) => {
  const onde = l.trecho ? linhaDe(t, l.trecho[0]) : null;
  return [l.grupo, l.campo ?? l.regra ?? null, onde];
});

test("resposta conforme passa em todas as regras e sai com 0", () => {
  const r = passar(texto("conforme"));
  assert.equal(r.aprovado, true);
  assert.equal(r.codigo, 0);
  assert.deepEqual(r.falhas, []);
  assert.equal(resumo(r), "14 de 14 regras passaram.");
});

test("campo faltando barra só o campo que falta", () => {
  const r = passar(texto("campo"));
  assert.equal(r.aprovado, false);
  assert.equal(r.codigo, 2);
  assert.deepEqual(r.linhas.filter((l) => l.estado === "falha" && l.grupo === "obrigatorios").map((l) => l.campo), ["fonte"]);
});

test("tipo e valor errados apontam a linha do JSON", () => {
  const b = barradas(texto("tipo"));
  assert.ok(b.some(([g, c, n]) => g === "tipos" && c === "prioridade" && n === 3), JSON.stringify(b));
  assert.ok(b.some(([g, c, n]) => g === "valores_permitidos" && c === "categoria" && n === 2), JSON.stringify(b));
});

test("e-mail e CPF com pontuação são barrados na linha do resumo", () => {
  const b = barradas(texto("pessoal")).filter(([g]) => g === "bloquear_pii");
  assert.deepEqual(b.map(([, r, n]) => [r, n]), [["CPF", 5], ["e-mail", 5]]);
});

test("número de pedido com 11 dígitos não é confundido com CPF", () => {
  assert.equal(cpfValido("12345678901"), false);
  assert.equal(passar(texto("pedido")).aprovado, true);
});

test("JSON quebrado é barrado sem erro de execução", () => {
  assert.throws(() => lerJson(texto("quebrado")));
  const r = passar(texto("quebrado"));
  assert.equal(r.aprovado, false);
  assert.equal(r.linhas[0].grupo, "formato");
  assert.equal(r.linhas[0].estado, "falha");
});

test("entradas vazias, escalares, listas e enormes não derrubam a página", () => {
  for (const t of ["", "   ", "null", "3", '"texto"', "[]", "{", "{}", "[".repeat(2000), '{"a":' + "9".repeat(5000) + "}"]) {
    const r = passar(t);
    assert.equal(r.aprovado, false, t.slice(0, 20));
    assert.doesNotThrow(() => linhasHtml(r, t));
  }
});

test("o que a pessoa digita nunca vira HTML", () => {
  const t = '{"categoria": "<img src=x onerror=alert(1)>", "prioridade": 2, "fonte": "<script>"}';
  assert.doesNotMatch(linhasHtml(passar(t), t), /<img|<script/);
});

test("a tabela escrita na página é a que o módulo calcula", () => {
  const html = readFileSync("index.html", "utf8");
  assert.ok(html.includes(linhasHtml(passar(RESPOSTAS[0].texto), RESPOSTAS[0].texto)));
});
