const SVG_NS = "http://www.w3.org/2000/svg";
const LENTE_CANVAS = Object.freeze({ x: 261.5, y: 249.5, r: 34, width: 512, height: 432 });
const MEIA_ABERTURA_NUCLEO = 0.018;
const MEIA_ABERTURA_VISUAL = 5 * Math.PI / 180;
const HISTORICO_TOQUE_MAX = 8;
const HISTORICO_TOQUE_MS = 1600;
const instanciasFarol = new WeakMap();
let proximaInstanciaFarol = 0;

const pontosRetangulo = (r) => [
  { x: r.left, y: r.top }, { x: r.right, y: r.top },
  { x: r.right, y: r.bottom }, { x: r.left, y: r.bottom },
];

export function intervaloRaioRetangulo(origem, direcao, alcance, r) {
  if (!(alcance >= 0)) return null;
  const vetor = { x: Math.cos(direcao), y: Math.sin(direcao) };
  let entrada = 0, saida = alcance;
  for (const [o, d, minimo, maximo] of [[origem.x, vetor.x, r.left, r.right], [origem.y, vetor.y, r.top, r.bottom]]) {
    if (Math.abs(d) < 1e-12) {
      if (o < minimo || o > maximo) return null;
      continue;
    }
    const a = (minimo - o) / d, b = (maximo - o) / d;
    entrada = Math.max(entrada, Math.min(a, b));
    saida = Math.min(saida, Math.max(a, b));
    if (saida < entrada) return null;
  }
  return [entrada, saida];
}

export function interseccionaNucleoFarol(origem, destino, meiaAbertura, r) {
  const dx = destino.x - origem.x, dy = destino.y - origem.y;
  const alcance = Math.hypot(dx, dy);
  if (!(alcance > 0) || !(meiaAbertura > 0)) return false;
  const direcao = Math.atan2(dy, dx);
  const ponta = (a) => ({ x: origem.x + Math.cos(a) * alcance, y: origem.y + Math.sin(a) * alcance });
  const cone = [origem, ponta(direcao - meiaAbertura), ponta(direcao + meiaAbertura)];
  const caixa = pontosRetangulo(r), eixos = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (let i = 0; i < cone.length; i++) {
    const a = cone[i], b = cone[(i + 1) % cone.length];
    eixos.push({ x: a.y - b.y, y: b.x - a.x });
  }
  return eixos.every((eixo) => {
    const a = cone.map((p) => p.x * eixo.x + p.y * eixo.y);
    const b = caixa.map((p) => p.x * eixo.x + p.y * eixo.y);
    return Math.max(...a) + 1e-7 >= Math.min(...b) && Math.max(...b) + 1e-7 >= Math.min(...a);
  });
}

export function raioSuporteElipseFarol(rx, ry, normal) {
  const x = Math.max(0, Number(rx) || 0), y = Math.max(0, Number(ry) || 0);
  return Math.hypot(x * normal.x, y * normal.y);
}

export function perfilOpticoFarol(escuro = false) {
  const alphaFeixe = escuro ? .065 : .06;
  return {
    tetoExpansao: escuro ? .54 : .65,
    opacidadesLongitudinais: [alphaFeixe, alphaFeixe, alphaFeixe, alphaFeixe * .95, alphaFeixe * .7, alphaFeixe * .35, 0],
    opacidadesLaterais: escuro ? [0, .10, .40, 1, .40, .10, 0] : [0, .08, .32, 1, .32, .08, 0],
    coresLongitudinais: escuro ? null : Array(7).fill("#ffef69"),
  };
}

export function comporCorFarol(baseRgb, pigmentoRgb, alpha) {
  const a = Math.max(0, Math.min(1, Number(alpha) || 0));
  return baseRgb.slice(0, 3).map((canal, i) => canal * (1 - a) + pigmentoRgb[i] * a);
}

