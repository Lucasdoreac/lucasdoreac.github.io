// Interações da vitrine da página inicial. Sem dependências, sem rede além deste site, sem rastreio.
// Sem este arquivo, a página inteira continua legível e navegável.
const parado = matchMedia("(prefers-reduced-motion: reduce)");
const economia = navigator.connection?.saveData === true;
const $ = (s, raiz = document) => raiz.querySelector(s);
const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

/* ---------- Abertura: a peça do CAO e os três portões do projeto escolhido ---------- */

const PROJETOS = {
  cyber: {
    portoes: [["Segredos no código", "0 achados"], ["Manifestos MCP", "0 achados"], ["Links privados", "0 achados"]],
    selo: "Aprovado", tipo: "ok", estudo: "trabalho/escudo-mcp/",
    nota: "O auditor examina o próprio código antes de examinar o dos outros.",
  },
  ai: {
    portoes: [["Contrato da resposta", "Conforme"], ["Dados pessoais", "Nenhum vazou"], ["Casos de exemplo", "2 de 2"]],
    selo: "Aprovado", tipo: "ok", estudo: "trabalho/crivo-ia/",
    nota: "A resposta da IA só segue quando cumpre o contrato e não expõe ninguém.",
  },
  tech: {
    portoes: [["Coletar diagnóstico", "Simulada"], ["Validar política", "Simulada"], ["Publicar alteração", "Sem volta"]],
    selo: "Barrado", tipo: "nao", estudo: "trabalho/trilha-controle/",
    nota: "A ação sem volta para aqui e espera uma pessoa aprovar.",
  },
};

function abertura() {
  const palco = $(".palco");
  const abas = $$(".pilar-aba");
  const portoes = $$(".crivo-portoes li");
  const selo = $(".abertura .crivo-selo");
  const nota = $("#crivo-nota");
  const estudo = $("#bancada-estudo");
  const pausa = $("#pausa-bancada");
  const chaves = Object.keys(PROJETOS);
  let atual = 0;
  let pausado = parado.matches;
  let visivel = true;
  let relogio;

  function mostrar(indice, animar) {
    atual = indice;
    const chave = chaves[indice];
    const p = PROJETOS[chave];
    portoes.forEach((li, i) => {
      li.children[0].textContent = p.portoes[i][0];
      li.children[1].textContent = p.portoes[i][1];
      li.dataset.barra = String(p.tipo === "nao" && i === portoes.length - 1);
    });
    selo.textContent = p.selo;
    selo.dataset.selo = p.tipo;
    nota.textContent = p.nota;
    estudo.href = p.estudo;
    for (const a of abas) a.setAttribute("aria-pressed", String(a.dataset.pilar === chave));
    for (const peca of $$(".peca", palco)) {
      const ativa = peca.dataset.pilar === chave;
      peca.dataset.ativa = String(ativa);
      peca.setAttribute("aria-hidden", String(!ativa));
      const img = $("img", peca);
      if (ativa && img.loading === "lazy") img.loading = "eager";
      const video = $("video", peca);
      video.pause();
      if (!ativa || !animar || parado.matches) { video.hidden = true; continue; }
      if (economia) continue;
      // A foto da peça aberta fica embaixo; o vídeo só aparece quando já está tocando.
      if (!video.src) video.src = video.dataset.src;
      video.currentTime = 0;
      video.onplaying = () => { video.hidden = false; };
      video.play().catch(() => { video.hidden = true; });
    }
    if (!animar || parado.matches) return;
    portoes.forEach((li, i) => li.animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
      { duration: 320, delay: i * 260, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
    selo.animate(
      [{ opacity: 0, transform: "rotate(-9deg) scale(1.7)" }, { opacity: 1, transform: "rotate(-4deg) scale(1)" }],
      { duration: 240, delay: 860, easing: "cubic-bezier(.3,0,.2,1)", fill: "backwards" });
  }

  function agendar() {
    clearInterval(relogio);
    if (!pausado && visivel) relogio = setInterval(() => mostrar((atual + 1) % chaves.length, true), 6000);
  }
  function pausar(valor) {
    pausado = valor;
    pausa.textContent = pausado ? "Retomar" : "Pausar";
    if (pausado) for (const v of $$("video", palco)) if (!v.hidden) v.pause();
    agendar();
  }

  for (const a of abas) a.addEventListener("click", () => { pausar(true); mostrar(chaves.indexOf(a.dataset.pilar), true); });
  pausa.addEventListener("click", () => pausar(!pausado));
  parado.addEventListener("change", () => { if (parado.matches) { pausar(true); mostrar(atual, false); } });
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; agendar(); }).observe($(".abertura"));
  // Com a página pronta, busca as outras duas fotos para a troca não mostrar o fundo vazio.
  const adiantar = () => setTimeout(() => { for (const img of $$(".peca img", palco)) img.loading = "eager"; }, 1200);
  if (!economia) document.readyState === "complete" ? adiantar() : addEventListener("load", adiantar, { once: true });
  mostrar(0, false);
  pausar(pausado);
}

