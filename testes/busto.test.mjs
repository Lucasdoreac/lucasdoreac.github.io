import { test } from "node:test";
import assert from "node:assert/strict";
import { quadro, EXPRESSOES, FAROL_ESTADOS } from "../agente/busto/busto.js";

test("farol: seis pictogramas na lente, apagado sem estado e durante a piscada", () => {
  FAROL_ESTADOS.forEach((farol, i) => assert.equal(quadro({ farol }).pictograma, i));
  assert.equal(quadro({}).pictograma, null);
  assert.equal(quadro({ farol: "erro", piscada: 1 }).pictograma, null);
  assert.ok(quadro({ piscada: 1 }).luz < 0.5);
});

test("letras do motor: com letra nos dois olhos a tela apaga", () => {
  const letras = Object.fromEntries(Object.keys(EXPRESSOES).map((e) => [e, quadro({ expr: e }).esq + (quadro({ expr: e }).dir ?? "")]));
  assert.deepEqual(letras, { neutro: "C", desconfiado: "cc", sonolento: "uu", feliz: "^^", surpreso: "O", irritado: "><", cetico: "¬", pensando: "o" });
  for (const expr of Object.keys(EXPRESSOES)) assert.equal(quadro({ expr, farol: "certo" }).pictograma, EXPRESSOES[expr].dir ? null : 3);
  assert.equal(quadro({ expr: "sonolento" }).luz, 0.75);
  assert.equal(quadro({ expr: "surpreso" }).boca, 0.45);
  assert.equal(quadro({ expr: "surpreso", boca: 1 }).boca, 1);
  assert.equal(quadro({ expr: "inventado" }).luz, 1);
});
