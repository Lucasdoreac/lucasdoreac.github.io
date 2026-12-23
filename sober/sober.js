// Demonstração roteirizada do SOBER. Dados fictícios. Nenhuma chamada a rede.
// Cada situação para no pedido de aprovação; a pessoa decide e vê o que acontece.

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const conversa = $(".conversa");
const acoes = $(".acoes");
const botaoAprovar = $(".aprovar");
const botaoPrevia = $(".previa");
const botaoRecusar = $(".recusar");
const repetir = $(".repetir");
const passos = [...document.querySelectorAll(".passos li")];
const registros = $(".registros");
const previa = $("#previa");
const anuncio = $("#anuncio");
const modeloNome = $("#modelo");

const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
const espera = ms => new Promise(r => setTimeout(r, reduzir.matches ? 0 : ms));
const hora = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

const ROTULO = { feito: "feito", agora: "agora", espera: "esperando você", parado: "não executou", pendente: "" };

const CENARIOS = {
  reuniao: {
    pedido: "Remarca a reunião de quinta para sexta às 10h e avisa o pessoal.",
    antes: [
      ["Achei a reunião “Planejamento”, quinta às 14h, com 4 pessoas. Sexta às 10h está livre para todos."],
      ["Preparei o convite novo e um aviso por e-mail. Enviar e-mail para outras pessoas é ação de risco: posso enviar?", "risco"],
    ],
    risco: "medio",
    botoes: ["Pode enviar", "Não enviar"],
    sim: "Pode enviar.", nao: "Não envia ainda.",
    aprovou: { resposta: "Pronto: reunião movida para sexta às 10h e aviso enviado para 4 pessoas.", trilha: "Moveu “Planejamento” para sexta às 10h e enviou e-mail para 4 pessoas.", desfazivel: false },
    recusou: { resposta: "Combinado, nada foi enviado. O rascunho do aviso ficou salvo.", trilha: "Não enviou o e-mail. Rascunho salvo.", desfazivel: false },
  },
  boleto: {
    pedido: "Paga o boleto da internet, que vence amanhã.",
    antes: [
      ["Achei o boleto da Internet Vale Verde: R$ 129,90, vence amanhã. O saldo da conta cobre."],
      ["Pagar é ação de risco. Confira o valor antes de eu seguir: R$ 129,90 para Internet Vale Verde.", "risco"],
    ],
    risco: "alto",
    botoes: ["Pagar R$ 129,90", "Não pagar"],
    sim: "Pode pagar.", nao: "Não pague ainda.",
    aprovou: { resposta: "Pago. O comprovante foi salvo na pasta Contas.", trilha: "Pagou o boleto de R$ 129,90 à Internet Vale Verde.", desfazivel: false },
    recusou: { resposta: "Não paguei. O boleto continua aberto e vence amanhã.", trilha: "Recusou o pagamento de R$ 129,90. Nada foi pago.", desfazivel: false },
  },
  arquivos: {
    pedido: "Apaga as fotos duplicadas da pasta Downloads.",
    antes: [
      ["Achei 38 arquivos repetidos na pasta Downloads, somando 2,1 GB."],
      ["Apagar é ação de risco. Veja a prévia antes: os arquivos vão para a lixeira do SOBER, e dá para desfazer.", "risco"],
    ],
    risco: "alto",
    previa: true,
    sim: "Pode apagar.", nao: "Não apague ainda.",
    aprovou: {
      resposta: "Feito. Os 38 arquivos foram para a lixeira do SOBER.",
      trilha: "Moveu 38 arquivos repetidos (2,1 GB) para a lixeira.",
      desfazivel: true,
      desfeito: "Desfeito: os 38 arquivos voltaram para Downloads.",
      respostaDesfeita: "Desfeito. Os 38 arquivos voltaram para Downloads.",
    },
    recusou: { resposta: "Nada foi apagado. Os 38 arquivos continuam em Downloads.", trilha: "Não apagou os 38 arquivos repetidos.", desfazivel: false },
  },
};

const estado = { cenario: "reuniao", modelo: "Claude", ocupado: false, sessao: 0 };

function anunciar(texto) { anuncio.textContent = texto; }

function falar(quem, texto, extra = "") {
  const li = document.createElement("li");
  li.className = `msg ${quem} ${extra}`.trim();
  if (quem === "sober") {
    const autor = document.createElement("span");
    autor.className = "autor";
    autor.textContent = estado.modelo;
    li.append(autor);
  }
  li.append(texto);
  conversa.append(li);
  conversa.scrollTop = conversa.scrollHeight;
  return li;
}

async function digitar(texto, extra, sessao) {
  const d = falar("sober", "digitando…", "digitando");
  d.setAttribute("aria-hidden", "true");
  await espera(800);
  d.remove();
  if (sessao !== estado.sessao) return null;
  return falar("sober", texto, extra);
}

function marcar(indice, estadoPasso, nivel) {
  const li = passos[indice];
  li.dataset.estado = estadoPasso;
  const situacao = li.querySelector(".situacao");
  if (situacao) situacao.textContent = ROTULO[estadoPasso];
  if (nivel) {
    const badge = li.querySelector(".nivel");
    badge.dataset.nivel = nivel;
    badge.textContent = nivel === "medio" ? "médio" : nivel;
  }
}

