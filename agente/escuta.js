// Reconhecimento contínuo pelo serviço de fala do navegador. Sem WAV/POST do site.
// A API pode usar serviço remoto do navegador: o usuário é avisado antes do gesto.
export const reconhecimentoNativo = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export function criarEscuta({Reconhecimento=reconhecimentoNativo(), aoEstado=()=>{}, aoParcial=()=>{}, aoPedido=()=>{}, agenda=(f)=>setTimeout(f,180), desagenda=clearTimeout}={}) {
  let ativo=false, ouvindo=false, sessao=null, timer=null, falhas=0;
  const liberar=()=>{const s=sessao;sessao=null;if(s){s.onstart=s.onresult=s.onerror=s.onend=null;try{s.abort();}catch{}}};
  const limparTimer=()=>{if(timer!==null){desagenda(timer);timer=null;}};
  const parar=()=>{ativo=false;ouvindo=false;limparTimer();liberar();aoParcial("");aoEstado("repouso");};
  function suspender(){ouvindo=false;limparTimer();liberar();if(ativo)aoEstado("respondendo");}
  function abrir(){
    if(!ativo||!ouvindo||sessao)return;
    if(!Reconhecimento){parar();aoEstado("indisponivel");return;}
    let s;try{s=new Reconhecimento();sessao=s;s.lang="pt-BR";s.continuous=true;s.interimResults=true;s.maxAlternatives=1;}catch{parar();aoEstado("indisponivel");return;}
    const atual=()=>ativo&&ouvindo&&sessao===s;
    s.onstart=()=>{if(atual()){falhas=0;aoEstado("ouvindo");}};
    s.onresult=e=>{
      if(!atual())return;
      let final="",parcial="";
      for(let i=e.resultIndex??0;i<e.results.length;i++){
        const r=e.results[i];const t=(r[0]?.transcript??"").trim();if(!t)continue;
        if(r.isFinal)final+=(final?" ":"")+t;else parcial+=(parcial?" ":"")+t;
      }
      if(final){aoParcial(final.slice(0,300));suspender();aoPedido(final.slice(0,300));}
      else if(parcial)aoParcial(parcial.slice(0,300));
    };
    s.onerror=e=>{
      if(!atual())return;
      if(e.error==="no-speech"||e.error==="aborted")return;
      parar();aoEstado(["not-allowed","service-not-allowed","audio-capture"].includes(e.error)?"negado":"erro");
    };
    s.onend=()=>{
      if(!atual())return;
      liberar();if(++falhas>4){parar();aoEstado("erro");return;}
      timer=agenda(()=>{timer=null;abrir();});
    };
    try{aoEstado("conectando");s.start();}catch{parar();aoEstado("erro");}
  }
  function iniciar(){if(!Reconhecimento){aoEstado("indisponivel");return false;}if(ativo)return true;ativo=true;ouvindo=true;falhas=0;abrir();return ativo;}
  function retomar(){if(!ativo||ouvindo)return;ouvindo=true;aoParcial("");abrir();}
  return {iniciar,parar,suspender,retomar,ativo:()=>ativo,disponivel:!!Reconhecimento};
}
