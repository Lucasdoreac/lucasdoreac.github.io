// Guia 3D do CAO no próprio site: rosto original montado na página e navegação por texto. Voz sintética local, espelho facial e IA somente com consentimento.
import { criarAgente, enderecos, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro, pedidoDeAcao } from "./planejador.js";
import { consultarIA } from "./consulta.js";
import { misturar, REPOUSO } from "./rosto.js";
import { criarVoz } from "./voz.js";

const CHAVE_ABERTO = "cao-aberto";
const no = (tag, props = {}, ...filhos) => { const n = Object.assign(document.createElement(tag), props); n.append(...filhos); return n; };

export async function abrirPainel({ sessao = sessionStorage } = {}) {
  if (document.getElementById("cao-agente")) return;
  const raiz = new URL("../", import.meta.url);
  const resposta = await fetch(new URL("dados/mapa-paginas.json", raiz));
  if (!resposta.ok) throw new Error("índice indisponível");
  const dados = await resposta.json();
  document.head.append(no("link", { rel: "stylesheet", href: new URL("agente/painel.css", raiz).href }));
  const canvas = no("canvas", { id: "cao-rosto" });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Rosto 3D do CAO");
  const fala = no("p", { className: "cao-fala" }); fala.setAttribute("role", "status");
  const opcoes = no("ul", { className: "cao-opcoes" });
  const entrada = no("input", { type: "text", maxLength: 100, placeholder: "Peça: abre o currículo", autocomplete: "off" });
  entrada.setAttribute("aria-label", "Pedido ao guia");
  const lembrar = no("input", { type: "checkbox" });
  const modelo = no("input", { type: "checkbox", id: "cao-ia" });
  const parar = no("button", { type: "button", textContent: "Parar consulta", disabled: true });
  const camera = no("button", { type: "button", textContent: "Usar minha câmera", disabled: true });
  const estadoCamera = no("p", { className: "cao-nota", textContent: "Espelho opcional: baixa o detector e usa a câmera apenas neste aparelho, sem gravar nem enviar vídeo." });
  estadoCamera.setAttribute("role", "status");
  const botaoVoz = no("button", { type: "button", textContent: "Ativar voz sintética" });
  botaoVoz.setAttribute("aria-pressed", "false");
  const estadoVoz = no("p", { className: "cao-nota", textContent: "Voz experimental Pingo-PTBR (SemFence): baixa o modelo e o runtime, gera a fala neste aparelho, sem enviar o texto. Desativar libera o motor." });
  estadoVoz.setAttribute("role", "status");
  const fechar = no("button", { type: "button", textContent: "Fechar" });
  const principal = no("div", { className: "cao-principal" }, botaoVoz, fechar);
  const botoes = no("div", { className: "cao-botoes" }, parar, camera);
  const form = no("form", {}, entrada, no("button", { type: "submit", textContent: "Pedir" }));
  const controles = no("div", { className: "cao-controles" }, fala, opcoes, form, botoes, estadoCamera, estadoVoz,
    no("label", {}, modelo, " Perguntar à IA: envia somente a pergunta à Cloudflare (não envie dados pessoais)"),
    no("label", {}, lembrar, " Lembrar pedidos do guia local nesta aba"),
    no("p", { className: "cao-nota", textContent: "Guia por texto: abre páginas, busca e destaca seções localmente. A IA consulta uma base pública quando autorizada, sem histórico remoto. A voz local é opcional; o texto continua disponível." }));
  const painel = no("aside", { id: "cao-agente" }, canvas, principal, controles);
  painel.setAttribute("aria-label", "Guia 3D do CAO");

  // O chat de suporte que já existe na página continua a um toque.
  const suporte = () => document.querySelector("#cao-suporte [data-abrir]");
  if (document.getElementById("cao-suporte")) {
    const chat = no("button", { type: "button", textContent: "Chat de suporte" });
    chat.onclick = () => {
      const lancador = suporte();
      if (!lancador) { fala.textContent = "O chat de suporte não carregou agora."; return; }
      // Ao fechar, o foco volta para este botão (o lançador original está oculto).
      new MutationObserver((_, o) => { if (lancador.getAttribute("aria-expanded") === "false") { o.disconnect(); chat.focus(); } }).observe(lancador, { attributes: true, attributeFilter: ["aria-expanded"] });
      lancador.click();
    };
    botoes.prepend(chat);
  }
  document.body.append(painel);
  document.documentElement.classList.add("com-cao");
  sessao.setItem(CHAVE_ABERTO, "1");

  const permitidos = enderecos(dados);
  const agente = criarAgente({ dados, documento: document, sessao, navegar: (u) => location.assign(u.replace(ORIGEM, raiz.origin)) });
  const aqui = () => location.href.replace(raiz.origin, ORIGEM);
  let voz = null, pedidoVoz = null, vozAtiva = false, bocaVoz = null, ultimoRosto = null;
  const atualizarRosto = () => {
    const controle = globalThis.__cao?.aoVivo;
    if (!controle) return;
    const base = ultimoRosto ?? REPOUSO;
    if (bocaVoz === null && !ultimoRosto) return controle.parar();
    controle.enviar({ fonte: bocaVoz === null ? "webcam" : "voz", ...misturar(base, bocaVoz) });
  };
  // As letras mecânicas reais do apresentador já estão no motor; não inventar outro rosto.
  let expressao = "neutro", espelhoExpr = null, aplicada = null;
  const aplicarExpressao = () => {
    const motor = globalThis.__cao;
    const alvo = espelhoExpr ?? expressao;
    if (aplicada !== alvo && motor?.expressoes?.includes(alvo) && typeof motor.trocar === "function") { motor.trocar({ expr: alvo }); aplicada = alvo; }
  };
  const expressar = (nome) => {
    if (nome !== expressao) { expressao = nome; aplicarExpressao(); }
  };
  const dizer = (texto, falar = true) => {
    fala.textContent = texto;
    expressar(/^Consultando/.test(texto) ? "pensando" : /^(Não|A IA não|Limite|Consulta cancelada)/.test(texto) ? "cetico" : /^(Oi|Chegamos|Destaquei|CAO \(IA\))/.test(texto) ? "feliz" : "neutro");
    if (falar && vozAtiva && voz) void voz.sintetizar(texto.slice(0, 500));
  };
  const soltarVoz = () => {
    pedidoVoz = null; vozAtiva = false; voz?.liberar(); voz = null; bocaVoz = null; atualizarRosto();
    botaoVoz.textContent = "Ativar voz sintética"; botaoVoz.setAttribute("aria-pressed", "false");
    estadoVoz.textContent = "Voz desligada. O texto permanece disponível.";
  };
  botaoVoz.onclick = async () => {
    if (pedidoVoz || vozAtiva) return soltarVoz();
    const pedido = {}; pedidoVoz = pedido;
    botaoVoz.textContent = "Cancelar voz";
    estadoVoz.textContent = "Preparando voz local…";
    try {
      // O próprio clique permite iniciar o contexto de áudio: importar módulo antes não deve baixar o modelo.
      const nova = criarVoz({
        aoAmplitude: (x) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) { bocaVoz = x; atualizarRosto(); } },
        aoEstado: (s) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) {
          const textos = { "baixando-modelo": "Preparando voz local…", pronto: "Voz sintética local pronta.", sintetizando: "Gerando fala…", falando: "Falando (voz sintética local).", repouso: "Voz local pronta.", erro: "Voz indisponível. O texto continua disponível." };
          if (textos[s]) estadoVoz.textContent = textos[s];
        } },
      });
      voz = nova;
      const ok = await nova.autorizar(true);
      if (pedidoVoz !== pedido || !ok) { nova.liberar(); return; }
      pedidoVoz = null; vozAtiva = true;
      botaoVoz.textContent = "Desativar voz"; botaoVoz.setAttribute("aria-pressed", "true");
      await nova.sintetizar(fala.textContent.slice(0, 500));
    } catch { if (pedidoVoz === pedido) { soltarVoz(); estadoVoz.textContent = "Não consegui iniciar a voz local. O texto continua disponível."; } }
  };
  addEventListener("pagehide", soltarVoz);
  document.addEventListener("visibilitychange", () => { if (document.hidden && (pedidoVoz || vozAtiva)) soltarVoz(); });
  let consulta = null;
  const cancelar = () => {
    if (!consulta) return;
    consulta.abort(); consulta = null; parar.disabled = true;
  };
  parar.onclick = () => { cancelar(); dizer("Consulta cancelada.", false); voz?.cancelar(); };
  modelo.onchange = () => {
    cancelar(); opcoes.replaceChildren();
    entrada.maxLength = modelo.checked ? 300 : 100;
    dizer(modelo.checked ? "Modo IA: envie sua pergunta. Nenhum histórico será enviado." : "Guia local ativado.");
  };
  addEventListener("pagehide", cancelar);
  let espelho = null, pedidoCamera = null;
  const soltarCamera = () => {
    pedidoCamera?.abort(); pedidoCamera = null;
    espelho?.desligar(); espelho = null;
    ultimoRosto = null; espelhoExpr = null; aplicarExpressao(); atualizarRosto();
    camera.textContent = "Usar minha câmera"; camera.setAttribute("aria-pressed", "false");
    estadoCamera.textContent = "Câmera desligada. Nenhum vídeo é gravado ou enviado.";
  };
  camera.setAttribute("aria-pressed", "false");
  camera.onclick = async () => {
    if (pedidoCamera || espelho) return soltarCamera();
    const pedido = new AbortController(); pedidoCamera = pedido;
    camera.textContent = "Cancelar câmera"; estadoCamera.textContent = "Preparando o espelho local…";
    try {
      const { ligarCamera } = await import("./camera.js");
      if (pedido.signal.aborted) return;
      const novo = await ligarCamera({
        signal: pedido.signal,
        enviar: (v) => { const { fonte, ...rosto } = v; ultimoRosto = rosto; atualizarRosto(); },
        aoMudar: (viu) => { if (!pedido.signal.aborted) estadoCamera.textContent = viu ? "Espelho ativo: letras mecânicas, boca, piscada e cabeça." : "Espelho ativo. Posicione o rosto na câmera."; },
        aoExpressao: (nome) => { if (!pedido.signal.aborted && espelhoExpr !== nome) { espelhoExpr = nome; aplicarExpressao(); } },
        aoErro: () => { soltarCamera(); estadoCamera.textContent = "O espelho parou. A câmera foi desligada."; },
      });
      if (pedido.signal.aborted || pedidoCamera !== pedido) { novo.desligar(); return; }
      espelho = novo; camera.textContent = "Desligar câmera"; camera.setAttribute("aria-pressed", "true");
    } catch {
      if (pedidoCamera !== pedido || pedido.signal.aborted) return;
      soltarCamera(); estadoCamera.textContent = "Não consegui ligar a câmera. Nenhum vídeo foi enviado.";
    }
  };
  addEventListener("pagehide", soltarCamera);
  document.addEventListener("visibilitychange", () => { if (document.hidden && (pedidoCamera || espelho)) soltarCamera(); });



  // Motor canônico do CAO (repositório cao), empacotado em agente/motor/. Sem ele a navegação continua.
  const semRosto = () => canvas.replaceWith(no("p", { className: "cao-nota", textContent: "O rosto 3D não abriu neste navegador; a navegação continua funcionando." }));
  globalThis.CAO_MONTAGEM = { canvas, base: new URL("agente/motor/", raiz).href };
  import(new URL("agente/motor/cao-motor.js", raiz).href).then(() => {
    const conferir = () => { if (canvas.dataset.pronto === "erro") semRosto(); else if (canvas.dataset.pronto === "1") { camera.disabled = false; aplicarExpressao(); } else if (canvas.isConnected) setTimeout(conferir, 200); };
    conferir();
  }).catch(semRosto);

  const executar = (acoes) => {
    for (const { nome, args } of acoes) {
      const r = agente.chamar(nome, args);
      agente.anotar({ de: "cao", texto: `${nome}: ${r.error ?? "ok"}`.slice(0, 120) });
      if (r.error) return dizer(nome === "highlight_section" ? "Não achei essa seção nesta página." : "Não consegui fazer isso.");
      if (r.highlighted) dizer(`Destaquei: ${r.highlighted}.`);
    }
  };
  const mostrarOpcoes = (lista = []) => {
    opcoes.replaceChildren(...lista.map(({ titulo, url }) => {
      const b = no("button", { type: "button", textContent: titulo });
      b.onclick = () => { if (agente.chamar("open_page", { url }).error) dizer("Esse endereço não está no índice do site."); };
      return no("li", {}, b);
    }));
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const texto = entrada.value.trim();
    if (!texto) return;
    entrada.value = "";
    cancelar(); voz?.cancelar(); opcoes.replaceChildren();
    // O visitante já deu a ordem explícita: o índice local decide, mesmo com IA ativada.
    if (pedidoDeAcao(texto)) {
      const plano=planejarRoteiro(texto,agente);
      dizer(plano.fala); mostrarOpcoes(plano.opcoes); executar(plano.acoes); return;
    }
    if (modelo.checked) {
      const atual = new AbortController(); consulta = atual; parar.disabled = false;
      dizer("Consultando a documentação pública…", false);
      const r = await consultarIA(texto, { consentiu: true, permitidos, signal: atual.signal });
      if (consulta !== atual || atual.signal.aborted || !painel.isConnected) return;
      consulta = null; parar.disabled = true; dizer(r.fala);
      mostrarOpcoes(r.opcoes.map(f => ({ ...f, titulo: "Abrir fonte: " + f.titulo })));
      return;
    }
    agente.anotar({ de: "pessoa", texto });
    const plano = planejarRoteiro(texto, agente);
    agente.anotar({ de: "cao", texto: plano.fala });
    dizer(plano.fala);
    mostrarOpcoes(plano.opcoes);
    executar(plano.acoes);
  };
  lembrar.onchange = () => agente.lembrarNestaAba(lembrar.checked);
  // O motor não tem desmontagem: fechar recarrega sem ele.
  fechar.onclick = () => { cancelar(); soltarVoz(); soltarCamera(); sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false); location.reload(); };

  const volta = agente.retomar(aqui());
  if (volta?.lembrando) lembrar.checked = true;
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o guia do CAO. O que você procura neste site?");
}
