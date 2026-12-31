// Guia do CAO no próprio site: busto 2.5D da arte aprovada e navegação por texto. Voz sintética local e IA somente com consentimento. Sem câmera.
import { criarAgente, enderecos, ORIGEM } from "./ferramentas.js";
import { planejarRoteiro, pedidoDeAcao } from "./planejador.js";
import { consultarAgente } from "./agente-remoto.js";
import { criarVoz } from "./voz.js";
import { criarGravador, transcrever } from "./microfone.js";
import { estadoDoFarol } from "./farol.js";
import { criarEscuta, reconhecimentoNativo } from "./escuta.js";
import { rotular } from "./icones.js";
import { criarBusto } from "./busto/busto.js";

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
  canvas.setAttribute("aria-label", "Busto do CAO");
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
  const botaoVoz = no("button", { type: "button", textContent: "Ativar voz sintética" });
  botaoVoz.setAttribute("aria-pressed", "false");
  const estadoVoz = no("p", { className: "cao-nota", textContent: "Voz experimental Pingo-PTBR (SemFence): baixa o modelo e o runtime, gera a fala neste aparelho, sem enviar o texto. Desativar libera o motor." });
  estadoVoz.setAttribute("role", "status");
  const fechar = no("button", { type: "button", textContent: "Fechar" });
  const live = no("button", { type: "button" });
  live.setAttribute("aria-pressed","false");
  rotular(live,"Conversar ao vivo com CAO","mic");
  live.disabled=!reconhecimentoNativo();
  const mic = no("button", { type: "button", textContent: "Gravar áudio (alternativa)" });
  mic.disabled = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext && window.OfflineAudioContext);
  const liveNota=no("p",{className:"cao-live-nota",textContent: live.disabled?"Seu navegador não oferece reconhecimento ao vivo. Use texto ou gravação alternativa.":"Ao conversar, o navegador reconhece a voz; a IA recebe só a pergunta em texto. Desative a IA para usar o guia local."});
  liveNota.setAttribute("role","status");
  const liveTexto=no("p",{className:"cao-live-texto",hidden:true});liveTexto.setAttribute("aria-live","polite");
  const principal = no("div", { className: "cao-principal" }, live, botaoVoz, fechar);
  rotular(botaoVoz,"Ativar voz sintética","voz");rotular(fechar,"Fechar","fechar");rotular(parar,"Parar consulta","parar");
  const estadoMic = no("p", {className:"cao-nota"}); estadoMic.setAttribute("role","status");
  const previa = no("audio", { controls:true, preload:"metadata", hidden:true });
  previa.setAttribute("aria-label","Ouvir minha gravação local");
  const transcreverBtn=no("button",{type:"button",textContent:"Enviar áudio à Cloudflare e transcrever",hidden:true});
  const revisao=no("textarea",{rows:2,maxLength:300,hidden:true}); revisao.setAttribute("aria-label","Transcrição editável");
  const confirmarMic=no("button",{type:"button",textContent:"Confirmar pergunta e ouvir resposta",hidden:true});
  const descartarMic=no("button",{type:"button",textContent:"Descartar"});
  const micBox=no("div",{className:"cao-mic",hidden:true},estadoMic,previa,transcreverBtn,revisao,confirmarMic,descartarMic);
  const botoes = no("div", { className: "cao-botoes" }, parar);
  const enviar=no("button",{type:"submit"});rotular(enviar,"Pedir","enviar");
  const form = no("form", {}, entrada, enviar);
  const alternativa=no("details",{className:"cao-alternativa"},no("summary",{textContent:"Alternativa de gravação"}),mic);
  const em3d = no("p", { className: "cao-nota" }, no("a", { href: new URL("/cao/", "https://lucasdoreac.github.io").href, textContent: "Ver o CAO em 3D, peça por peça →" }));
  const controles = no("div", { className: "cao-controles" }, liveNota, liveTexto, fala, trilha, acoesEl, opcoes, micBox, form, botoes, alternativa, estadoVoz,
    no("label", {}, modelo, " IA com ferramentas: envia somente a pergunta e contexto público à Cloudflare (sem dados pessoais)"),
    no("label", {}, lembrar, " Lembrar pedidos do guia local nesta aba"),
    no("p", { className: "cao-nota", textContent: "Converse ao vivo ou digite; o guia abre páginas, busca e destaca seções localmente. A IA consulta uma base pública quando autorizada, sem histórico remoto. A voz local é opcional; o texto continua disponível." }), em3d);
  const painel = no("aside", { id: "cao-agente" }, canvas, principal, controles);
  let tokenFarol = 0, cicloFarol = null;
  const desmontarFarol = () => { tokenFarol++; const ciclo = cicloFarol; cicloFarol = null; try { ciclo?.desmontar(); } catch {} };
  painel.setAttribute("aria-label", "Guia do CAO");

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
  let voz = null, pedidoVoz = null, vozAtiva = false, bocaVoz = null, vozOcupada = false;
  let escuta=null, processandoLive=false, respostaLive=null, iniciouVozLive=false;
  const tentarRetomar=()=>{if(escuta?.ativo()&&!processandoLive&&!vozOcupada&&!pedidoVoz&&!respostaLive)escuta.retomar();};
  const atualizarRosto = () => {
    const controle = globalThis.__cao?.aoVivo;
    if (!controle) return;
    if (bocaVoz === null) return controle.parar();
    controle.enviar({ fonte: "voz", boca: bocaVoz, piscada: 0, rx: 0, ry: 0, rz: 0 });
  };
  // As letras mecânicas reais do apresentador já estão no motor; não inventar outro rosto.
  let expressao = "neutro", aplicada = null;
  let contextoFarol="conversa", vozEstado="repouso", farolAplicado=null;
  const aplicarFarol=()=>{
    const motor=globalThis.__cao;
    const alvo=estadoDoFarol({contexto:contextoFarol,voz:vozEstado,mic:faseMic});
    if(farolAplicado!==alvo&&typeof motor?.farol==="function"){motor.farol(alvo);farolAplicado=alvo;}
  };
  const aplicarExpressao = () => {
    const motor = globalThis.__cao;
    const alvo = expressao;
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

  // Busto 2.5D: a mesma interface que o painel já usava, sem baixar o motor 3D. Sem a arte, a navegação continua.
  const semRosto = () => canvas.replaceWith(no("p", { className: "cao-nota", textContent: "O busto do CAO não abriu neste navegador; a navegação continua funcionando." }));
  const busto = criarBusto(canvas);
  globalThis.__cao = busto;
  busto.pronto.then(() => {
    aplicada = null; farolAplicado = null; aplicarExpressao(); aplicarFarol(); atualizarRosto();
    if (window.location.pathname === "/" && painel.isConnected && canvas.isConnected) {
      const token = ++tokenFarol;
      void import("./farol-decorativo.js").then(async (farol) => {
        if (token !== tokenFarol || !painel.isConnected || !canvas.isConnected || window.location.pathname !== "/") return;
        const ciclo = farol.criarLifecycleFarolLancador();
        cicloFarol = ciclo;
        const montado = await ciclo.montarDepoisDe({ pronto: Promise.resolve(), canvas, raiz: painel });
        if (!montado || token !== tokenFarol || !painel.isConnected) {
          ciclo.desmontar();
          if (cicloFarol === ciclo) cicloFarol = null;
        }
      }).catch(() => {});
    }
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
  fechar.onclick = () => { desmontarFarol(); contextoIA=null;sessao.removeItem(CONTEXTO);pararLive(); limparMic(); cancelar(); soltarVoz(); sessao.removeItem(CHAVE_ABERTO); agente.lembrarNestaAba(false); location.reload(); };

  const volta = agente.retomar(aqui());
  if (volta?.lembrando) lembrar.checked = true;
  if(volta?.navegacao?.confirmed)focarContexto(volta.navegacao.aberto);
  dizer(volta?.navegacao?.confirmed ? `Chegamos: ${document.title.split(/ [·|] /)[0]}.` : "Oi. Sou o guia do CAO. O que você procura neste site?");
}
