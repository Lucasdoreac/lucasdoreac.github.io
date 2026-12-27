// Espelho do rosto no rig do CAO. Entra o que o FaceLandmarker mede no próprio navegador;
// saem só mandíbula, pálpebras, cabeça e olhar. Nenhum canal de emoção ou identidade é lido.
export const CANAIS = ["jawOpen", "eyeBlinkLeft", "eyeBlinkRight", "eyeLookInLeft", "eyeLookOutLeft", "eyeLookInRight", "eyeLookOutRight",
  "eyeLookUpLeft", "eyeLookUpRight", "eyeLookDownLeft", "eyeLookDownRight"];
export const REPOUSO = { boca: 0, abertura: 1, rx: 0, ry: 0, olharX: 0, olharY: 0, rz: 0 };
const faixa = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : 0));

// blendshapes: [{categoryName, score}]; angulos: {x, y, z} da cabeça em radianos.
export function paraRig(blendshapes, angulos = {}) {
  if (!blendshapes?.length) return { ...REPOUSO };
  const v = Object.fromEntries(blendshapes.filter((c) => CANAIS.includes(c.categoryName)).map((c) => [c.categoryName, faixa(c.score, 0, 1)]));
  const m = (...n) => n.reduce((a, k) => a + (v[k] ?? 0), 0) / n.length;
  return {
    boca: faixa((m("jawOpen") - 0.05) * 1.4, 0, 1),
    abertura: 1 - faixa((m("eyeBlinkLeft", "eyeBlinkRight") - 0.15) / 0.55, 0, 1),
    // O rig gira pouco: limites para não desmontar o enquadramento.
    rx: faixa(angulos.x, -0.3, 0.3), ry: faixa(angulos.y, -0.45, 0.45), rz: faixa(angulos.z, -0.25, 0.25),
    olharX: faixa(m("eyeLookOutLeft", "eyeLookInRight") - m("eyeLookInLeft", "eyeLookOutRight"), -1, 1),
    olharY: faixa(m("eyeLookUpLeft", "eyeLookUpRight") - m("eyeLookDownLeft", "eyeLookDownRight"), -1, 1),
  };
}

// Suaviza sem depender da taxa de quadros; sem rosto, volta ao repouso.
export function suavizar(atual, alvo, dt, tempo = 0.08) {
  const k = 1 - Math.exp(-Math.max(0, dt) / tempo);
  return Object.fromEntries(Object.keys(REPOUSO).map((c) => [c, atual[c] + (alvo[c] - atual[c]) * k]));
}
