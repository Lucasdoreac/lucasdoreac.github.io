// Presença do CAO no próprio site: motor montado na página (sem iframe), ferramentas, câmera opcional e parada.
import { criarAgente, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro, planejarPeloSuporte } from "./planejador.js";
import { quadroSintetico } from "./fixture-sintetica.js";

const CHAVE_ABERTO = "cao-aberto";
const ENDPOINT = "https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/chat";
const no = (tag, props = {}, ...filhos) => { const n = Object.assign(document.createElement(tag), props); n.append(...filhos); return n; };

export async function abrirPainel({ sessao = sessionStorage } = {}) {
  if (document.getElementById("cao-agente")) return;
  const raiz = new URL("../", import.meta.url);
  document.head.append(no("link", { rel: "stylesheet", href: new URL("agente/painel.css", raiz).href }));
  const canvas = no("canvas", { id: "cao-rosto" });
  canvas.setAttribute("aria-label", "Rosto do CAO");
  const fala = no("p", { className: "cao-fala" }); fala.setAttribute("role", "status");
  const opcoes = no("ul", { className: "cao-opcoes" });
  const entrada = no("input", { type: "text", maxLength: 100, placeholder: "Peça: abre o escudo-mcp", autocomplete: "off" });
  entrada.setAttribute("aria-label", "Pedido ao CAO");
  const modelo = no("input", { type: "checkbox" }), lembrar = no("input", { type: "checkbox" });
  const parar = no("button", { type: "button", textContent: "Parar" }), camera = no("button", { type: "button", textContent: "Usar minha câmera" }), fechar = no("button", { type: "button", textContent: "Fechar" });
  const form = no("form", {}, entrada, no("button", { type: "submit", textContent: "Pedir" }));
  const painel = no("aside", { id: "cao-agente" }, canvas, fala, opcoes, form,
    no("div", { className: "cao-botoes" }, parar, camera, fechar),
    no("label", {}, lembrar, " Lembrar a conversa nesta aba"),
    no("label", {}, modelo, " Perguntar ao modelo (envia o texto à Cloudflare)"),
    no("p", { className: "cao-nota", textContent: "Protótipo. Ainda sem voz: a boca usa um sinal sintético. A câmera é opcional e o vídeo não sai deste aparelho." }));
  painel.setAttribute("aria-label", "CAO, guia do site");
  document.body.append(painel);
  document.documentElement.classList.add("com-cao");
  sessao.setItem(CHAVE_ABERTO, "1");

  const dados = await (await fetch(new URL("dados/mapa-paginas.json", raiz))).json();
  const agente = criarAgente({ dados, documento: document, sessao, navegar: (u) => location.assign(u.replace(ORIGEM, raiz.origin)) });
  const aqui = () => location.href.replace(raiz.origin, ORIGEM);

  // Motor canônico do CAO (repositório cao), empacotado em agente/motor/.
  globalThis.CAO_MONTAGEM = { canvas, base: new URL("agente/motor/", raiz).href };
  let motor = null;
  const prontoMotor = import(new URL("agente/motor/cao-motor.js", raiz).href).then(() => new Promise((ok, erro) => {
    const conferir = () => canvas.dataset.pronto === "1" ? ok((motor = window.__cao)) : canvas.dataset.pronto === "erro" ? erro(new Error("motor")) : setTimeout(conferir, 200);
    conferir();
  })).catch(() => { canvas.replaceWith(no("p", { className: "cao-nota", textContent: "O rosto 3D não abriu neste navegador; a navegação continua funcionando." })); });

  let turno = null, quadro = 0, espelho = null;
  const historico = [];
  const interromper = () => {
    turno?.abort(); turno = null;
    cancelAnimationFrame(quadro);
    motor?.aoVivo.parar();
  };
  // Boca enquanto a frase está na tela. FIXTURE: sinal sintético, não é voz.
  const dizer = (texto, sinal) => {
    fala.textContent = texto;
    if (!motor || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const inicio = performance.now(), dura = Math.min(6000, texto.length * 55);
    const passo = (agora) => {
      if (sinal?.aborted || agora - inicio > dura) return;
      const { boca, fonte } = quadroSintetico((agora - inicio) / 1000);
      if (!espelho) motor.aoVivo.enviar({ fonte, boca });
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  };
  const executar = (acoes, sinal) => {
    for (const { nome, args } of acoes) {
      if (sinal.aborted) return;
      const r = agente.chamar(nome, args);
      if (r.error) return dizer(nome === "highlight_section" ? "Não achei essa seção nesta página." : "Não consegui fazer isso.", sinal);
      if (r.highlighted) dizer(`Destaquei: ${r.highlighted}.`, sinal);
    }
  };
  const mostrarOpcoes = (lista = []) => {
    opcoes.replaceChildren(...lista.map(({ titulo, url }) => {
      const b = no("button", { type: "button", textContent: titulo });
      b.onclick = () => { interromper(); if (agente.chamar("open_page", { url }).error) dizer("Esse endereço não está no índice do site."); };
      return no("li", {}, b);
    }));
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const texto = entrada.value.trim();
    if (!texto) return;
    interromper(); // pedido novo cancela o anterior
    const meu = (turno = new AbortController());
    entrada.value = ""; mostrarOpcoes();
    agente.anotar({ de: "pessoa", texto });
    historico.push({ role: "user", content: texto });
    let plano;
    try {
      plano = modelo.checked ? await planejarPeloSuporte(historico, { endpoint: ENDPOINT, signal: meu.signal, consentiu: true }) : planejarRoteiro(texto, agente);
    } catch { if (meu.signal.aborted) return; plano = { fala: "Não consegui falar com o modelo agora.", acoes: [] }; }
    if (meu.signal.aborted) return;
    historico.push({ role: "assistant", content: plano.fala });
    agente.anotar({ de: "cao", texto: plano.fala });
    dizer(plano.fala, meu.signal);
    mostrarOpcoes(plano.opcoes);
    executar(plano.acoes, meu.signal);
  };
  parar.onclick = () => { interromper(); fala.textContent = "Parei."; };
  lembrar.onchange = () => agente.lembrarNestaAba(lembrar.checked);
  camera.onclick = async () => {
    if (espelho) { espelho.desligar(); espelho = null; motor?.aoVivo.parar(); camera.textContent = "Usar minha câmera"; return; }
    camera.disabled = true; fala.textContent = "Ligando a câmera neste aparelho…";
    try {
      const { ligarCamera } = await import("./camera.js");
      await prontoMotor;
      espelho = await ligarCamera({ enviar: (v) => motor?.aoVivo.enviar(v) });
      camera.textContent = "Desligar câmera"; fala.textContent = "Câmera ligada. O CAO copia boca, piscada e cabeça.";
    } catch { fala.textContent = "Não consegui usar a câmera. Nada foi enviado."; }
    camera.disabled = false;
  };
  const encerrar = () => {
    interromper(); espelho?.desligar(); espelho = null;
    painel.remove(); document.documentElement.classList.remove("com-cao");
    sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false);
  };
  // O motor não tem desmontagem: fechar recarrega sem ele.
  fechar.onclick = () => { encerrar(); location.reload(); };
  addEventListener("pagehide", () => espelho?.desligar());

  const volta = agente.retomar(aqui());
  if (volta) {
    lembrar.checked = true;
    for (const t of volta.turnos) historico.push({ role: t.de === "cao" ? "assistant" : "user", content: t.texto });
  }
  await prontoMotor;
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o CAO. O que você procura neste site?");
}