function montarPassos(c) {
  marcar(0, "feito");
  marcar(1, "feito");
  marcar(2, "feito", c.risco);
  marcar(3, "espera");
  marcar(4, "pendente");
  marcar(5, "pendente");
}

function mostrarAcoes(c) {
  const comPrevia = Boolean(c.previa);
  botaoAprovar.hidden = comPrevia;
  botaoPrevia.hidden = !comPrevia;
  if (!comPrevia) botaoAprovar.textContent = c.botoes[0];
  botaoRecusar.textContent = comPrevia ? "Não apagar" : c.botoes[1];
  acoes.hidden = false;
}

// Monta a situação no ponto da decisão, sem animação: a primeira coisa que a pessoa vê é o pedido de aprovação.
function montar(id) {
  const c = CENARIOS[id];
  estado.cenario = id;
  estado.ocupado = false;
  estado.sessao += 1;
  conversa.replaceChildren();
  falar("voce", c.pedido);
  for (const [texto, extra] of c.antes) falar("sober", texto, extra);
  montarPassos(c);
  mostrarAcoes(c);
  repetir.hidden = true;
  anunciar(`Situação: ${c.pedido} A demonstração espera sua aprovação.`);
}

function registrar(texto, desfazivel, cenario, textoDesfeito) {
  const vazio = registros.querySelector(".vazio");
  if (vazio) vazio.remove();
  const li = document.createElement("li");
  const t = document.createElement("time");
  t.dateTime = new Date().toISOString();
  t.textContent = hora();
  const corpo = document.createElement("span");
  corpo.className = "corpo";
  corpo.textContent = texto;
  li.append(t, corpo);
  if (desfazivel) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "desfazer";
    b.textContent = "Desfazer";
    b.dataset.cenario = cenario;
    b.dataset.desfeito = textoDesfeito;
    li.append(b);
  } else {
    const s = document.createElement("span");
    s.className = "sem-volta";
    s.textContent = "Não dá para desfazer";
    li.append(s);
  }
  registros.prepend(li);
}

async function decidir(aprovado) {
  if (estado.ocupado) return;
  estado.ocupado = true;
  const sessao = estado.sessao;
  const cenario = estado.cenario;
  const c = CENARIOS[cenario];
  const r = aprovado ? c.aprovou : c.recusou;
  ocultarAcoes();
  falar("voce", aprovado ? c.sim : c.nao);
  marcar(3, "feito");
  if (aprovado) {
    marcar(4, "agora");
    await espera(700);
    if (sessao !== estado.sessao) return;
    marcar(4, "feito");
  } else {
    marcar(4, "parado");
  }
  marcar(5, "agora");
  await espera(400);
  if (sessao !== estado.sessao) return;
  marcar(5, "feito");
  await digitar(r.resposta, aprovado ? "feito" : "", sessao);
  if (sessao !== estado.sessao) return;
  registrar(r.trilha, aprovado && r.desfazivel, cenario, r.desfeito);
  anunciar(`${aprovado ? "Ação feita" : "Ação recusada"}: ${r.trilha}`);
  repetir.hidden = false;
  repetir.focus({ preventScroll: true });
}

function ocultarAcoes() { acoes.hidden = true; }

function desfazer(botao) {
  const li = botao.closest("li");
  const cenario = botao.dataset.cenario;
  const c = CENARIOS[cenario];
  // O texto original da ação fica; a trilha só ganha a marca de desfeito, com a hora.
  li.dataset.desfeito = "";
  botao.replaceWith(Object.assign(document.createElement("span"), { className: "sem-volta", textContent: `Desfeito às ${hora()}` }));
  if (cenario === estado.cenario) falar("sober", c.aprovou.respostaDesfeita, "feito");
  anunciar(c.aprovou.respostaDesfeita);
}

// Eventos
document.querySelectorAll('input[name="cenario"]').forEach(input => {
  input.addEventListener("change", () => {
    if (input.checked) montar(input.value);
  });
});

document.querySelectorAll('input[name="modelo"]').forEach(input => {
  input.addEventListener("change", () => {
    if (!input.checked) return;
    estado.modelo = input.value;
    modeloNome.textContent = input.value;
    document.querySelectorAll(".msg.sober .autor").forEach(a => { a.textContent = input.value; });
  });
});

botaoAprovar.addEventListener("click", () => decidir(true));
botaoRecusar.addEventListener("click", () => decidir(false));
repetir.addEventListener("click", () => montar(estado.cenario));

// Fechamento da prévia: só "apagar" conta como aprovação; Esc ou "Manter todos" não apaga nada.
previa.addEventListener("close", () => {
  const escolha = previa.returnValue;
  previa.returnValue = "";
  if (escolha === "apagar" && estado.cenario === "arquivos" && !acoes.hidden) decidir(true);
});

registros.addEventListener("click", ev => {
  const b = ev.target.closest("button.desfazer");
  if (b) desfazer(b);
});

// Estado inicial: a demonstração já está no pedido de aprovação, sem animação automática.
const inicial = document.querySelector('input[name="cenario"]:checked');
const modeloInicial = document.querySelector('input[name="modelo"]:checked');
estado.modelo = modeloInicial.value;
modeloNome.textContent = modeloInicial.value;
montar(inicial.value);