/* ---------- Busca de projetos por palavra, área e tecnologia ---------- */

function buscaDeProjetos() {
  const form = $(".achar");
  const campo = $("#achar-texto");
  const pilha = $("#achar-pilha");
  const areas = $$(".achar [data-area]");
  const aviso = $(".achar output");
  const limpar = $("#achar-limpar");
  const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const secoes = $$("[data-colecao]");
  const itens = $$("[data-areas]").map((el) => ({
    el,
    secao: el.closest("[data-colecao]"),
    areas: el.dataset.areas.split("|"),
    pilha: el.dataset.pilha.split("|"),
    texto: limpo([el.textContent, el.dataset.areas, el.dataset.pilha].join(" ")),
  }));
  let area = "";

  function filtrar() {
    const palavras = limpo(campo.value).split(/\s+/).filter(Boolean);
    const ligado = Boolean(palavras.length || area || pilha.value);
    let total = 0;
    for (const i of itens) {
      const ver = (!area || i.areas.includes(area)) && (!pilha.value || i.pilha.includes(pilha.value)) && palavras.every((p) => i.texto.includes(p));
      i.el.hidden = !ver;
      total += ver;
    }
    for (const s of secoes) s.hidden = !itens.some((i) => i.secao === s && !i.el.hidden);
    for (const e of $$("[data-so-sem-busca]")) e.hidden = ligado;
    document.documentElement.toggleAttribute("data-buscando", ligado);
    for (const b of areas) b.setAttribute("aria-pressed", String(b.dataset.area === area));
    limpar.hidden = !ligado;
    aviso.textContent = total === 0 ? "Nenhum projeto com esses filtros." : total === 1 ? "1 projeto" : `${total} projetos`;
    const url = new URL(location.href);
    for (const [nome, valor] of [["q", campo.value.trim()], ["area", area], ["pilha", pilha.value]]) valor ? url.searchParams.set(nome, valor) : url.searchParams.delete(nome);
    history.replaceState(history.state, "", url);
  }
  // Reorganizar a grade com continuidade, quando o navegador sabe e a pessoa não pediu menos movimento.
  const aplicar = () => {
    if (!document.startViewTransition || parado.matches) return filtrar();
    const t = document.startViewTransition(filtrar);
    t.ready.catch(() => {}); // transição interrompida: a grade já mudou, só não há animação
    t.finished.catch(() => {});
  };

  const inicio = new URLSearchParams(location.search);
  campo.value = inicio.get("q") ?? "";
  if ([...pilha.options].some((o) => o.value === inicio.get("pilha"))) pilha.value = inicio.get("pilha");
  if (areas.some((b) => b.dataset.area === inicio.get("area"))) area = inicio.get("area");

  campo.addEventListener("input", filtrar);
  pilha.addEventListener("change", aplicar);
  for (const b of areas) b.addEventListener("click", () => { area = b.dataset.area === area ? "" : b.dataset.area; aplicar(); });
  limpar.addEventListener("click", () => { campo.value = ""; pilha.value = ""; area = ""; aplicar(); campo.focus(); });
  form.addEventListener("submit", (e) => e.preventDefault());
  // Um link do menu para uma seção escondida pela busca desfaz a busca antes de rolar.
  addEventListener("click", (e) => {
    const alvo = e.target.closest?.('a[href^="#"]')?.hash;
    if (alvo && alvo.length > 1 && $(alvo)?.closest("[hidden]")) { campo.value = ""; pilha.value = ""; area = ""; filtrar(); }
  }, true);
  filtrar();
}

