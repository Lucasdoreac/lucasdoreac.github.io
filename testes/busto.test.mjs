import { test } from "node:test";
import assert from "node:assert/strict";
import { quadroDosOlhos, pictogramaDaTela, EXPRESSOES, FAROL_ESTADOS } from "../agente/busto/busto.js";

test("olhos: expressões do motor, piscada e nome desconhecido", () => {
  assert.equal(quadroDosOlhos({ expr: "feliz" }), EXPRESSOES.feliz);
  assert.equal(quadroDosOlhos({ expr: "feliz", piscada: 1 }), 5);
  assert.equal(quadroDosOlhos({ expr: "inventado" }), 0);
});

test("farol: seis pictogramas na lente; com letra no olho direito a tela apaga", () => {
  for (const expr of ["neutro", "pensando", "surpreso", "cetico"])
    FAROL_ESTADOS.forEach((farol, i) => assert.equal(pictogramaDaTela({ quadro: EXPRESSOES[expr], farol }), i));
  for (const expr of ["desconfiado", "sonolento", "feliz", "irritado"])
    assert.equal(pictogramaDaTela({ quadro: EXPRESSOES[expr], farol: "erro" }), null);
  assert.equal(pictogramaDaTela({ quadro: 0, farol: null }), null);
});
