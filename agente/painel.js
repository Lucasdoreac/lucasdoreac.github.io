// Guia 3D do CAO no próprio site: rosto original montado na página e navegação por texto. Sem voz; espelho facial e IA somente com consentimento.
import { criarAgente, enderecos, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro } from "./planejador.js";
import { consultarIA } from "./consulta.js";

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
  const fechar = no("button", { type: "button", textContent: "Fechar" });
  const botoes = no("div", { className: "cao-botoes" }, parar, camera, fechar);
  const form = no("form", {}, entrada, no("button", { type: "submit", textContent: "Pedir" }));
  const painel = no("aside", { id: "cao-agente" }, canvas, fala, opcoes, form, botoes, estadoCamera,
    no("label", {}, modelo, " Perguntar à IA: envia somente a pergunta à Cloudflare (não envie dados pessoais)"),
    no("label", {}, lembrar, " Lembrar pedidos do guia local nesta aba"),
    no("p", { className: "cao-nota", textContent: "Guia por texto: abre páginas, busca e destaca seções localmente. A IA consulta uma base pública quando autorizada, sem histórico remoto. A voz ainda não está disponível." }));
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
  const dizer = (texto) => { fala.textContent = texto; };
  let consulta = null;
  const cancelar = () => {
    if (!consulta) return;
    consulta.abort(); consulta = null; parar.disabled = true;
  };
  parar.onclick = () => { cancelar(); dizer("Consulta cancelada."); };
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
    globalThis.__cao?.aoVivo?.parar();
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
        enviar: (v) => globalThis.__cao?.aoVivo.enviar(v),
        aoMudar: (viu) => { if (!pedido.signal.aborted) estadoCamera.textContent = viu ? "Espelho ativo: boca, piscada e cabeça." : "Espelho ativo. Posicione o rosto na câmera."; },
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
    const conferir = () => { if (canvas.dataset.pronto === "erro") semRosto(); else if (canvas.dataset.pronto === "1") camera.disabled = false; else if (canvas.isConnected) setTimeout(conferir, 200); };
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
    cancelar(); opcoes.replaceChildren();
    if (modelo.checked) {
      const atual = new AbortController(); consulta = atual; parar.disabled = false;
      dizer("Consultando a documentação pública…");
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
  fechar.onclick = () => { cancelar(); soltarCamera(); sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false); location.reload(); };

  const volta = agente.retomar(aqui());
  if (volta?.lembrando) lembrar.checked = true;
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o guia do CAO. O que você procura neste site?");
}