/* ---------- Crivo: regra, teste e evidência calculados no navegador ---------- */

async function crivoAoVivo(raiz) {
  const [{ passarNoCrivo, REGRAS, RESPOSTAS, linhaDe }, { linhasHtml, resumo }] = await Promise.all([import("./crivo.js"), import("./crivo-tela.js")]);
  const campo = $("textarea", raiz);
  const corpo = $("tbody", raiz);
  const selo = $(".crivo-selo", raiz);
  const saida = $("output", raiz);
  const exemplos = $$("[data-resposta]", raiz);
  let antes = $$("tr", corpo).map((tr) => tr.dataset.estado);
  let espera;

  const marcar = (posicao) => {
    if (posicao === undefined) return campo.style.removeProperty("--marcada");
    const n = linhaDe(campo.value, posicao) - 1;
    campo.style.setProperty("--marcada", n);
    const altura = parseFloat(getComputedStyle(campo).lineHeight);
    if (n * altura < campo.scrollTop || (n + 2) * altura > campo.scrollTop + campo.clientHeight) campo.scrollTop = Math.max(0, (n - 2) * altura);
  };

  function passar() {
    const r = passarNoCrivo(campo.value, REGRAS);
    corpo.innerHTML = linhasHtml(r, campo.value, true);
    selo.textContent = r.aprovado ? "Aprovado" : "Barrado";
    selo.dataset.selo = r.aprovado ? "ok" : "nao";
    saida.textContent = `Código de saída ${r.codigo}. ${resumo(r)}`;
    marcar(r.linhas.find((l) => l.estado === "falha" && l.trecho)?.trecho[0]);
    for (const b of exemplos) b.setAttribute("aria-pressed", String(RESPOSTAS.find((x) => x.id === b.dataset.resposta).texto === campo.value));
    const agora = r.linhas.map((l) => l.estado);
    if (!parado.matches) $$("tr", corpo).forEach((tr, i) => {
      if (agora[i] === antes[i]) return;
      $(".teste", tr).animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 260, delay: Math.min(i, 8) * 35, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    });
    antes = agora;
  }

  campo.readOnly = false;
  campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(passar, 180); });
  for (const b of exemplos) b.addEventListener("click", () => {
    campo.value = RESPOSTAS.find((x) => x.id === b.dataset.resposta).texto;
    campo.scrollTo(0, 0);
    passar();
  });
  corpo.addEventListener("click", (e) => {
    const b = e.target.closest(".crivo-linha");
    if (!b) return;
    marcar(Number(b.dataset.inicio));
    campo.scrollIntoView({ block: "nearest", behavior: parado.matches ? "auto" : "smooth" });
  });
  passar();
}

abertura();
// Endereço já filtrado: filtra antes de mostrar. Sem filtro, a busca espera a primeira pintura.
location.search ? buscaDeProjetos() : setTimeout(buscaDeProjetos);
const aoVivo = $("#crivo-ao-vivo");
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  crivoAoVivo(aoVivo);
}, { rootMargin: "800px" }).observe(aoVivo);
