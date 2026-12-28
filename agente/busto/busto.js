// Busto 2.5D do CAO: render original (C de metal e lente sem pupila) com a boca oficial. Sem 3D e sem laço
// de quadros: o canvas só é redesenhado quando o estado muda; balanço e olhar são CSS.
import { LETRAS } from "./glifos.js";
const LARGURA = 512, ALTURA = 432;
// Metade de baixo da boca oficial, cortada na linha do meio dos dentes (ver ORIGEM.txt).
const MANDIBULA = [[157, 344], [291, 321], [295, 343], [162, 367]];
const ABERTURA = 9; // px da base com a boca toda aberta
const EMBLEMA = { x: 159, y: 128 };
// Lente no aro fixo e a tela dos pictogramas, redonda, dentro dela.
const LENTE = { x: 261.5, y: 249.5, r: 34 };
const TELA = { x: 222, y: 210, lado: 80 };

// As mesmas expressões do motor (estudio/src/expressoes.js): letra de cada olho, inclinação, lente e boca.
// dir ausente = o olho direito é a própria lente, onde passam os pictogramas do Farol.
export const EXPRESSOES = {
  neutro: { esq: "C" }, desconfiado: { esq: "c", dir: "c", cabeca: [0.03, -0.07, -0.025] },
  sonolento: { esq: "u", dir: "u", cabeca: [0.07, 0, 0.04], luz: 0.75 }, feliz: { esq: "^", dir: "^", cabeca: [-0.035, 0, -0.03], luz: 1.15 },
  surpreso: { esq: "O", cabeca: [-0.05, 0, 0], luz: 1.3, boca: 0.45 }, irritado: { esq: ">", dir: "<", cabeca: [0.06, 0, 0], luz: 1.2 },
  cetico: { esq: "¬", cabeca: [0.02, 0.05, -0.05] }, pensando: { esq: "o", cabeca: [-0.05, 0.08, 0.07] },
};
// Os dois aros na base, a inclinação da cabeça no render e a escala prancha -> base (distância entre olhos).
const OLHO_C = { x: 157.2, y: 264.7, r: 40 };
const INCLINACAO = -0.155, ESCALA = 0.461;
export const FAROL_ESTADOS = ["conversa", "pensando", "audio", "certo", "erro", "lendo"];

/** O que o canvas mostra: pictograma na lente (ou null), força da lente e abertura da boca. */
export function quadro({ expr = "neutro", farol = null, boca = 0, piscada = 0 }) {
  const e = EXPRESSOES[expr] ?? EXPRESSOES.neutro, i = FAROL_ESTADOS.indexOf(farol);
  const fechou = piscada > 0.5;
  return { esq: e.esq, dir: e.dir ?? null, pictograma: i < 0 || fechou || e.dir ? null : i, luz: fechou ? 0.2 : e.luz ?? 1, boca: Math.max(boca, e.boca ?? 0) };
}

