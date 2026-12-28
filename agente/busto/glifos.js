// Letras mecânicas do farol, cópia sem alteração de Lucasdoreac/cao, estudio/src/expressoes.js
// (commit 2feb2970e7ea). Quatro blocos por letra, em px da prancha de 1024, relativos ao centro do olho.
export const K = 24;
const CORTES_C = [37, 119, 188, 248, 320];
const JUNTA = 4; // px entre dois blocos (o C do logo tem cerca de 3 px)

const graus = Math.PI / 180;
function arco(cx, cy, r, a0, a1) {
  const p = new Float32Array(K * 2);
  for (let i = 0; i < K; i++) {
    const a = (a0 + (a1 - a0) * i / (K - 1)) * graus;
    p[i * 2] = cx + r * Math.cos(a); p[i * 2 + 1] = cy + r * Math.sin(a);
  }
  return p;
}
function reta(x0, y0, x1, y1) {
  const p = new Float32Array(K * 2);
  for (let i = 0; i < K; i++) { const s = i / (K - 1); p[i * 2] = x0 + (x1 - x0) * s; p[i * 2 + 1] = y0 + (y1 - y0) * s; }
  return p;
}
/** Uma reta partida em n blocos com junta entre eles. */
function retaEmBlocos(x0, y0, x1, y1, n) {
  const L = Math.hypot(x1 - x0, y1 - y0), passo = (L - (n - 1) * JUNTA) / n;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  return Array.from({ length: n }, (_, i) => {
    const a = i * (passo + JUNTA), b = a + passo;
    return reta(x0 + ux * a, y0 + uy * a, x0 + ux * b, y0 + uy * b);
  });
}
/** Um arco partido em n blocos iguais, com a junta medida em px no raio do meio. */
function arcoEmBlocos(cx, cy, r, a0, a1, n) {
  const junta = JUNTA / r / graus, passo = (a1 - a0 - (n - 1) * junta) / n;
  return Array.from({ length: n }, (_, i) => arco(cx, cy, r, a0 + i * (passo + junta), a0 + i * (passo + junta) + passo));
}

// Letras em px, relativas ao centro do olho, com y para baixo (como a prancha).
// largura = espessura do bloco em px. O C do logo mede 32 px (raios 46 a 78).
export const LETRAS = {
  C: { largura: 32, blocos: CORTES_C.slice(1).map((fim, i) => arco(0, 0, 62, CORTES_C[i] + (i ? 1.4 : 0), fim - (i < 3 ? 1.4 : 0))) },
  c: { largura: 24, blocos: arcoEmBlocos(6, 12, 40, 48, 312, 4) },
  o: { largura: 22, blocos: arcoEmBlocos(0, 16, 34, 45, 405, 4) },
  O: { largura: 30, blocos: arcoEmBlocos(0, 0, 66, 45, 405, 4) },
  u: { largura: 24, blocos: [reta(-42, -34, -42, 2), ...arcoEmBlocos(0, 4, 42, 178, 2, 2), reta(42, 2, 42, -34)] },
  '^': { largura: 26, blocos: [...retaEmBlocos(-54, 30, -2, -34, 2), ...retaEmBlocos(2, -34, 54, 30, 2)] },
  '>': { largura: 26, blocos: [...retaEmBlocos(-42, -46, 40, -2, 2), ...retaEmBlocos(40, 2, -42, 46, 2)] },
  '<': { largura: 26, blocos: [...retaEmBlocos(42, -46, -40, -2, 2), ...retaEmBlocos(-40, 2, 42, 46, 2)] },
  '¬': { largura: 26, blocos: [...retaEmBlocos(-60, -16, 60, -16, 3), reta(47, 0, 47, 34)] },
  '-': { largura: 26, blocos: retaEmBlocos(-62, 0, 62, 0, 4) },
};
