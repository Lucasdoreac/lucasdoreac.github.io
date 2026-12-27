// FIXTURE SINTÉTICA para provar os controles. Não é voz, fala nem câmera de ninguém.
export function quadroSintetico(t) {
  return {
    fonte: "sintetica",
    boca: Math.max(0, Math.sin(t * 2 * Math.PI * 3)) * (t % 2 < 1.4 ? 1 : 0),
    piscada: t % 3 > 2.8 ? 1 : 0,
    ry: 0.3 * Math.sin(t * 1.3), rx: 0.08 * Math.sin(t * 0.9), rz: 0,
  };
}
