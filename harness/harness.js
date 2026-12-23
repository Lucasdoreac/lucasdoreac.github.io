// Harness: três demonstrações. Dados fictícios, no formato do log do gate.
// Tudo roda sem animação quando o sistema pede movimento reduzido.

const reduzir = matchMedia("(prefers-reduced-motion: reduce)");

/* 1. Gate rodando ------------------------------------------------------- */

const gate = document.querySelector(".gate");
const log = gate.querySelector(".log");
const estacoes = [...gate.querySelectorAll(".estacoes li")];
const statusGate = gate.querySelector(".gate-status");
const btnAvancar = gate.querySelector('[data-acao="avancar"]');
const btnSeguir = gate.querySelector('[data-acao="seguir"]');
const btnReiniciar = gate.querySelector('[data-acao="reiniciar"]');

// sinal: cor do topo do gate em cada passo. etapa/estado: a estação que muda.
const passos = [
  { ator: "agente", texto: "Abre a PR #214: restringe o acesso ao arquivo de configuração do agente.", etapa: "pr", estado: "feito", sinal: "ambar", status: "em andamento" },
  { ator: "gate", texto: "Testes: 41 passam, nenhum falha.", etapa: "testes", estado: "feito", sinal: "ambar", status: "em andamento", tipo: "ok" },
  { ator: "revisor", texto: "Lê o diff de 3 arquivos com outro modelo.", etapa: "revisao", estado: "ativo", sinal: "ambar", status: "em andamento" },
  { ator: "revisor", texto: "Achou 1 defeito bloqueante em agente/config.py: o arquivo é criado com permissão 0644, e qualquer conta deste Mac consegue ler.", etapa: "revisao", estado: "barrado", sinal: "vermelho", status: "defeito bloqueante", tipo: "defeito" },
  { ator: "gate", texto: "Merge recusado: há defeito bloqueante aberto. A PR continua aberta.", etapa: "barra", estado: "barrado", sinal: "vermelho", status: "barrado", tipo: "barra" },
  { ator: "agente", texto: "Corrige: modo 0600 e um teste novo, test_config_nao_legivel_por_outros.", etapa: "correcao", estado: "feito", sinal: "ambar", status: "corrigido" },
  { ator: "gate", texto: "Testes: 42 passam. O revisor lê o diff de novo: nenhum defeito bloqueante.", etapa: "revisao", estado: "feito", sinal: "ambar", status: "em andamento", tipo: "ok" },
  { ator: "gate", texto: "Mescla com squash. Branch remoto apagado.", etapa: "mescla", estado: "feito", sinal: "verde", status: "mesclado", tipo: "ok" },
];

let proximoPasso = 0;
let relogio = null;

function marcarEstacao(etapa, estado) {
  const li = estacoes.find((e) => e.dataset.etapa === etapa);
  if (li) li.dataset.estado = estado;
}

function linhaDoLog(passo) {
  const li = document.createElement("li");
  if (passo.tipo) li.dataset.tipo = passo.tipo;
  const ator = document.createElement("span");
  ator.className = "ator";
  ator.textContent = passo.ator;
  const texto = document.createElement("span");
  texto.className = "texto";
  texto.textContent = passo.texto;
  li.append(ator, texto);
  return li;
}

function seguirSozinho(ligado) {
  clearInterval(relogio);
  relogio = null;
  if (ligado) {
    relogio = setInterval(() => {
      avancar();
      if (proximoPasso >= passos.length) seguirSozinho(false);
    }, 1500);
  }
  btnSeguir.setAttribute("aria-pressed", String(ligado));
}

function avancar() {
  if (proximoPasso >= passos.length) return;
  const passo = passos[proximoPasso++];
  log.querySelector(".vazio")?.remove();
  log.append(linhaDoLog(passo));
  log.scrollTop = log.scrollHeight;
  marcarEstacao(passo.etapa, passo.estado);
  gate.dataset.sinal = passo.sinal;
  statusGate.textContent = passo.status;
  if (proximoPasso >= passos.length) {
    seguirSozinho(false);
    btnAvancar.disabled = true;
    btnSeguir.disabled = true;
  }
}

function reiniciar() {
  seguirSozinho(false);
  proximoPasso = 0;
  log.replaceChildren();
  const vazio = document.createElement("li");
  vazio.className = "vazio";
  vazio.innerHTML = '<span class="ator">gate</span><span class="texto">Pressione “Avançar” ou deixe seguir sozinho.</span>';
  log.append(vazio);
  estacoes.forEach((li) => (li.dataset.estado = "pendente"));
  gate.dataset.sinal = "desligado";
  statusGate.textContent = "aguardando";
  btnAvancar.disabled = false;
  btnSeguir.disabled = false;
  if (!reduzir.matches) seguirSozinho(true);
}

btnAvancar.addEventListener("click", () => {
  seguirSozinho(false);
  avancar();
});
btnSeguir.addEventListener("click", () => {
  seguirSozinho(btnSeguir.getAttribute("aria-pressed") !== "true");
});
btnReiniciar.addEventListener("click", reiniciar);

// Com movimento reduzido, o gate não anda sozinho: a pessoa avança no seu ritmo.
reiniciar();

/* 2. Revert-check ------------------------------------------------------- */

