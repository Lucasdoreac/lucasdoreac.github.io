import { test } from "node:test";
import assert from "node:assert/strict";
import { quadroDosOlhos, EXPRESSOES } from "../agente/busto/busto.js";

test("olhos: expressão em repouso, ouvindo, falando e piscada", () => {
  assert.equal(quadroDosOlhos({ expr: "feliz" }), EXPRESSOES.feliz);
  assert.equal(quadroDosOlhos({ expr: "feliz", farol: "audio" }), 6);
  assert.equal(quadroDosOlhos({ expr: "feliz", farol: "audio", falando: true }), EXPRESSOES.feliz);
  assert.equal(quadroDosOlhos({ expr: "feliz", piscada: 1 }), 5);
});

test("olhos: estados do aplicativo e nome desconhecido", () => {
  assert.equal(quadroDosOlhos({ farol: "erro" }), EXPRESSOES.irritado);
  assert.equal(quadroDosOlhos({ farol: "lendo" }), EXPRESSOES.pensando);
  assert.equal(quadroDosOlhos({ farol: "certo" }), EXPRESSOES.feliz);
  assert.equal(quadroDosOlhos({ expr: "inventado" }), 0);
});
