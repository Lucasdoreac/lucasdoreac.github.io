// Busto 2.5D do CAO: a arte aprovada em camadas (base, olhos, mandíbula). Sem 3D e sem laço de quadros:
// o canvas só é redesenhado quando o estado muda; o balanço é CSS e o olhar para o cursor é uma transformação.
const LARGURA = 512, ALTURA = 432;
// Retângulo dos olhos na base e mandíbula (ver ORIGEM.txt). O aro e a lente nunca são transformados.
const OLHOS = { x: 116, y: 210, w: 184, h: 96 };
const MANDIBULA = [[165, 343], [282, 328], [294, 328], [309, 377], [154, 394], [154, 360]];
const ABERTURA = 9; // px da base com a boca toda aberta

// Índice no atlas: 1-c_o 2-c_c 3-o_o 4-u_u 5-c_traço 6-traço_traço 7-c_O maior 8-x_x 9-traço_o.
export const EXPRESSOES = { neutro: 0, feliz: 3, pensando: 1, cetico: 8, surpreso: 2, sonolento: 5, irritado: 7, desconfiado: 4 };
const PISCANDO = 5, OUVINDO = 6;

export function quadroDosOlhos({ expr = "neutro", farol = "conversa", falando = false, piscada = 0 }) {
  if (piscada > 0.5) return PISCANDO;
  if (farol === "audio" && !falando) return OUVINDO;
  if (farol === "erro") return EXPRESSOES.irritado;
  if (farol === "pensando" || farol === "lendo") return EXPRESSOES.pensando;
  if (farol === "certo") return EXPRESSOES.feliz;
  return EXPRESSOES[expr] ?? 0;
}

const carregar = (nome) => new Promise((ok, erro) => {
  const img = new Image();
  img.onload = () => ok(img); img.onerror = () => erro(new Error("arte do busto indisponível"));
  img.src = new URL(nome, import.meta.url).href;
});

export function criarBusto(canvas, { janela = window } = {}) {
  canvas.width = LARGURA; canvas.height = ALTURA;
  canvas.classList.add("cao-busto");
  const calmo = janela.matchMedia("(prefers-reduced-motion: reduce)");
  const estado = { expr: "neutro", farol: "conversa", falando: false, boca: 0, piscada: 0 };
  let artes = null, desenhado = "", desenhos = 0, piscando = 0, proxima = 0, quadroPedido = 0, mira = { x: 0, y: 0 }, cabeca = null, vivo = null;

  function desenhar() {
    if (!artes) return;
    const olhos = quadroDosOlhos({ ...estado, piscada: Math.max(estado.piscada, piscando) });
    const dy = Math.round(estado.boca * ABERTURA);
    const chave = `${olhos}/${dy}`;
    if (chave === desenhado) return;
    desenhado = chave; desenhos++;
    const c = canvas.getContext("2d"), [base, atlas] = artes;
    const contorno = (desloca) => { c.beginPath(); MANDIBULA.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y + desloca)); c.closePath(); };
    c.clearRect(0, 0, LARGURA, ALTURA);
    c.drawImage(base, 0, 0);
    c.drawImage(atlas, 0, olhos * OLHOS.h, OLHOS.w, OLHOS.h, OLHOS.x, OLHOS.y, OLHOS.w, OLHOS.h);
    if (dy > 0) {
      contorno(0); c.fillStyle = "#150c1a"; c.fill();
      c.save(); contorno(dy); c.clip(); c.drawImage(base, 0, dy); c.restore();
    }
  }

  function posar() {
    quadroPedido = 0;
    const p = cabeca ?? (calmo.matches ? { x: 0, y: 0, z: 0 } : { x: mira.x, y: mira.y, z: 0 });
    canvas.style.transform = `translate(${(p.x * 5).toFixed(2)}px, ${(p.y * 3).toFixed(2)}px) rotate(${(p.x * 1.6 + p.z * 6).toFixed(2)}deg)`;
  }
  const pedirPose = () => { quadroPedido ||= janela.requestAnimationFrame(posar); };
  const aoMover = (e) => {
    if (cabeca || calmo.matches) return;
    const r = canvas.getBoundingClientRect(), faixa = (v) => Math.max(-1, Math.min(1, v));
    mira = { x: faixa((e.clientX - r.x - r.width / 2) / 500), y: faixa((e.clientY - r.y - r.height / 2) / 500) };
    pedirPose();
  };
  janela.addEventListener("pointermove", aoMover, { passive: true });

  // Piscada ocasional em repouso: dois redesenhos a cada poucos segundos, nenhum com movimento reduzido.
  function agendarPiscada() {
    proxima = janela.setTimeout(() => {
      if (!canvas.isConnected) return api.descartar();
      if (!calmo.matches && !janela.document.hidden) {
        piscando = 1; desenhar();
        janela.setTimeout(() => { piscando = 0; desenhar(); }, 130);
      }
      agendarPiscada();
    }, 3500 + Math.random() * 3000);
  }

  const api = {
    expressoes: Object.keys(EXPRESSOES),
    get estado() { return { ...estado, quadro: quadroDosOlhos(estado), desenhos }; },
    trocar({ expr }) { if (expr in EXPRESSOES) { estado.expr = expr; desenhar(); } },
    farol(nome) { estado.farol = nome; desenhar(); },
    // Voz e espelho da câmera: a boca segue o áudio ou o rosto; piscada e cabeça, só o rosto.
    aoVivo: {
      enviar(v) {
        vivo = { ...v };
        const n = (x) => (Number.isFinite(x) ? x : 0);
        estado.falando = v.fonte === "voz";
        estado.boca = Math.max(0, Math.min(1, n(v.boca)));
        estado.piscada = n(v.piscada);
        cabeca = v.fonte === "webcam" || n(v.ry) || n(v.rx) || n(v.rz) ? { x: n(v.ry) / 0.45, y: n(v.rx) / 0.3, z: n(v.rz) } : null;
        desenhar(); pedirPose();
      },
      parar() { vivo = null; cabeca = null; estado.falando = false; estado.boca = 0; estado.piscada = 0; desenhar(); pedirPose(); },
      ler: () => vivo,
    },
    descartar() { janela.clearTimeout(proxima); janela.removeEventListener("pointermove", aoMover); },
    pronto: null,
  };

  api.pronto = Promise.all([carregar("base.webp"), carregar("olhos.webp")]).then((imgs) => {
    artes = imgs; desenhar(); canvas.dataset.pronto = "1"; agendarPiscada();
  }).catch((e) => { canvas.dataset.pronto = "erro"; api.descartar(); throw e; });
  return api;
}