export function distanciaRgbFarol(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function geometriaVolumeFarol(origem, destino, meiaAbertura = MEIA_ABERTURA_VISUAL, lente = { rx: 0, ry: 0 }, temaEscuro = false) {
  const dx = destino.x - origem.x, dy = destino.y - origem.y, comprimento = Math.hypot(dx, dy);
  if (!(comprimento > 0)) return null;
  const eixo = { x: dx / comprimento, y: dy / comprimento };
  const normal = { x: -eixo.y, y: eixo.x };
  const r0 = Math.max(1, raioSuporteElipseFarol(lente.rx, lente.ry, normal));
  const tetoExpansao = perfilOpticoFarol(temaEscuro).tetoExpansao * r0;
  const raioEm = (s) => r0 + Math.min(Math.tan(3 * Math.PI / 180) * s, tetoExpansao);
  const ponto = (s, sinal, folga = 0) => {
    const raio = raioEm(s) + folga;
    return { x: origem.x + eixo.x * s + normal.x * raio * sinal, y: origem.y + eixo.y * s + normal.y * raio * sinal };
  };
  const fmt = (p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  const passos = Math.max(48, Math.min(160, Math.ceil(comprimento / 12)));
  const negativo = Array.from({ length: passos + 1 }, (_, i) => ponto(comprimento * i / passos, -1, 5));
  const positivo = Array.from({ length: passos + 1 }, (_, i) => ponto(comprimento * i / passos, 1, 5)).reverse();
  const d = `M ${fmt(negativo[0])} L ${negativo.slice(1).map(fmt).join(" ")} L ${positivo.map(fmt).join(" ")} Z`;
  const a = ponto(comprimento, -1), b = ponto(comprimento, 1);
  const larguraEm = (t) => 2 * raioEm(comprimento * Math.max(0, Math.min(1, t)));
  return {
    d, origem, destino, terminal: destino, larguraBase: 2 * r0, larguraFinal: larguraEm(1),
    raioNegativoFinal: raioEm(comprimento), raioPositivoFinal: raioEm(comprimento), eixo, comprimento,
    transversal: { a, b }, terminalTransversal: { a, b }, alvoMinimo: null, alvoMaximo: null,
    fadePadding: 0, fadeStart: .86, larguraEm,
    raioNegativoEm: (t) => raioEm(comprimento * t), raioPositivoEm: (t) => raioEm(comprimento * t),
    nucleo: { abertura: MEIA_ABERTURA_NUCLEO, comprimento },
  };
}

function componentesCorFarol(cor) {
  if (Array.isArray(cor)) return cor.slice(0, 3).map((n) => Math.max(0, Math.min(255, Number(n) || 0)));
  const texto = String(cor || "").trim();
  const hex = texto.match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (hex) {
    const valor = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join("") : hex[1];
    return [0, 2, 4].map((i) => parseInt(valor.slice(i, i + 2), 16));
  }
  const srgb = texto.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (srgb) return srgb.slice(1, 4).map((n) => Number(n) * 255);
  const rgb = texto.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/i);
  return rgb ? rgb.slice(1, 4).map(Number) : null;
}

function luminanciaCorFarol(rgb) {
  const linear = rgb.map((canal) => { const s = canal / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
}

export function calcularAlphaPoolContrasteFarol(fundo, tinta, corPool, maximo = .07, contrasteMinimo = 4.5, margem = .05) {
  const base = componentesCorFarol(fundo), texto = componentesCorFarol(tinta), pool = componentesCorFarol(corPool);
  if (!base || !texto || !pool) return 0;
  const lumTexto = luminanciaCorFarol(texto);
  const razao = (alpha) => {
    const composto = base.map((canal, i) => canal * (1 - alpha) + pool[i] * alpha);
    const lumFundo = luminanciaCorFarol(composto);
    return (Math.max(lumTexto, lumFundo) + .05) / (Math.min(lumTexto, lumFundo) + .05);
  };
  if (razao(0) < contrasteMinimo) return 0;
  const limite = contrasteMinimo * (1 + margem);
  if (razao(maximo) >= limite) return maximo;
  let baixo = 0, alto = maximo;
  for (let i = 0; i < 24; i++) { const meio = (baixo + alto) / 2; if (razao(meio) >= limite) baixo = meio; else alto = meio; }
  return baixo;
}

export function estadoAtmosferaFarol({ ponteiro = null, scrollY = 0, scrollMax = 0, reduzido = false, suprimido = false, largura = 1, altura = 1 } = {}) {
  const limitado = (v, minimo, maximo) => Math.max(minimo, Math.min(maximo, v));
  const profundidade = scrollMax > 0 ? limitado(scrollY / scrollMax, 0, 1) : 0;
  if (reduzido || suprimido) return { x: 50, y: 48, profundidade: 50, pulso: 0, base: .018 };
  return {
    x: ponteiro ? limitado(ponteiro.x / Math.max(1, largura) * 100, 0, 100) : 50,
    y: ponteiro ? limitado(ponteiro.y / Math.max(1, altura) * 100, 0, 100) : 48,
    profundidade: 18 + profundidade * 64,
    pulso: ponteiro ? .055 : 0,
    base: .018 + profundidade * .012,
  };
}

export function coordenadasGradienteTransversalFarol(geometry, offset = { x: 0, y: 0 }) {
  const a = geometry.transversal.a, b = geometry.transversal.b;
  return { x1: a.x - offset.x, y1: a.y - offset.y, x2: b.x - offset.x, y2: b.y - offset.y };
}

export function criarCicloFarol({ requestFrame, cancelFrame, render, manter = () => false }) {
  let frame = 0, ativo = false, pausado = false, descartado = false;
  const agendar = () => {
    if (!descartado && ativo && !pausado && !frame) frame = requestFrame(quadro);
  };
  const quadro = (tempo) => {
    frame = 0;
    if (descartado || pausado || !ativo) return;
    render(tempo);
    if (manter()) agendar();
  };
  const cancelar = () => { if (frame) cancelFrame(frame); frame = 0; };
  return {
    setActive(valor) { ativo = Boolean(valor); if (ativo) agendar(); else cancelar(); },
    invalidate: agendar,
    setPaused(valor) { pausado = Boolean(valor); if (pausado) cancelar(); else agendar(); },
    dispose() { descartado = true; ativo = false; cancelar(); },
    get pending() { return Boolean(frame); },
  };
}

export function criarJanelaSeguimentoFarol(duracaoMs = 300) {
  const duracao = Math.max(280, Math.min(320, Number(duracaoMs) || 300));
  let fim = 0;
  return {
    estender(agora) { fim = Number(agora) + duracao; return fim; },
    limpar() { fim = 0; },
    ativa(agora) { return Number(agora) < fim; },
    get fim() { return fim; },
  };
}

export function tratarLifecyclePaginaFarol(tipo, persistido, { ciclo, escondido = false, invalidar = () => {}, dispose = () => {} } = {}) {
  if (tipo === "pagehide") {
    if (persistido) { ciclo?.setPaused(true); return "pausado"; }
    dispose(); return "descartado";
  }
  if (tipo === "pageshow" && persistido) {
    ciclo?.setPaused(escondido);
    if (!escondido) invalidar();
    return "retomado";
  }
  return "ignorado";
}

export function criarSupressaoEscapeFarol() {
  let suprimido = false;
  return {
    suprimir() { suprimido = true; },
    retomarPorHover(confiavel) { if (confiavel) suprimido = false; },
    retomarPorToqueGenuino(confiavel) { if (confiavel) suprimido = false; },
    retomarPorFoco(confiavel, modalidade) {
      if (confiavel && (modalidade === "keyboard" || modalidade === "mouse" || modalidade === "pen")) suprimido = false;
    },
    get suprimido() { return suprimido; },
  };
}

export function coordenadaSvgFarol(ponto, caixaSvg) {
  return { x: ponto.x - caixaSvg.left, y: ponto.y - caixaSvg.top };
}

export function toqueGenuinoValido(candidate, event, upCard, interativo = false) {
  return Boolean(candidate?.card && candidate.confiavel && event?.pointerType === "touch" && event.isTrusted === true && event.pointerId === candidate.pointerId && !candidate.arrastou && upCard === candidate.card && !interativo);
}

export function resolverAlvoUnicoFarol({ documento, conteudo, seletor, cards, ponto, ponteiroAtivo, pin, foco, modalidade } = {}) {
  const pertence = (card) => Boolean(card && cards?.has(card) && card.isConnected && conteudo?.contains(card));
  if (pertence(pin)) return pin;
  if (ponteiroAtivo && ponto && Number.isFinite(ponto.x) && Number.isFinite(ponto.y)) {
    const elemento = documento?.elementFromPoint?.(ponto.x, ponto.y);
    const card = elemento instanceof Element ? elemento.closest(seletor) : null;
    return pertence(card) ? card : null;
  }
  return modalidade === "keyboard" && pertence(foco) ? foco : null;
}

export function referenciaIncluidaNosRemovidosFarol(referencia, removidos) {
  return Boolean(referencia && [...(removidos || [])].some((no) => no === referencia || no.contains?.(referencia)));
}

export function criarLifecycleFarolLancador({ montar = montarFarol } = {}) {
  let serial = 0, desmontarAtual = () => {};
  return {
    async montarDepoisDe({ pronto, canvas, raiz, conteudo, documento } = {}) {
      const esta = ++serial;
      await pronto;
      if (esta !== serial || !canvas?.isConnected || !raiz?.isConnected) return false;
      const anterior = desmontarAtual;
      desmontarAtual = () => {};
      try {
        anterior();
        const desmontar = montar({ canvas, raiz, conteudo, documento });
        desmontarAtual = typeof desmontar === "function" ? desmontar : () => {};
        return true;
      } catch {
        return false;
      }
    },
    desmontar() {
      serial++;
      const desmontar = desmontarAtual;
      desmontarAtual = () => {};
      desmontar();
    },
  };
}

export function ehHomeCanonicaFarol(pathname) {
  return pathname === "/";
}

function novoElementoSvg(documento, nome, attrs = {}) {
  const no = documento.createElementNS(SVG_NS, nome);
  for (const [chave, valor] of Object.entries(attrs)) no.setAttribute(chave, String(valor));
  return no;
}

function criarCamadaSvg(documento, id) {
  const svg = novoElementoSvg(documento, "svg", { class: "cao-farol-camada", "aria-hidden": "true", preserveAspectRatio: "none" });
  const defs = novoElementoSvg(documento, "defs");
  const longoId = `${id}-longo`, transversalId = `${id}-transversal`, mascaraId = `${id}-mascara`;
  const longo = novoElementoSvg(documento, "linearGradient", { id: longoId, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  const longoStops = [[0, .04], [.56, .04], [.86, .04], [.9, .038], [.94, .028], [.97, .014], [1, 0]].map(([offset, opacity]) => {
    const stop = novoElementoSvg(documento, "stop", { offset, "stop-color": "#9f642d", "stop-opacity": opacity });
    longo.append(stop); return stop;
  });
  const transversal = novoElementoSvg(documento, "linearGradient", { id: transversalId, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  const transversalStops = [[0, 0], [.08, .096], [.2, .384], [.5, 1], [.8, .384], [.92, .096], [1, 0]].map(([offset, opacity]) => {
    const stop = novoElementoSvg(documento, "stop", { offset, "stop-color": "#fff", "stop-opacity": opacity });
    transversal.append(stop); return stop;
  });
  const mascara = novoElementoSvg(documento, "mask", { id: mascaraId, maskUnits: "userSpaceOnUse", maskContentUnits: "userSpaceOnUse", x: 0, y: 0, width: 1, height: 1 });
  const formaMascara = novoElementoSvg(documento, "path", { fill: `url(#${transversalId})` });
  mascara.append(formaMascara);
  defs.append(longo, transversal, mascara);
  const feixe = novoElementoSvg(documento, "path", { fill: `url(#${longoId})`, mask: `url(#${mascaraId})` });
  svg.append(defs, feixe);
  return { svg, feixe, longo, longoStops, transversal, transversalStops, formaMascara };
}

function decomporComprimento(valor, fallback) {
  if (!valor || valor === "none") return [0, 0];
  const partes = valor.trim().split(/\s+/);
  const ler = (s, total) => s?.endsWith("%") ? parseFloat(s) * total / 100 : parseFloat(s) || 0;
  return [ler(partes[0], fallback[0]), ler(partes[1] ?? "0px", fallback[1])];
}

function quadCanvas(canvas) {
  const width = canvas.offsetWidth || canvas.getBoundingClientRect().width;
  const height = canvas.offsetHeight || canvas.getBoundingClientRect().height;
  if (!(width > 0 && height > 0)) return null;
  const real = canvas.getBoxQuads?.({ box: "border" })?.[0];
  if (real) return [{ x: real.p1.x, y: real.p1.y }, { x: real.p2.x, y: real.p2.y }, { x: real.p3.x, y: real.p3.y }, { x: real.p4.x, y: real.p4.y }];
  const rect = canvas.getBoundingClientRect(), style = getComputedStyle(canvas);
  let matrix;
  try { matrix = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform); }
  catch { matrix = new DOMMatrixReadOnly(); }
  const origin = style.transformOrigin.split(/\s+/).map((v, i) => parseFloat(v) || (i ? height : width) / 2);
  const desloca = decomporComprimento(style.translate, [width, height]);
  const aplicar = (x, y) => ({
    x: matrix.a * (x - origin[0]) + matrix.c * (y - origin[1]) + matrix.e + origin[0] + desloca[0],
    y: matrix.b * (x - origin[0]) + matrix.d * (y - origin[1]) + matrix.f + origin[1] + desloca[1],
  });
  const locais = [aplicar(0, 0), aplicar(width, 0), aplicar(width, height), aplicar(0, height)];
  const minX = Math.min(...locais.map((p) => p.x)), minY = Math.min(...locais.map((p) => p.y));
  const baseX = rect.left - minX, baseY = rect.top - minY;
  return locais.map((p) => ({ x: p.x + baseX, y: p.y + baseY }));
}

function centroDaLente(canvas) {
  const quad = quadCanvas(canvas);
  if (!quad) return null;
  const boxW = canvas.clientWidth || LENTE_CANVAS.width, boxH = canvas.clientHeight || LENTE_CANVAS.height;
  const escala = Math.min(boxW / LENTE_CANVAS.width, boxH / LENTE_CANVAS.height);
  const desenhoW = LENTE_CANVAS.width * escala, desenhoH = LENTE_CANVAS.height * escala;
  const localX = (boxW - desenhoW) / 2 + LENTE_CANVAS.x * escala;
  const localY = (boxH - desenhoH) / 2 + LENTE_CANVAS.y * escala;
  const u = localX / (canvas.offsetWidth || boxW), v = localY / (canvas.offsetHeight || boxH);
  const ponto = { x: quad[0].x + u * (quad[1].x - quad[0].x) + v * (quad[3].x - quad[0].x), y: quad[0].y + u * (quad[1].y - quad[0].y) + v * (quad[3].y - quad[0].y) };
  const escalaX = Math.hypot(quad[1].x - quad[0].x, quad[1].y - quad[0].y) / (canvas.offsetWidth || boxW);
  const escalaY = Math.hypot(quad[3].x - quad[0].x, quad[3].y - quad[0].y) / (canvas.offsetHeight || boxH);
  return { ponto, quad, rx: LENTE_CANVAS.r * escala * escalaX, ry: LENTE_CANVAS.r * escala * escalaY };
}

function setGradientes(layer, origin, destination, offset = { x: 0, y: 0 }, geometry = null) {
  const endpoint = geometry?.terminal || destination;
  const dx = endpoint.x - origin.x, dy = endpoint.y - origin.y, length = Math.hypot(dx, dy);
  if (!(length > 0)) return;
  layer.longo.setAttribute("x1", origin.x - offset.x); layer.longo.setAttribute("y1", origin.y - offset.y);
  layer.longo.setAttribute("x2", endpoint.x - offset.x); layer.longo.setAttribute("y2", endpoint.y - offset.y);
  if (geometry?.fadeStart !== undefined) {
    const inicio = Math.max(.35, Math.min(.985, geometry.fadeStart));
    const larguraFade = 1 - inicio;
    const offsets = [0, inicio * .56, inicio, inicio + larguraFade * .28, inicio + larguraFade * .55, inicio + larguraFade * .8, 1];
    layer.longoStops.forEach((stop, i) => stop.setAttribute("offset", offsets[i]));
  }
  const cross = geometry ? coordenadasGradienteTransversalFarol(geometry, offset) : { x1: destination.x - offset.x, y1: destination.y - offset.y, x2: destination.x - offset.x, y2: destination.y - offset.y };
  layer.transversal.setAttribute("x1", cross.x1); layer.transversal.setAttribute("y1", cross.y1);
  layer.transversal.setAttribute("x2", cross.x2); layer.transversal.setAttribute("y2", cross.y2);
}

export function montarFarol({ canvas, raiz, conteudo = document.querySelector("#conteudo"), documento = document } = {}) {
  const caminho = documento?.location?.pathname ?? globalThis.location?.pathname ?? "";
  if (!ehHomeCanonicaFarol(caminho)) return () => {};
  if (!canvas?.isConnected || !raiz?.isConnected || !conteudo?.isConnected) return () => {};
  const existente = instanciasFarol.get(raiz);
  if (existente) return existente;
  const id = `cao-farol-${++proximaInstanciaFarol}`;
  const abortador = new AbortController();
  const ambiente = criarCamadaSvg(documento, `${id}-viewport`);
  const atmosfera = documento.createElement("div");
  atmosfera.className = "cao-farol-atmosfera";
  atmosfera.setAttribute("aria-hidden", "true");
  const classeConteudoExistia = conteudo.classList.contains("cao-farol-conteudo");
  const classeRaizExistia = raiz.classList.contains("cao-farol-raiz");
  const cards = new Set(), estilosOriginais = new Map();
  let pin = null, foco = null, ponteiro = null, touchCandidato = null, modalidade = "none";
  let toques = [], compatToquePendente = false, pausa = documento.hidden, destruido = false, ponteiroAtmosferico = null;
  let resizeObserver = null, mutacoes = null, desmontagem = null, ciclo = null;
  const atributoRespiracao = "data-cao-farol-respiracao-pausada";
  const respiracoesOriginais = new Map();
  const restaurarRespiracaoAlvo = (alvo, original) => {
    if (original.presente) alvo.setAttribute(atributoRespiracao, original.valor ?? "");
    else alvo.removeAttribute(atributoRespiracao);
  };
  const atualizarPausaRespiracao = (pausar) => {
    if (pausar) {
      const alvos = new Set([canvas, ...Array.from(raiz.querySelectorAll?.(".cao-busto") || [])]);
      for (const [alvo, original] of respiracoesOriginais) if (!alvos.has(alvo)) {
        restaurarRespiracaoAlvo(alvo, original); respiracoesOriginais.delete(alvo);
      }
      for (const alvo of alvos) {
        if (!alvo?.setAttribute) continue;
        if (!respiracoesOriginais.has(alvo)) respiracoesOriginais.set(alvo, {
          presente: alvo.hasAttribute(atributoRespiracao), valor: alvo.getAttribute(atributoRespiracao),
        });
        if (!alvo.hasAttribute(atributoRespiracao)) alvo.setAttribute(atributoRespiracao, "");
      }
      return;
    }
    for (const [alvo, original] of respiracoesOriginais) restaurarRespiracaoAlvo(alvo, original);
    respiracoesOriginais.clear();
  };
  try {
    conteudo.classList.add("cao-farol-conteudo");
    raiz.classList.add("cao-farol-raiz");
    conteudo.insertBefore(atmosfera, conteudo.firstChild);
    documento.body.append(ambiente.svg);
    const supressaoEscape = criarSupressaoEscapeFarol();
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
    const janelaSeguimento = criarJanelaSeguimentoFarol(300);
    const seletor = ".caminho-visitante, article.cartao, .vitrine-item";
    const pontoValido = (x, y) => Number.isFinite(x) && Number.isFinite(y);
    const referenciaCardValida = (card) => Boolean(card && cards.has(card) && card.isConnected && conteudo.contains(card));
    const guardar = (card) => {
      if (estilosOriginais.has(card)) return;
      estilosOriginais.set(card, {
        luz: card.style.getPropertyValue("--cao-farol-luz"), luzPrioridade: card.style.getPropertyPriority("--cao-farol-luz"),
        x: card.style.getPropertyValue("--cao-farol-x"), xPrioridade: card.style.getPropertyPriority("--cao-farol-x"),
        y: card.style.getPropertyValue("--cao-farol-y"), yPrioridade: card.style.getPropertyPriority("--cao-farol-y"),
        ativo: card.getAttribute("data-cao-farol-iluminado"),
      });
    };
    const limparCard = (card) => {
      const old = estilosOriginais.get(card);
      if (!old) return;
      for (const [key, value, priority] of [["--cao-farol-luz", old.luz, old.luzPrioridade], ["--cao-farol-x", old.x, old.xPrioridade], ["--cao-farol-y", old.y, old.yPrioridade]]) {
        if (value) card.style.setProperty(key, value, priority); else card.style.removeProperty(key);
      }
      if (old.ativo === null) card.removeAttribute("data-cao-farol-iluminado"); else card.setAttribute("data-cao-farol-iluminado", old.ativo);
    };
    const atualizarCards = () => {
      if (!conteudo.isConnected) return;
      const novos = new Set(conteudo.querySelectorAll(seletor));
      for (const card of cards) if (!novos.has(card)) {
        if (pin === card) pin = null;
        if (foco === card) foco = null;
        limparCard(card); cards.delete(card); estilosOriginais.delete(card); resizeObserver?.unobserve(card);
      }
      for (const card of novos) if (!cards.has(card)) { cards.add(card); guardar(card); resizeObserver?.observe(card); }
    };
    resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(() => invalidar()) : null;
    resizeObserver?.observe(canvas); resizeObserver?.observe(conteudo);
    mutacoes = typeof MutationObserver === "function" ? new MutationObserver((registros) => {
      const removidos = registros.flatMap((registro) => [...registro.removedNodes]);
      if (referenciaIncluidaNosRemovidosFarol(pin, removidos)) pin = null;
      if (referenciaIncluidaNosRemovidosFarol(foco, removidos)) foco = null;
      atualizarCards(); invalidar();
    }) : null;
    mutacoes?.observe(conteudo, { childList: true, subtree: true });
    atualizarCards();
    const paiRaiz = raiz.parentNode;
    desmontagem = typeof MutationObserver === "function" && paiRaiz ? new MutationObserver(() => {
      if (!raiz.isConnected) { dispose(); return; }
      if (!canvas.isConnected) {
        janelaSeguimento.limpar(); atualizarPausaRespiracao(false); limparIluminacao(); ciclo?.setActive(false); return;
      }
      atualizarPausaRespiracao(estaAtivo() && fonteVisivel() && !reduzido.matches);
    }) : null;
    desmontagem?.observe(paiRaiz, { childList: true });
    desmontagem?.observe(raiz, { childList: true, subtree: true });

    const agora = () => performance.now();
    const fonteVisivel = () => {
      if (pausa || documento.hidden || !canvas.isConnected || !raiz.isConnected) return false;
      const r = canvas.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
    };
    const cardDe = (alvo) => alvo instanceof Element ? alvo.closest(seletor) : null;
    const nativoInterativo = (alvo) => alvo instanceof Element && Boolean(alvo.closest("a[href],button,input,select,textarea,[contenteditable='true']"));
    const rect = (card) => { const r = card.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
    const centroCard = (card) => { const r = card.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const atualizarAtmosfera = () => {
      const estado = estadoAtmosferaFarol({
        ponteiro: ponteiroAtmosferico, scrollY: window.scrollY,
        scrollMax: Math.max(0, documento.documentElement.scrollHeight - window.innerHeight),
        reduzido: reduzido.matches, suprimido: supressaoEscape.suprimido,
        largura: window.innerWidth, altura: window.innerHeight,
      });
      atmosfera.style.setProperty("--cao-atmosfera-x", `${estado.x.toFixed(2)}%`);
      atmosfera.style.setProperty("--cao-atmosfera-y", `${estado.y.toFixed(2)}%`);
      atmosfera.style.setProperty("--cao-atmosfera-scroll", `${estado.profundidade.toFixed(2)}%`);
      atmosfera.style.setProperty("--cao-atmosfera-pulso", estado.pulso.toFixed(3));
      atmosfera.style.setProperty("--cao-atmosfera-base", estado.base.toFixed(3));
      const topo = documento.querySelector(".topo");
      const limiteTopo = topo?.getBoundingClientRect?.().bottom ?? 0;
      ambiente.svg.style.setProperty("--cao-farol-topo-fim", `${Math.max(0, limiteTopo).toFixed(1)}px`);
    };
    const limparIluminacao = () => {
      janelaSeguimento.limpar(); atualizarPausaRespiracao(false);
      for (const card of cards) {
        card.style.removeProperty("--cao-farol-luz");
        card.removeAttribute("data-cao-farol-iluminado");
      }
      ambiente.feixe.removeAttribute("d");
      ambiente.svg.removeAttribute("data-lente"); ambiente.svg.removeAttribute("data-transversal");
      ambiente.svg.removeAttribute("data-terminal");
    };
    const renderizar = () => {
      try { renderizarInterno(); }
      catch (error) {
        janelaSeguimento.limpar(); atualizarPausaRespiracao(false);
        try { limparIluminacao(); } catch {}
        ciclo?.setActive(false);
        throw error;
      }
    };
    const renderizarInterno = () => {
      if (destruido || pausa || !canvas.isConnected || !raiz.isConnected || !conteudo.isConnected) {
        janelaSeguimento.limpar(); atualizarPausaRespiracao(false); return;
      }
      atualizarAtmosfera();
      if (!estaAtivo()) { limparIluminacao(); ciclo?.setActive(false); return; }
      atualizarPausaRespiracao(fonteVisivel() && !reduzido.matches);
      const lente = centroDaLente(canvas);
      if (!lente) { limparIluminacao(); return; }
      if (pin && !referenciaCardValida(pin)) pin = null;
      if (foco && !referenciaCardValida(foco)) foco = null;
      const pinAtivo = referenciaCardValida(pin);
      const focoAtivo = !pinAtivo && modalidade === "keyboard" && !ponteiro && referenciaCardValida(foco);
      const alvo = pinAtivo ? centroCard(pin) : ponteiro || (focoAtivo ? centroCard(foco) : null);
      const alvoReal = resolverAlvoUnicoFarol({ documento, conteudo, seletor, cards, ponto: ponteiro, ponteiroAtivo: Boolean(ponteiro), pin: pinAtivo ? pin : null, foco: focoAtivo ? foco : null, modalidade });
      if (!alvo) { limparIluminacao(); return; }
      const cursor = alvo;
      const escuro = documento.defaultView.matchMedia("(prefers-color-scheme: dark)").matches;
      const geometry = geometriaVolumeFarol(lente.ponto, cursor, MEIA_ABERTURA_VISUAL, { rx: lente.rx, ry: lente.ry }, escuro);
      if (!geometry) { limparIluminacao(); return; }
      ambiente.svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
      ambiente.feixe.setAttribute("d", geometry.d); ambiente.formaMascara.setAttribute("d", geometry.d);
      ambiente.formaMascara.setAttribute("fill", `url(#${ambiente.transversal.id})`);
      setGradientes(ambiente, lente.ponto, cursor, undefined, geometry);
      const perfilOptico = perfilOpticoFarol(escuro);
      ambiente.longoStops.forEach((stop, i) => stop.setAttribute("stop-opacity", perfilOptico.opacidadesLongitudinais[i]));
      ambiente.longoStops.forEach((stop, i) => {
        if (perfilOptico.coresLongitudinais) stop.style.setProperty("stop-color", perfilOptico.coresLongitudinais[i]);
        else stop.style.removeProperty("stop-color");
      });
      ambiente.transversalStops.forEach((stop, i) => stop.setAttribute("stop-opacity", perfilOptico.opacidadesLaterais[i]));
      ambiente.svg.setAttribute("data-lente", `${lente.ponto.x.toFixed(2)},${lente.ponto.y.toFixed(2)},${lente.rx.toFixed(2)},${lente.ry.toFixed(2)}`);
      ambiente.svg.setAttribute("data-transversal", `${geometry.transversal.a.x.toFixed(2)},${geometry.transversal.a.y.toFixed(2)},${geometry.transversal.b.x.toFixed(2)},${geometry.transversal.b.y.toFixed(2)}`);
      ambiente.svg.setAttribute("data-terminal", `${geometry.terminal.x.toFixed(2)},${geometry.terminal.y.toFixed(2)},${geometry.fadeStart.toFixed(4)}`);
      ambiente.svg.querySelector("mask").setAttribute("width", window.innerWidth);
      ambiente.svg.querySelector("mask").setAttribute("height", window.innerHeight);
      for (const card of cards) {
        if (card !== alvoReal) { card.style.removeProperty("--cao-farol-luz"); card.removeAttribute("data-cao-farol-iluminado"); continue; }
        const r = rect(card);
        const ancora = pinAtivo || focoAtivo ? centroCard(card) : ponteiro;
        const localX = Math.max(0, Math.min(100, (ancora.x - r.left) / Math.max(1, r.right - r.left) * 100));
        const localY = Math.max(0, Math.min(100, (ancora.y - r.top) / Math.max(1, r.bottom - r.top) * 100));
        const computed = documento.defaultView.getComputedStyle(card);
        const corPool = escuro ? "#ffc56d" : "#9f642d";
        const alpha = calcularAlphaPoolContrasteFarol(computed.backgroundColor, computed.color, corPool, escuro ? .07 : .04, 4.5, .05);
        card.style.setProperty("--cao-farol-luz", alpha.toFixed(4));
        card.style.setProperty("--cao-farol-x", `${localX.toFixed(1)}%`); card.style.setProperty("--cao-farol-y", `${localY.toFixed(1)}%`);
        card.setAttribute("data-cao-farol-iluminado", "true");
      }
    };
    ciclo = criarCicloFarol({
      requestFrame: (fn) => requestAnimationFrame(fn), cancelFrame: (n) => cancelAnimationFrame(n), render: renderizar,
      manter: () => janelaSeguimento.ativa(agora()) && !pausa && !reduzido.matches && estaAtivo() && fonteVisivel(),
    });
    const estaAtivo = () => !supressaoEscape.suprimido && Boolean(ponteiro || referenciaCardValida(pin) || (modalidade === "keyboard" && referenciaCardValida(foco)));
    function invalidar(entradaGenuina = false) {
      const ativa = estaAtivo(), visivel = ativa && fonteVisivel() && !reduzido.matches;
      if (entradaGenuina && visivel) janelaSeguimento.estender(agora());
      else if (!visivel) janelaSeguimento.limpar();
      atualizarPausaRespiracao(visivel);
      ciclo.setActive(true); ciclo.invalidate();
    }
    const rememberTouch = (event) => {
      const time = agora();
      toques = toques.filter((t) => time - t.t <= HISTORICO_TOQUE_MS);
      if (event.isTrusted !== false && pontoValido(event.clientX, event.clientY)) toques = [...toques, { x: event.clientX, y: event.clientY, t: time }].slice(-HISTORICO_TOQUE_MAX);
    };
    const pointerMoveCompat = (event) => {
      if (event.pointerType !== "mouse") return event.pointerType === "touch";
      if (typeof event.sourceCapabilities?.firesTouchEvents === "boolean") return event.sourceCapabilities.firesTouchEvents;
      const time = agora(); toques = toques.filter((t) => time - t.t <= HISTORICO_TOQUE_MS);
      return toques.some((t) => Math.abs(t.x - event.clientX) <= 1 && Math.abs(t.y - event.clientY) <= 1);
    };
    const cliqueCompat = (event) => {
      if (typeof event.sourceCapabilities?.firesTouchEvents === "boolean") return event.sourceCapabilities.firesTouchEvents;
      if (event.pointerType === "touch") return true;
      const time = agora(); toques = toques.filter((t) => time - t.t <= HISTORICO_TOQUE_MS);
      return compatToquePendente && Number(event.detail) > 0 && toques.length > 0;
    };
    const sinal = { signal: abortador.signal };
    documento.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") {
        if (event.isTrusted === true && pontoValido(event.clientX, event.clientY)) ponteiroAtmosferico = { x: event.clientX, y: event.clientY };
        if (touchCandidato && event.pointerId === touchCandidato.pointerId && Math.hypot(event.clientX - touchCandidato.x, event.clientY - touchCandidato.y) > 8) touchCandidato.arrastou = true;
        invalidar(event.isTrusted === true);
        return;
      }
      if (pointerMoveCompat(event) || event.pointerType === "touch") return;
      if (event.isTrusted === true && (event.pointerType === "mouse" || event.pointerType === "pen")) {
        modalidade = event.pointerType;
        if (pontoValido(event.clientX, event.clientY)) ponteiroAtmosferico = { x: event.clientX, y: event.clientY };
      }
      if (!conteudo.contains(event.target)) { ponteiro = null; invalidar(event.isTrusted === true); return; }
      supressaoEscape.retomarPorHover(event.isTrusted);
      ponteiro = { x: event.clientX, y: event.clientY };
      invalidar(event.isTrusted === true);
    }, { ...sinal, passive: true });
    conteudo.addEventListener("pointerleave", (event) => { ponteiro = null; invalidar(event.isTrusted === true); }, sinal);
    conteudo.addEventListener("focusin", (event) => {
      if (modalidade === "touch" && compatToquePendente) return;
      supressaoEscape.retomarPorFoco(event.isTrusted, modalidade);
      const candidato = cardDe(event.target);
      foco = referenciaCardValida(candidato) ? candidato : null;
      invalidar(event.isTrusted === true);
    }, sinal);
    conteudo.addEventListener("focusout", (event) => {
      if (!conteudo.contains(event.relatedTarget)) { foco = null; invalidar(event.isTrusted === true); }
    }, sinal);
    conteudo.addEventListener("click", (event) => {
      if (cliqueCompat(event)) { compatToquePendente = false; return; }
      if (event.sourceCapabilities?.firesTouchEvents === false) compatToquePendente = false;
      const card = cardDe(event.target);
      if (!card || nativoInterativo(event.target)) { if (!card) { pin = null; invalidar(event.isTrusted === true); } return; }
      const selection = documento.getSelection?.();
      if (selection && !selection.isCollapsed) return;
      if (!referenciaCardValida(card)) { pin = null; invalidar(event.isTrusted === true); return; }
      pin = pin === card ? null : card;
      invalidar(event.isTrusted === true);
    }, sinal);
    documento.addEventListener("pointerdown", (event) => {
      const target = event.target;
      if (event.pointerType === "touch") {
        if (event.isTrusted === true && pontoValido(event.clientX, event.clientY)) ponteiroAtmosferico = { x: event.clientX, y: event.clientY };
        modalidade = "touch"; rememberTouch(event); compatToquePendente = true;
        const candidato = conteudo.contains(target) ? cardDe(target) : null;
        const card = referenciaCardValida(candidato) ? candidato : null;
        touchCandidato = card ? { card, pointerId: event.pointerId, x: event.clientX, y: event.clientY, confiavel: event.isTrusted === true, arrastou: false } : null;
        if (!touchCandidato) { pin = null; ponteiro = null; }
        invalidar(event.isTrusted === true);
        return;
      }
      if ((event.pointerType === "mouse" || event.pointerType === "pen") && event.sourceCapabilities?.firesTouchEvents !== true) {
        if (event.isTrusted === true) {
          modalidade = event.pointerType;
          if (pontoValido(event.clientX, event.clientY)) ponteiroAtmosferico = { x: event.clientX, y: event.clientY };
        }
        toques = []; compatToquePendente = false; touchCandidato = null;
      }
      if (!conteudo.contains(target) && !raiz.contains(target)) { pin = null; ponteiro = null; invalidar(event.isTrusted === true); }
    }, { ...sinal, capture: true, passive: true });
    documento.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "touch" || !touchCandidato) return;
      if (event.isTrusted === true && pontoValido(event.clientX, event.clientY)) ponteiroAtmosferico = { x: event.clientX, y: event.clientY };
      const upCard = cardDe(event.target), candidate = touchCandidato; touchCandidato = null;
      if (toqueGenuinoValido(candidate, event, upCard, nativoInterativo(event.target))) {
        pin = pin === candidate.card ? null : candidate.card;
        supressaoEscape.retomarPorToqueGenuino(true);
      }
      invalidar(event.isTrusted === true);
    }, { ...sinal, capture: true, passive: true });
    documento.addEventListener("pointercancel", () => { touchCandidato = null; }, sinal);
    documento.addEventListener("keydown", (event) => {
      modalidade = "keyboard"; ponteiro = null; toques = []; compatToquePendente = false; touchCandidato = null;
      if (event.key === "Escape") { pin = null; supressaoEscape.suprimir(); invalidar(event.isTrusted === true); }
      else invalidar(event.isTrusted === true);
    }, sinal);
    documento.addEventListener("visibilitychange", () => {
      pausa = documento.hidden; ciclo.setPaused(pausa);
      janelaSeguimento.limpar(); atualizarPausaRespiracao(false);
      if (!pausa) invalidar();
    }, sinal);
    window.addEventListener("resize", () => invalidar(), { ...sinal, passive: true });
    window.addEventListener("scroll", (event) => invalidar(event.isTrusted === true), { ...sinal, passive: true, capture: true });
    const transicaoFinal = (event) => {
      const alvo = event.target;
      if (event.propertyName === "transform" && (alvo === canvas || (alvo instanceof Element && alvo.matches(".cao-busto") && raiz.contains(alvo)))) invalidar();
    };
    raiz.addEventListener("transitionend", transicaoFinal, sinal);
    raiz.addEventListener("transitioncancel", transicaoFinal, sinal);
    window.addEventListener("pagehide", (event) => {
      pausa = Boolean(event.persisted) || documento.hidden;
      janelaSeguimento.limpar(); atualizarPausaRespiracao(false);
      tratarLifecyclePaginaFarol("pagehide", event.persisted, { ciclo, escondido: pausa, dispose });
    }, sinal);
    window.addEventListener("pageshow", (event) => {
      if (!event.persisted || destruido) return;
      pausa = documento.hidden;
      tratarLifecyclePaginaFarol("pageshow", event.persisted, { ciclo, escondido: pausa, invalidar, dispose });
    }, sinal);
    reduzido.addEventListener?.("change", () => {
      janelaSeguimento.limpar(); atualizarPausaRespiracao(false); invalidar();
    }, sinal);

    function dispose() {
      if (destruido) return;
      destruido = true; janelaSeguimento.limpar(); atualizarPausaRespiracao(false); abortador.abort(); ciclo?.dispose(); resizeObserver?.disconnect(); mutacoes?.disconnect(); desmontagem?.disconnect();
      for (const card of estilosOriginais.keys()) limparCard(card);
      estilosOriginais.clear(); cards.clear(); ambiente.svg.remove(); atmosfera.remove();
      if (!classeConteudoExistia) conteudo.classList.remove("cao-farol-conteudo");
      if (!classeRaizExistia) raiz.classList.remove("cao-farol-raiz");
      if (instanciasFarol.get(raiz) === dispose) instanciasFarol.delete(raiz);
    }
    instanciasFarol.set(raiz, dispose);
    invalidar();
    return dispose;
  } catch (error) {
    atualizarPausaRespiracao(false); abortador.abort(); ciclo?.dispose(); resizeObserver?.disconnect(); mutacoes?.disconnect(); desmontagem?.disconnect();
    for (const [card, old] of estilosOriginais) {
      try {
        for (const [key, value, priority] of [["--cao-farol-luz", old.luz, old.luzPrioridade], ["--cao-farol-x", old.x, old.xPrioridade], ["--cao-farol-y", old.y, old.yPrioridade]]) {
          if (value) card.style.setProperty(key, value, priority); else card.style.removeProperty(key);
        }
        if (old.ativo === null) card.removeAttribute("data-cao-farol-iluminado"); else card.setAttribute("data-cao-farol-iluminado", old.ativo);
      } catch {}
    }
    ambiente.svg.remove(); atmosfera.remove();
    if (!classeConteudoExistia) conteudo.classList.remove("cao-farol-conteudo");
    if (!classeRaizExistia) raiz.classList.remove("cao-farol-raiz");
    if (instanciasFarol.get(raiz)) instanciasFarol.delete(raiz);
    throw error;
  }
}