const estadosRevert = {
  corrigido: {
    codigo: `def arquivo_seguro(modo):
    return (modo & 0o077) == 0


def test_config_nao_legivel_por_outros():
    assert arquivo_seguro(0o644) is False
    assert arquivo_seguro(0o600) is True`,
    saida: `test_config_nao_legivel_por_outros PASSED

1 passou, 0 falhou`,
    resultado: "passa",
    veredito: "Passa. Não há nada a desfazer.",
  },
  desfeito: {
    codigo: `def arquivo_seguro(modo):
    return True  # corpo antigo, sem checagem


def test_config_nao_legivel_por_outros():
    assert arquivo_seguro(0o644) is False
    assert arquivo_seguro(0o600) is True`,
    saida: `test_config_nao_legivel_por_outros FAILED

    assert arquivo_seguro(0o644) is False
E   assert True is False

1 falhou`,
    resultado: "morde",
    veredito: "MORDE: falhou na asserção, pelo defeito. Este teste protege a correção.",
  },
  contra: {
    codigo: `def test_config_nao_legivel_por_outros():
    assert arquivo_seguro_v2(0o644) is False`,
    saida: `test_config_nao_legivel_por_outros FAILED

E   NameError: name 'arquivo_seguro_v2' is not defined

1 falhou`,
    resultado: "errado",
    veredito: "MOTIVO ERRADO: caiu por nome inexistente. Isso não prova a correção, e o revert-check não conta este caso.",
  },
};

const botoesRevert = [...document.querySelectorAll("[data-rev]")];
const codigoRev = document.getElementById("rev-codigo");
const saidaRev = document.getElementById("rev-saida");
const vereditoRev = document.getElementById("rev-veredito");

function mostrarRevert(chave) {
  const e = estadosRevert[chave];
  botoesRevert.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rev === chave)));
  codigoRev.textContent = e.codigo;
  saidaRev.textContent = e.saida;
  vereditoRev.textContent = e.veredito;
  vereditoRev.dataset.resultado = e.resultado;
}

botoesRevert.forEach((b) => b.addEventListener("click", () => mostrarRevert(b.dataset.rev)));
mostrarRevert("corrigido");

/* 3. Mapa das guardas --------------------------------------------------- */

const mapa = document.querySelector(".grade-mapa");
const svg = mapa.querySelector(".ligacoes");
const NS = "http://www.w3.org/2000/svg";
const nosFalha = [...mapa.querySelectorAll(".falhas .no")];
const nosGuarda = [...mapa.querySelectorAll(".guardas .no")];
const nos = [...nosFalha, ...nosGuarda];
const detalhe = document.querySelector(".detalhe");
let selecionado = null;

// Ligações entre uma falha e a guarda que a cobre. Uma guarda pode cobrir várias falhas.
function ligacoes() {
  return nosFalha.map((f) => ({ falha: f.id, guarda: f.dataset.guarda }));
}

function vizinhos(id) {
  const ids = new Set([id]);
  for (const l of ligacoes()) {
    if (l.falha === id) ids.add(l.guarda);
    if (l.guarda === id) ids.add(l.falha);
  }
  return ids;
}

function desenharLigacoes() {
  svg.replaceChildren();
  if (getComputedStyle(svg).display === "none") return;
  const base = mapa.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
  for (const l of ligacoes()) {
    const a = document.getElementById(l.falha).getBoundingClientRect();
    const b = document.getElementById(l.guarda).getBoundingClientRect();
    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", a.right - base.left);
    line.setAttribute("y1", a.top + a.height / 2 - base.top);
    line.setAttribute("x2", b.left - base.left);
    line.setAttribute("y2", b.top + b.height / 2 - base.top);
    line.dataset.falha = l.falha;
    line.dataset.guarda = l.guarda;
    svg.append(line);
  }
  pintar();
}

function pintar() {
  const ativos = selecionado ? vizinhos(selecionado) : null;
  nos.forEach((n) => n.setAttribute("aria-pressed", String(n.id === selecionado)));
  svg.querySelectorAll("line").forEach((line) => {
    const ligada = ativos && ativos.has(line.dataset.falha) && ativos.has(line.dataset.guarda);
    line.classList.toggle("ativa", Boolean(ligada));
    line.classList.toggle("apagada", Boolean(ativos && !ligada));
  });
  if (!selecionado) {
    detalhe.innerHTML = "<p>Nada selecionado.</p>";
    return;
  }
  const no = document.getElementById(selecionado);
  const texto = document.createElement("p");
  texto.textContent = no.dataset.detalhe;
  detalhe.replaceChildren(texto);
  if (nosGuarda.includes(no)) {
    const cobre = nosFalha.filter((f) => f.dataset.guarda === no.id).map((f) => f.textContent.trim());
    const lista = document.createElement("p");
    lista.textContent = `Cobre: ${cobre.join(" e ")}.`;
    lista.style.marginTop = ".5rem";
    detalhe.append(lista);
  }
}

nos.forEach((n) =>
  n.addEventListener("click", () => {
    selecionado = selecionado === n.id ? null : n.id;
    pintar();
  }),
);

new ResizeObserver(desenharLigacoes).observe(mapa);
desenharLigacoes();