/** Uma letra de blocos de cobre dentro de um aro redondo, na inclinação da cabeça. */
function desenharLetra(c, olho, letra) {
  const { largura, blocos } = LETRAS[letra];
  c.save();
  c.fillStyle = "#1c1030"; c.beginPath(); c.arc(olho.x, olho.y, olho.r, 0, 7); c.fill();
  c.translate(olho.x, olho.y); c.rotate(INCLINACAO); c.scale(ESCALA, ESCALA);
  c.lineCap = "butt"; c.lineJoin = "round";
  for (const bloco of blocos) {
    const traco = (cor, espessura, dy) => {
      c.strokeStyle = cor; c.lineWidth = espessura; c.beginPath();
      for (let i = 0; i < bloco.length; i += 2) c[i ? "lineTo" : "moveTo"](bloco[i], bloco[i + 1] + dy);
      c.stroke();
    };
    traco("#140b16", largura + 7, 2); traco("#8f4c2c", largura, 0); traco("#c8794a", largura * 0.6, -largura * 0.14); traco("#f0a86c", 3, -largura * 0.4);
  }
  c.restore();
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
  const estado = { expr: "neutro", farol: null, falando: false, boca: 0, piscada: 0 };
  let base = null, desenhado = "", desenhos = 0, piscando = 0, proxima = 0, abrir = 0, quadroPedido = 0, mira = { x: 0, y: 0 }, cabeca = null, vivo = null;
  let tela = null, emblema = null, lado = null, ladoPedido = false;

  // Olhar de três quartos (rosto virado para a esquerda): só em repouso, com o farol apagado.
  const deLado = () => !!lado && !calmo.matches && !cabeca && !estado.falando && estado.farol === null && estado.expr === "neutro" && mira.x < -0.5;
  const atual = () => quadro({ ...estado, piscada: Math.max(estado.piscada, piscando) });
  const pictogramaAtual = () => (tela && !deLado() ? atual().pictograma : null);

  function desenhar() {
    if (!base) return;
    const aoLado = deLado(), q = atual(), pictograma = pictogramaAtual();
    const dy = Math.round(q.boca * ABERTURA);
    const chave = aoLado ? "lado" : `${q.esq}${q.dir}/${pictograma}/${q.luz}/${dy}`;
    if (chave === desenhado) return;
    desenhado = chave; desenhos++;
    const c = canvas.getContext("2d");
    const contorno = (desloca) => { c.beginPath(); MANDIBULA.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y + desloca)); c.closePath(); };
    const lente = (cor, operacao) => { c.save(); c.globalCompositeOperation = operacao; c.fillStyle = cor; c.beginPath(); c.arc(LENTE.x, LENTE.y, LENTE.r, 0, 7); c.fill(); c.restore(); };
    c.clearRect(0, 0, LARGURA, ALTURA);
    if (aoLado) { c.drawImage(lado, 0, 0); return; }
    c.drawImage(base, 0, 0);
    if (emblema) c.drawImage(emblema, EMBLEMA.x, EMBLEMA.y);
    if (pictograma !== null) c.drawImage(tela, 0, pictograma * TELA.lado, TELA.lado, TELA.lado, TELA.x, TELA.y, TELA.lado, TELA.lado);
    // Como no motor: o C do render só dá lugar a outra letra; com letra também à direita, a lente fecha atrás dela.
    if (q.esq !== "C") desenharLetra(c, OLHO_C, q.esq);
    if (q.dir) desenharLetra(c, LENTE, q.dir);
    // A lente só muda de intensidade; o aro e a abertura continuam redondos.
    if (q.dir) { /* lente coberta pela letra */ }
    else if (q.luz < 1) lente(`rgba(12,8,14,${1 - q.luz})`, "source-over");
    else if (q.luz > 1) lente(`rgba(255,190,90,${(q.luz - 1) * 0.6})`, "lighter");
    if (dy > 0) {
      contorno(0); c.fillStyle = "#150c1a"; c.fill();
      c.save(); contorno(dy); c.clip(); c.drawImage(base, 0, dy); c.restore();
    }
  }

  function posar() {
    quadroPedido = 0;
    const [rx, ry, rz] = EXPRESSOES[estado.expr]?.cabeca ?? [0, 0, 0];
    const olhar = calmo.matches ? { x: 0, y: 0 } : mira;
    const p = cabeca ?? { x: olhar.x + ry / 0.45, y: olhar.y + rx / 0.3, z: rz };
    canvas.style.transform = `translate(${(p.x * 5).toFixed(2)}px, ${(p.y * 3).toFixed(2)}px) rotate(${(p.x * 1.6 + p.z * 6).toFixed(2)}deg)`;
  }
  const pedirPose = () => { quadroPedido ||= janela.requestAnimationFrame(posar); };
  const aoMover = (e) => {
    if (cabeca || calmo.matches) return;
    const r = canvas.getBoundingClientRect(), faixa = (v) => Math.max(-1, Math.min(1, v));
    mira = { x: faixa((e.clientX - r.x - r.width / 2) / 500), y: faixa((e.clientY - r.y - r.height / 2) / 500) };
    // O quadro de três quartos só é baixado na primeira vez que o cursor vai para o lado.
    if (mira.x < -0.5 && estado.farol === null && !ladoPedido) {
      ladoPedido = true;
      carregar("tres-quartos.webp").then((img) => { lado = img; desenhar(); }).catch(() => {});
    }
    desenhar(); pedirPose();
  };
  janela.addEventListener("pointermove", aoMover, { passive: true });

  // Piscada ocasional em repouso: dois redesenhos a cada poucos segundos, nenhum com movimento reduzido.
  function agendarPiscada() {
    proxima = janela.setTimeout(() => {
      if (!canvas.isConnected) return api.descartar();
      if (!calmo.matches && !janela.document.hidden) {
        piscando = 1; desenhar();
        abrir = janela.setTimeout(() => { piscando = 0; desenhar(); }, 130);
      }
      agendarPiscada();
    }, 3500 + Math.random() * 3000);
  }

  const api = {
    expressoes: Object.keys(EXPRESSOES),
    get estado() { return { ...estado, ...atual(), boca: estado.boca, pictograma: FAROL_ESTADOS[pictogramaAtual()] ?? null, lado: deLado(), desenhos }; },
    trocar({ expr }) { if (expr in EXPRESSOES) { estado.expr = expr; desenhar(); pedirPose(); } },
    farol(nome = null) {
      if (nome !== null && !FAROL_ESTADOS.includes(nome)) throw new Error(`estado do farol desconhecido: ${nome}`);
      estado.farol = nome; desenhar();
    },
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
    descartar() { janela.clearTimeout(proxima); janela.clearTimeout(abrir); janela.removeEventListener("pointermove", aoMover); },
    pronto: null,
  };

  // Sem a tela do farol ou a camada do emblema o busto segue com o render original.
  const opcional = (nome) => carregar(nome).catch((e) => { console.error("camada do busto desligada:", e); return null; });
  api.pronto = Promise.all([carregar("base.webp"), opcional("farol.webp"), opcional("emblema.webp")]).then(([b, farol, camada]) => {
    base = b; tela = farol; emblema = camada; desenhar(); canvas.dataset.pronto = "1"; agendarPiscada();
  }).catch((e) => { canvas.dataset.pronto = "erro"; api.descartar(); throw e; });
  return api;
}
