// Guia 3D do CAO no próprio site: rosto original montado na página e navegação por texto. Voz sintética local, espelho facial e IA somente com consentimento.
import { criarAgente, enderecos, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro, pedidoDeAcao } from "./planejador.js";
import { consultarIA } from "./consulta.js";
import { misturar, REPOUSO } from "./rosto.js";
import { criarVoz } from "./voz.js";
import { criarGravador, transcrever } from "./microfone.js";
import { estadoDoFarol } from "./farol.js";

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
  const mic = no("button", { type: "button", textContent: "Falar com CAO" });
  mic.disabled = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext);
  const principal = no("div", { className: "cao-principal" }, mic, botaoVoz, fechar);
  const estadoMic = no("p", {className:"cao-nota"}); estadoMic.setAttribute("role","status");
  const previa = no("audio", { controls:true, preload:"metadata", hidden:true });
  previa.setAttribute("aria-label","Ouvir minha gravação local");
  const transcreverBtn=no("button",{type:"button",textContent:"Enviar áudio à Cloudflare e transcrever",hidden:true});
  const revisao=no("textarea",{rows:2,maxLength:300,hidden:true}); revisao.setAttribute("aria-label","Transcrição editável");
  const confirmarMic=no("button",{type:"button",textContent:"Confirmar pergunta e ouvir resposta",hidden:true});
  const descartarMic=no("button",{type:"button",textContent:"Descartar"});
  const micBox=no("div",{className:"cao-mic",hidden:true},estadoMic,previa,transcreverBtn,revisao,confirmarMic,descartarMic);
  const comentario=no("p",{className:"cao-comentario",hidden:true}); comentario.setAttribute("role","status");
  const botoes = no("div", { className: "cao-botoes" }, parar, camera);
  const form = no("form", {}, entrada, no("button", { type: "submit", textContent: "Pedir" }));
  const controles = no("div", { className: "cao-controles" }, fala, comentario, opcoes, micBox, form, botoes, estadoCamera, estadoVoz,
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
  let voz = null, pedidoVoz = null, vozAtiva = false, bocaVoz = null, ultimoRosto = null, vozOcupada = false;
  const atualizarRosto = () => {
    const controle = globalThis.__cao?.aoVivo;
    if (!controle) return;
    const base = ultimoRosto ?? REPOUSO;
    if (bocaVoz === null && !ultimoRosto) return controle.parar();
    controle.enviar({ fonte: bocaVoz === null ? "webcam" : "voz", ...misturar(base, bocaVoz) });
  };
  // As letras mecânicas reais do apresentador já estão no motor; não inventar outro rosto.
  let expressao = "neutro", espelhoExpr = null, aplicada = null;
  let contextoFarol="conversa", vozEstado="repouso", farolAplicado=null;
  const aplicarFarol=()=>{
    const motor=globalThis.__cao;
    const alvo=estadoDoFarol({contexto:contextoFarol,voz:vozEstado,mic:faseMic});
    if(farolAplicado!==alvo&&typeof motor?.farol==="function"){motor.farol(alvo);farolAplicado=alvo;}
  };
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
    contextoFarol=/^Consultando/.test(texto)?"pensando":/^(Não|A IA não|Limite|Consulta cancelada)/.test(texto)?"erro":/^(Chegamos|Destaquei|Abrindo|CAO \(IA\))/.test(texto)?"certo":"conversa";
    aplicarFarol();
    expressar(/^Consultando/.test(texto) ? "pensando" : /^(Não|A IA não|Limite|Consulta cancelada)/.test(texto) ? "cetico" : /^(Oi|Chegamos|Destaquei|CAO \(IA\))/.test(texto) ? "feliz" : "neutro");
    if (falar && vozAtiva && voz) void voz.sintetizar(texto.slice(0, 500));
  };
  const soltarVoz = () => {
    pedidoVoz = null; vozAtiva = false; vozOcupada = false; vozEstado="repouso"; voz?.liberar(); aplicarFarol(); voz = null; bocaVoz = null; atualizarRosto();
    botaoVoz.textContent = "Ativar voz sintética"; botaoVoz.setAttribute("aria-pressed", "false");
    estadoVoz.textContent = "Voz desligada. O texto permanece disponível.";
  };
  const ativarVoz = async (saudar = true) => {
    if (vozAtiva) return true;
    if (pedidoVoz) return false;
    const pedido = {}; pedidoVoz = pedido;
    botaoVoz.textContent = "Cancelar voz";
    estadoVoz.textContent = "Preparando voz local…";
    try {
      // O próprio clique permite iniciar o contexto de áudio: importar módulo antes não deve baixar o modelo.
      const nova = criarVoz({
        aoAmplitude: (x) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) { bocaVoz = x; atualizarRosto(); } },
        aoEstado: (s) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) {
          vozOcupada = ["baixando-modelo","sintetizando","falando"].includes(s); vozEstado=s; aplicarFarol();
          const textos = { "baixando-modelo": "Preparando voz local…", pronto: "Voz sintética local pronta.", sintetizando: "Gerando fala…", falando: "Falando (voz sintética local).", repouso: "Voz local pronta.", erro: "Voz indisponível. O texto continua disponível." };
          if (textos[s]) estadoVoz.textContent = textos[s];
        } },
      });
      voz = nova;
      const ok = await nova.autorizar(true);
      if (pedidoVoz !== pedido || !ok) { nova.liberar(); return; }
      pedidoVoz = null; vozAtiva = true;
      botaoVoz.textContent = "Desativar voz"; botaoVoz.setAttribute("aria-pressed", "true");
      if (saudar) await nova.sintetizar(fala.textContent.slice(0, 500));
      return true;
    } catch { if (pedidoVoz === pedido) { soltarVoz(); estadoVoz.textContent = "Não consegui iniciar a voz local. O texto continua disponível."; } }
  };
  botaoVoz.onclick = () => (pedidoVoz || vozAtiva) ? soltarVoz() : void ativarVoz();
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
  // Microfone: captura local, prévia, consentimento por gravação e texto revisável.
  let faseMic="repouso", wav=null, urlMic=null, pedidoMic=null, textoMic=null, micIniciouVoz=false;
  const apagarPrevia=()=>{previa.pause();previa.removeAttribute("src");previa.load();previa.hidden=true;if(urlMic)URL.revokeObjectURL(urlMic);urlMic=null;wav=null;};
  const estadoGravacao=(fase)=>{
    faseMic=fase; aplicarFarol();
    const estados={permissao:"Pedindo acesso ao microfone…",gravando:"Estou ouvindo. Fale até 5 segundos.",convertendo:"Preparando áudio local…",pronto:"Confira a gravação. Só o botão de envio transmite à Cloudflare.",erro:"Microfone ou gravação indisponível. Você pode tentar de novo."};
    if(estados[fase])estadoMic.textContent=estados[fase];
    mic.textContent=fase==="gravando"?"Parar gravação":fase==="permissao"?"Cancelar microfone":"Falar com CAO";
    mic.disabled=!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext)||fase==="convertendo"||fase==="transcrevendo";
  };
  const gravador=criarGravador({aoEstado:estadoGravacao,aoAudio:(audio)=>{wav=audio;urlMic=URL.createObjectURL(audio);previa.src=urlMic;previa.hidden=false;transcreverBtn.hidden=false;micBox.scrollIntoView({block:"start"});}});
  const limparMic=(preservarTexto=false)=>{
    pedidoMic?.abort();pedidoMic=null;gravador.cancelar();apagarPrevia();
    if(!preservarTexto&&micIniciouVoz)soltarVoz();micIniciouVoz=false;transcreverBtn.hidden=true;transcreverBtn.disabled=false;confirmarMic.hidden=true;confirmarMic.disabled=false;micBox.hidden=true;revisao.hidden=true;revisao.value="";document.documentElement.classList.remove("cao-mic-aberto");
    textoMic=null;
  };
  mic.onclick=()=>{
    if(faseMic==="gravando")return gravador.parar();
    if(faseMic==="permissao")return limparMic();
    if(faseMic==="convertendo"||faseMic==="transcrevendo")return;
    limparMic();cancelar();voz?.cancelar();micBox.hidden=false;document.documentElement.classList.add("cao-mic-aberto");micBox.scrollIntoView({block:"start"});
    void gravador.iniciar();
  };
  descartarMic.onclick=()=>limparMic();
  transcreverBtn.onclick=async()=>{
    if(!wav||pedidoMic)return;
    const atual=new AbortController();pedidoMic=atual;estadoGravacao("transcrevendo");
    transcreverBtn.disabled=true;estadoMic.textContent="Transcrevendo este áudio na Cloudflare…";
    try{
      const texto=await transcrever(wav,{consentiu:true,signal:atual.signal});
      if(pedidoMic!==atual||atual.signal.aborted)return;
      revisao.value=texto;revisao.hidden=false;textoMic=texto;confirmarMic.hidden=false;micBox.scrollIntoView({block:"start"});
      estadoMic.textContent="Reconheci esta pergunta. Confirme ou corrija o texto, se quiser.";apagarPrevia();
    }catch(e){if(pedidoMic===atual&&!atual.signal.aborted){estadoMic.textContent=e.message||"Não consegui transcrever.";apagarPrevia();}}
    finally{if(pedidoMic===atual){pedidoMic=null;transcreverBtn.hidden=true;transcreverBtn.disabled=false;estadoGravacao("repouso");}}
  };
  confirmarMic.onclick=async()=>{
    if(!textoMic||!revisao.value.trim())return;
    const texto=revisao.value.trim();
    // O clique também autoriza a voz sintética local, mas não liga a IA sem consentimento.
    confirmarMic.disabled=true;
    if(!vozAtiva){micIniciouVoz=!pedidoVoz;await ativarVoz(false);}
    if(micBox.hidden||!textoMic)return;
    confirmarMic.disabled=false;limparMic(true);entrada.maxLength=300;entrada.value=texto;form.requestSubmit();
  };
  addEventListener("pagehide",()=>limparMic());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)limparMic();});

  const frases={
    feliz:"Olha esse sorriso. Até meus parafusos perderam a pose.",
    surpreso:"Opa. Até a minha lente abriu um chamado de emergência.",
    cetico:"Uma sobrancelha ergueu a auditoria. Já estou revisando os meus próprios bugs.",
    desconfiado:"Esse olho apertado veio com revisão de código embutida.",
    irritado:"Olhos cerrados. O meu farol também não aceita gambiarra.",
    sonolento:"Modo economia de energia: até os meus olhos de cobre pedem intervalo.",
    pensando:"Atenção ao detalhe. O meu circuito está fazendo hora extra."
  };
  let ultimoComentario=0,comentado=null;
  const comentar=(nome)=>{
    if(!nome){comentado=null;comentario.hidden=true;return;}
    if(!frases[nome]||nome===comentado||performance.now()-ultimoComentario<8000||consulta||faseMic!=="repouso"||vozOcupada)return;
    comentado=nome;ultimoComentario=performance.now();comentario.textContent=frases[nome];comentario.hidden=false;
    if(vozAtiva&&voz)void voz.sintetizar(frases[nome]);
  };
  let espelho = null, pedidoCamera = null;
  const soltarCamera = () => {
    pedidoCamera?.abort(); pedidoCamera = null;
    espelho?.desligar(); espelho = null;
    ultimoRosto = null; espelhoExpr = null; comentar(null); aplicarExpressao(); atualizarRosto();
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
        aoExpressao: (nome) => { if (!pedido.signal.aborted && espelhoExpr !== nome) { espelhoExpr = nome; aplicarExpressao(); } if(!pedido.signal.aborted)comentar(nome); },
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
    const conferir = () => { if (canvas.dataset.pronto === "erro") semRosto(); else if (canvas.dataset.pronto === "1") { camera.disabled = false; aplicarExpressao(); aplicarFarol(); } else if (canvas.isConnected) setTimeout(conferir, 200); };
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
    limparMic(true); cancelar(); voz?.cancelar(); opcoes.replaceChildren();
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
  fechar.onclick = () => { limparMic(); cancelar(); soltarVoz(); soltarCamera(); sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false); location.reload(); };

  const volta = agente.retomar(aqui());
  if (volta?.lembrando) lembrar.checked = true;
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o guia do CAO. O que você procura neste site?");
}
