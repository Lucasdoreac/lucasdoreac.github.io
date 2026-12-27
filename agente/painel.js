// Guia 3D do CAO no próprio site: rosto original montado na página e navegação por texto. Voz sintética local, espelho facial e IA somente com consentimento.
import { criarAgente, enderecos, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro, pedidoDeAcao } from "./planejador.js";
import { consultarAgente } from "./agente-remoto.js";
import { misturar, REPOUSO } from "./rosto.js";
import { criarVoz } from "./voz.js";
import { criarGravador, transcrever } from "./microfone.js";
import { estadoDoFarol } from "./farol.js";
import { criarEscuta, reconhecimentoNativo } from "./escuta.js";
import { rotular } from "./icones.js";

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
  const trilha=no("details",{className:"cao-trilha",hidden:true},no("summary",{textContent:"Ferramentas do agente"}));
  const passosEl=no("ol",{});trilha.append(passosEl);
  const acoesEl=no("div",{className:"cao-acoes",hidden:true});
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
  const pecas = no("button", { type: "button", hidden: true }); // o motor mostra quando souber inspecionar
  pecas.setAttribute("aria-pressed", "false"); rotular(pecas, "Inspecionar peças", "pecas");
  const live = no("button", { type: "button" });
  live.setAttribute("aria-pressed","false");
  rotular(live,"Conversar ao vivo com CAO","mic");
  live.disabled=!reconhecimentoNativo();
  const mic = no("button", { type: "button", textContent: "Gravar áudio (alternativa)" });
  mic.disabled = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext);
  const liveNota=no("p",{className:"cao-live-nota",textContent: live.disabled?"Seu navegador não oferece reconhecimento ao vivo. Use texto ou gravação alternativa.":"Ao conversar, o navegador reconhece a voz; a IA recebe só a pergunta em texto. Desative a IA para usar o guia local."});
  liveNota.setAttribute("role","status");
  const liveTexto=no("p",{className:"cao-live-texto",hidden:true});liveTexto.setAttribute("aria-live","polite");
  const principal = no("div", { className: "cao-principal" }, live, botaoVoz, camera, pecas, fechar);
  rotular(botaoVoz,"Ativar voz sintética","voz");rotular(camera,"Usar minha câmera","camera");rotular(fechar,"Fechar","fechar");rotular(parar,"Parar consulta","parar");
  const estadoMic = no("p", {className:"cao-nota"}); estadoMic.setAttribute("role","status");
  const previa = no("audio", { controls:true, preload:"metadata", hidden:true });
  previa.setAttribute("aria-label","Ouvir minha gravação local");
  const transcreverBtn=no("button",{type:"button",textContent:"Enviar áudio à Cloudflare e transcrever",hidden:true});
  const revisao=no("textarea",{rows:2,maxLength:300,hidden:true}); revisao.setAttribute("aria-label","Transcrição editável");
  const confirmarMic=no("button",{type:"button",textContent:"Confirmar pergunta e ouvir resposta",hidden:true});
  const descartarMic=no("button",{type:"button",textContent:"Descartar"});
  const micBox=no("div",{className:"cao-mic",hidden:true},estadoMic,previa,transcreverBtn,revisao,confirmarMic,descartarMic);
  const comentario=no("p",{className:"cao-comentario",hidden:true}); comentario.setAttribute("role","status");
  const botoes = no("div", { className: "cao-botoes" }, parar);
  const enviar=no("button",{type:"submit"});rotular(enviar,"Pedir","enviar");
  const form = no("form", {}, entrada, enviar);
  const alternativa=no("details",{className:"cao-alternativa"},no("summary",{textContent:"Alternativa de gravação"}),mic);
  const controles = no("div", { className: "cao-controles" }, liveNota, liveTexto, fala, comentario, trilha, acoesEl, opcoes, micBox, form, botoes, alternativa, estadoCamera, estadoVoz,
    no("label", {}, modelo, " IA com ferramentas: envia somente a pergunta e contexto público à Cloudflare (sem dados pessoais)"),
    no("label", {}, lembrar, " Lembrar pedidos do guia local nesta aba"),
    no("p", { className: "cao-nota", textContent: "Converse ao vivo ou digite; o guia abre páginas, busca e destaca seções localmente. A IA consulta uma base pública quando autorizada, sem histórico remoto. A voz local é opcional; o texto continua disponível." }));
  const painel = no("aside", { id: "cao-agente" }, canvas, principal, controles);
  painel.setAttribute("aria-label", "Guia 3D do CAO");

  // O chat de suporte que já existe na página continua a um toque.
  const suporte = () => document.querySelector("#cao-suporte [data-abrir]");
  if (document.getElementById("cao-suporte")) {
    const chat = no("button", { type: "button" });rotular(chat,"Chat de suporte","chat");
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
  const CONTEXTO="cao-contexto-publico-v1";
  let contextoIA=null;
  function focarContexto(url){if(!permitidos.has(url))return;contextoIA=url;if(lembrar.checked)sessao.setItem(CONTEXTO,url);}
  const contextoSalvo=sessao.getItem(CONTEXTO);
  if(permitidos.has(contextoSalvo))contextoIA=contextoSalvo;
  const limparTrilha=()=>{passosEl.replaceChildren();trilha.hidden=true;acoesEl.replaceChildren();acoesEl.hidden=true;};
  let voz = null, pedidoVoz = null, vozAtiva = false, bocaVoz = null, ultimoRosto = null, vozOcupada = false;
  let escuta=null, processandoLive=false, respostaLive=null, iniciouVozLive=false;
  const tentarRetomar=()=>{if(escuta?.ativo()&&!processandoLive&&!vozOcupada&&!pedidoVoz&&!respostaLive)escuta.retomar();};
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
    else if(falar&&escuta?.ativo()&&pedidoVoz)respostaLive=texto.slice(0,500);
  };
  const soltarVoz = () => {
    pedidoVoz = null; respostaLive=null; vozAtiva = false; vozOcupada = false; vozEstado="repouso"; voz?.liberar(); aplicarFarol(); voz = null; bocaVoz = null; atualizarRosto();
    rotular(botaoVoz,"Ativar voz sintética","voz"); botaoVoz.setAttribute("aria-pressed", "false");
    estadoVoz.textContent = "Voz desligada. O texto permanece disponível.";
  };
  const ativarVoz = async (saudar = true) => {
    if (vozAtiva) return true;
    if (pedidoVoz) return false;
    const pedido = {}; pedidoVoz = pedido;
    rotular(botaoVoz,"Cancelar voz","voz");
    estadoVoz.textContent = "Preparando voz local…";
    try {
      // O próprio clique permite iniciar o contexto de áudio: importar módulo antes não deve baixar o modelo.
      const nova = criarVoz({
        aoAmplitude: (x) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) { bocaVoz = x; atualizarRosto(); } },
        aoEstado: (s) => { if (pedidoVoz === pedido || vozAtiva && voz === nova) {
          vozOcupada = ["baixando-modelo","sintetizando","falando"].includes(s); vozEstado=s; aplicarFarol();
          const textos = { "baixando-modelo": "Preparando voz local…", pronto: "Voz sintética local pronta.", sintetizando: "Gerando fala…", falando: "Falando (voz sintética local).", repouso: "Voz local pronta.", erro: "Voz indisponível. O texto continua disponível." };
          if (textos[s]) estadoVoz.textContent = textos[s];
          if(s==="repouso"||s==="erro")tentarRetomar();
        } },
      });
      voz = nova;
      const ok = await nova.autorizar(true);
      if (pedidoVoz !== pedido || !ok) { nova.liberar(); if(pedidoVoz===pedido){pedidoVoz=null;respostaLive=null;tentarRetomar();} return; }
      pedidoVoz = null; vozAtiva = true;
      rotular(botaoVoz,"Desativar voz","voz"); botaoVoz.setAttribute("aria-pressed", "true");
      if(respostaLive&&escuta?.ativo()){const t=respostaLive;respostaLive=null;await nova.sintetizar(t);}
      else if (saudar) await nova.sintetizar(fala.textContent.slice(0, 500));
      tentarRetomar();return true;
    } catch { if (pedidoVoz === pedido) { soltarVoz(); respostaLive=null; tentarRetomar(); estadoVoz.textContent = "Não consegui iniciar a voz local. O texto continua disponível."; } }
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
    cancelar(); opcoes.replaceChildren(); limparTrilha();
    entrada.maxLength = modelo.checked ? 300 : 100;
    dizer(modelo.checked ? "Modo agente: posso buscar, comparar, conferir páginas de download e navegar. Nenhum histórico será enviado." : "Guia local ativado.");
  };
  addEventListener("pagehide", cancelar);
  // Microfone: captura local, prévia, consentimento por gravação e texto revisável.
  let faseMic="repouso", wav=null, urlMic=null, pedidoMic=null, textoMic=null, micIniciouVoz=false;
  const apagarPrevia=()=>{previa.pause();previa.removeAttribute("src");previa.load();previa.hidden=true;if(urlMic)URL.revokeObjectURL(urlMic);urlMic=null;wav=null;};
  const estadoGravacao=(fase)=>{
    faseMic=fase; aplicarFarol();
    const estados={permissao:"Pedindo acesso ao microfone…",gravando:"Estou ouvindo. Fale até 5 segundos.",convertendo:"Preparando áudio local…",pronto:"Confira a gravação. Só o botão de envio transmite à Cloudflare.",erro:"Microfone ou gravação indisponível. Você pode tentar de novo."};
    if(estados[fase])estadoMic.textContent=estados[fase];
    mic.textContent=fase==="gravando"?"Parar gravação":fase==="permissao"?"Cancelar microfone":"Gravar áudio (alternativa)";
    mic.disabled=!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext)||fase==="convertendo"||fase==="transcrevendo";
  };
  const gravador=criarGravador({aoEstado:estadoGravacao,aoAudio:(audio)=>{wav=audio;urlMic=URL.createObjectURL(audio);previa.src=urlMic;previa.hidden=false;transcreverBtn.hidden=false;micBox.scrollIntoView({block:"start"});}});
  const limparMic=(preservarTexto=false)=>{
    pedidoMic?.abort();pedidoMic=null;gravador.cancelar();apagarPrevia();
    if(!preservarTexto&&micIniciouVoz)soltarVoz();micIniciouVoz=false;transcreverBtn.hidden=true;transcreverBtn.disabled=false;confirmarMic.hidden=true;confirmarMic.disabled=false;micBox.hidden=true;revisao.hidden=true;revisao.value="";document.documentElement.classList.remove("cao-mic-aberto");
    textoMic=null;
  };
  mic.onclick=()=>{
    if(escuta?.ativo())pararLive();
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

  const estadoLive=(s)=>{
    const ativo=escuta?.ativo()??false;
    live.setAttribute("aria-pressed",String(ativo));
    rotular(live,ativo?"Encerrar conversa ao vivo":"Conversar ao vivo com CAO","mic");
    const notas={conectando:"Conectando microfone ao serviço de fala do navegador…",ouvindo:"Ouvindo ao vivo. Fale naturalmente.",respondendo:"CAO está respondendo. O microfone volta após a fala.",repouso:"Microfone desligado. Ao iniciar, o navegador reconhece a voz e a IA recebe só texto; sem WAV.",negado:"Microfone negado ou indisponível. Confira a permissão do navegador.",erro:"Reconhecimento ao vivo indisponível. Tente novamente ou use texto.",indisponivel:"Reconhecimento ao vivo não suportado neste navegador."};
    liveNota.textContent=notas[s]||notas.repouso;
    faseMic=s==="ouvindo"?"gravando":s==="respondendo"?"transcrevendo":s==="conectando"?"permissao":"repouso";
    aplicarFarol();
  };
  escuta=criarEscuta({aoEstado:estadoLive,aoParcial:t=>{liveTexto.hidden=!t;liveTexto.textContent=t;},aoPedido:t=>{
    processandoLive=true;void processarPedido(t,true).finally(()=>{processandoLive=false;tentarRetomar();});
  }});
  function pararLive(){
    escuta.parar();respostaLive=null;cancelar();if(iniciouVozLive)soltarVoz();else voz?.cancelar();iniciouVozLive=false;liveTexto.hidden=true;
  }
  live.onclick=()=>{
    if(escuta.ativo())return pararLive();
    limparMic();cancelar();voz?.cancelar();
    if(!modelo.checked){modelo.checked=true;entrada.maxLength=300;limparTrilha();}
    iniciouVozLive=!vozAtiva&&!pedidoVoz;
    if(escuta.iniciar()&&iniciouVozLive)void ativarVoz(false);
  };
  addEventListener("pagehide",pararLive);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&escuta.ativo())pararLive();});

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
    rotular(camera,"Usar minha câmera","camera"); camera.setAttribute("aria-pressed", "false");
    estadoCamera.textContent = "Câmera desligada. Nenhum vídeo é gravado ou enviado.";
  };
  camera.setAttribute("aria-pressed", "false");
  camera.onclick = async () => {
    if (pedidoCamera || espelho) return soltarCamera();
    const pedido = new AbortController(); pedidoCamera = pedido;
    rotular(camera,"Cancelar câmera","camera"); estadoCamera.textContent = "Preparando o espelho local…";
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
      espelho = novo; rotular(camera,"Desligar câmera","camera"); camera.setAttribute("aria-pressed", "true");
    } catch {
      if (pedidoCamera !== pedido || pedido.signal.aborted) return;
      soltarCamera(); estadoCamera.textContent = "Não consegui ligar a câmera. Nenhum vídeo foi enviado.";
    }
  };
  addEventListener("pagehide", soltarCamera);
  document.addEventListener("visibilitychange", () => { if (document.hidden && (pedidoCamera || espelho)) soltarCamera(); });



  // Motor canônico do CAO (repositório cao), empacotado em agente/motor/. Sem ele a navegação continua.
  const semRosto = () => (pecas.hidden = true, canvas.replaceWith(no("p", { className: "cao-nota", textContent: "O rosto 3D não abriu neste navegador; a navegação continua funcionando." })));
  globalThis.CAO_MONTAGEM = { canvas, base: new URL("agente/motor/", raiz).href, botaoInspecionar: pecas };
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
      b.onclick = () => { focarContexto(url); if (agente.chamar("open_page", { url }).error) dizer("Esse endereço não está no índice do site."); };
      return no("li", {}, b);
    }));
  };
  const rotulos={search_site:"Busca no site",get_project_details:"Detalhes",compare_projects:"Comparação",find_download:"Verificação de download/demo",open_page:"Navegação proposta",highlight_section:"Destaque proposto"};
  const mostrarTrilha=(passos)=>{
    passosEl.replaceChildren(...passos.map(p=>no("li",{},no("strong",{textContent:rotulos[p.nome]}), " · "+({found:p.resultados.length+" resultado(s)",empty:"sem resultado",unconfirmed:"não confirmado",proposed:"proposta"}[p.estado]))));
    trilha.hidden=!passos.length;trilha.querySelector("summary").textContent=passos.length+" ferramenta(s) consultada(s)";
  };
  const aplicarProposta=(p)=>{
    if(!permitidos.has(p.url))return dizer("Esse endereço não está no índice.");
    if(p.nome==="highlight_section"&&aqui().split("#")[0]!==p.url)return dizer("Abra a página antes de destacar.");
    if(p.nome==="highlight_section"&&!agente.chamar("list_sections").sections.includes(p.args.section))return dizer("Seção não encontrada nesta página.");
    focarContexto(p.url);const r=agente.chamar(p.nome,p.args);
    if(r.error)return dizer("Não consegui executar a ação.");
    if(r.highlighted)dizer("Destaquei: "+r.highlighted+".");
    else if(r.navigating)dizer("Abrindo a página.",false);
  };
  const mostrarPropostas=(propostas,texto)=>{
    for(const p of propostas){
      // Somente uma ordem positiva e direta pode autorizar execução automática.
      if(!p.requerClique&&pedidoDeAcao(texto)){aplicarProposta(p);continue;}
      const b=no("button",{type:"button",textContent:p.nome==="open_page"?"Abrir página sugerida":"Destacar: "+p.args.section});
      b.onclick=()=>aplicarProposta(p);acoesEl.append(b);
    }
    acoesEl.hidden=!acoesEl.children.length;
  };
  async function processarPedido(texto,aoVivo=false) {
    if(!texto)return;
    if(!aoVivo)limparMic(true);
    cancelar(); if(!pedidoVoz)voz?.cancelar(); opcoes.replaceChildren();limparTrilha();
    // O visitante já deu a ordem explícita: o índice local decide, mesmo com IA ativada.
    if (!modelo.checked && pedidoDeAcao(texto)) {
      const plano=planejarRoteiro(texto,agente);
      dizer(plano.fala); mostrarOpcoes(plano.opcoes); executar(plano.acoes); return;
    }
    if (modelo.checked) {
      const atual = new AbortController(); consulta = atual; parar.disabled = false;
      dizer("Consultando as ferramentas do site…", false);
      const r = await consultarAgente(texto, { consentiu: true, permitidos, contexto:contextoIA, signal: atual.signal });
      if (consulta !== atual || atual.signal.aborted || !painel.isConnected) return;
      consulta = null; parar.disabled = true; dizer(r.fala);
      mostrarTrilha(r.passos); mostrarOpcoes(r.opcoes.map(f => ({ ...f, titulo: "Abrir fonte: " + f.titulo })));
      if(r.opcoes.length===1)focarContexto(r.opcoes[0].url);
      mostrarPropostas(r.propostas,texto);
      return;
    }
    agente.anotar({ de: "pessoa", texto });
    const plano = planejarRoteiro(texto, agente);
    agente.anotar({ de: "cao", texto: plano.fala });
    dizer(plano.fala);
    mostrarOpcoes(plano.opcoes);
    executar(plano.acoes);
  };
  form.onsubmit=(e)=>{e.preventDefault();const texto=entrada.value.trim();entrada.value="";if(!texto)return;if(escuta.ativo()){escuta.suspender();processandoLive=true;void processarPedido(texto,true).finally(()=>{processandoLive=false;tentarRetomar();});}else void processarPedido(texto);};
  lembrar.onchange = () => {agente.lembrarNestaAba(lembrar.checked);if(lembrar.checked&&contextoIA)focarContexto(contextoIA);else if(!lembrar.checked){sessao.removeItem(CONTEXTO);}};
  // O motor não tem desmontagem: fechar recarrega sem ele.
  fechar.onclick = () => { contextoIA=null;sessao.removeItem(CONTEXTO);pararLive(); limparMic(); cancelar(); soltarVoz(); soltarCamera(); sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false); location.reload(); };

  const volta = agente.retomar(aqui());
  if (volta?.lembrando) lembrar.checked = true;
  if(volta?.navegacao?.confirmed)focarContexto(volta.navegacao.aberto);
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o guia do CAO. O que você procura neste site?");
}
