// Suporte CAO — base Muse v2: POST /api/support/chat.
// {messages, locale:"pt-BR", consent:true, media?:{mime,data}}
// Sem transmissão automática, armazenamento local ou respostas simuladas.
const LIM = { png: 98304, wav: 320044, lado: 768, mensagem: 800 };
const origemPublica = 'lucasdoreac.github.io';
const utf8 = new TextEncoder();
function validaMidia(buf,mime) {
  const v = new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
  if(mime==='image/png') {
    if(buf.length<57||buf.length>LIM.png||![137,80,78,71,13,10,26,10].every((b,i)=>buf[i]===b))throw new Error('PNG inválido ou acima de 96 KiB.');
    const w=v.getUint32(16),h=v.getUint32(20);
    if(!w||!h||w>LIM.lado||h>LIM.lado||buf[24]!==8||![2,6].includes(buf[25]))throw new Error('Use PNG RGB/RGBA de 8 bits, até 768 × 768.');
    for(let i=8;i+12<=buf.length;) {
      const n=v.getUint32(i),tipo=String.fromCharCode(...buf.subarray(i+4,i+8));
      if(i+n+12>buf.length||!['IHDR','IDAT','IEND'].includes(tipo))throw new Error('PNG contém metadados ou formato não aceito. Exporte uma cópia simples.');
      if(tipo==='IEND' && i+n+12===buf.length)return;
      i+=n+12;
    }
    throw new Error('PNG incompleto.');
  }
  if(mime==='audio/wav') {
    const tag=(a,b)=>String.fromCharCode(...buf.subarray(a,b));
    if(buf.length<3244||buf.length>LIM.wav||buf.length%2||tag(0,4)!=='RIFF'||tag(8,16)!=='WAVEfmt '||tag(36,40)!=='data'||v.getUint32(4,true)!==buf.length-8||v.getUint32(16,true)!==16||v.getUint16(20,true)!==1||v.getUint16(22,true)!==1||v.getUint32(24,true)!==16000||v.getUint32(28,true)!==32000||v.getUint16(32,true)!==2||v.getUint16(34,true)!==16||v.getUint32(40,true)!==buf.length-44)throw new Error('Use WAV PCM mono, 16 kHz, 16 bits, entre 0,1 e 10 segundos.');
    return;
  }
  throw new Error('Use apenas PNG ou WAV.');
}
function base64(buf) {
  let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
  return btoa(bin);
}
export function montarSuporte(raiz,{endpoint=''}={}) {
  const msgs=[]; let ctrl=null, ultima='', gravacao=null, geracaoAudio=0, solicitandoAudio=false;
  raiz.innerHTML = `<button type="button" class="cao-suporte-lancador" data-abrir aria-expanded="false" aria-controls="cao-suporte-painel">
    <img src="/marca/cao-avatar-512.webp" alt="" width="48" height="48" decoding="async"><span><small>CAO · suporte técnico</small><strong>Conversar com CAO</strong></span></button>
  <dialog id="cao-suporte-painel" data-painel popover="manual" aria-labelledby="cao-suporte-titulo">
    <header class="cao-suporte-topo"><img src="/marca/cao-avatar-512.webp" alt="" width="56" height="56">
      <div><p class="cao-suporte-kicker">ASSISTENTE AUTOMÁTICO</p><h2 id="cao-suporte-titulo">CAO, suporte técnico</h2><a href="/cao/">Conhecer o CAO em 3D</a></div>
      <button type="button" data-fechar aria-label="Fechar suporte">×</button></header>
    <div class="cao-suporte-corpo">
      <p class="cao-suporte-intro">Pergunte sobre os projetos, instalação, documentação e formas de contribuir. Para orçamento ou contratação, <a href="/#contato">fale com Hako</a>.</p>
      <div role="log" aria-live="polite" aria-relevant="additions" data-log tabindex="0" aria-label="Histórico da conversa"></div>
      <p role="status" data-estado class="cao-suporte-estado">Escolha uma pergunta para começar.</p>
      <form data-form method="post" aria-labelledby="cao-suporte-titulo">
        <label for="cao-suporte-msg">Mensagem</label>
        <textarea id="cao-suporte-msg" name="mensagem" data-entrada rows="2" maxlength="800" required autocomplete="off" aria-describedby="cao-suporte-privacidade"></textarea>
        <label for="cao-suporte-anexo">Anexar PNG ou WAV (opcional)</label>
        <input id="cao-suporte-anexo" name="anexo" type="file" accept="image/png,audio/wav,.wav" data-anexo aria-describedby="cao-suporte-midia">
        <p id="cao-suporte-midia" class="cao-suporte-ajuda">PNG simples até 96 KiB e 768 × 768; WAV PCM mono, 16 kHz, até 10 s.</p>
        <div class="cao-suporte-acoes"><button type="button" data-gravar hidden>Gravar áudio</button><button type="button" data-parar hidden>Parar gravação</button><span data-gravacao role="status"></span></div>
        <p id="cao-suporte-privacidade" class="cao-suporte-ajuda">Não envie senhas, documentos, dados pessoais ou informações de terceiros. A solicitação segue ao Cloudflare Workers AI para gerar a resposta. Esta interface não salva o histórico.</p>
        <label class="cao-suporte-consentimento"><input type="checkbox" name="consentimento" data-consentimento required> Autorizo enviar esta solicitação à Cloudflare.</label>
        <div class="cao-suporte-acoes"><button type="submit" class="cao-suporte-enviar" data-enviar>Enviar pergunta</button><button type="button" data-cancelar disabled>Cancelar</button></div>
      </form>
      <div class="cao-suporte-acoes cao-suporte-secundarias"><button type="button" data-voz disabled>Ouvir resposta</button><button type="button" data-limpar>Limpar conversa</button></div>
    </div>
  </dialog>`;
  const q=s=>raiz.querySelector(s), painel=q('[data-painel]'),lancador=q('[data-abrir]'),form=q('[data-form]'),log=q('[data-log]'),estado=q('[data-estado]'),entrada=q('[data-entrada]'),consent=q('[data-consentimento]'),anexo=q('[data-anexo]'),enviar=q('[data-enviar]'),cancelar=q('[data-cancelar]'),voz=q('[data-voz]');
  const nativo=typeof painel.showPopover==='function';
  if(!nativo)painel.removeAttribute('popover');
  let aberto=false;
  function abrir() {
    if(aberto)return;aberto=true;
    if(nativo)painel.showPopover();else painel.show();
    lancador.setAttribute('aria-expanded','true');entrada.focus();
  }
  function fechar() {
    if(!aberto)return;aberto=false;descartarGravacao();
    if(nativo)painel.hidePopover();else painel.close();
    lancador.setAttribute('aria-expanded','false');lancador.focus();
  }
  lancador.onclick=()=>aberto?fechar():abrir();
  q('[data-fechar]').onclick=fechar;
  painel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();fechar();}});
  function mostrar(quem,texto,fontes=[]) {
    const p=document.createElement('p');p.className=quem==='Você'?'cao-suporte-usuario':'cao-suporte-resposta';
    const label=document.createElement('strong');label.textContent=quem;p.append(label,document.createTextNode(texto));
    const lista=document.createElement('ul');
    for(const f of Array.isArray(fontes)?fontes:[]) {
      try {const u=new URL(f.url);if(u.protocol!=='https:'||u.hostname!==origemPublica||u.username||u.password||u.port)continue;
        const li=document.createElement('li'),a=document.createElement('a');a.href=u.href;a.textContent=String(f.title).slice(0,120);a.rel='noopener';li.append(a);lista.append(li);
      }catch{/* URL não autorizada. */}
    }
    if(lista.children.length)p.append(lista);log.append(p);log.scrollTop=log.scrollHeight;
  }
  function estadoMsg(s){estado.textContent=s;}
  function limpar(){
    ctrl?.abort();descartarGravacao();
    msgs.length=0;log.replaceChildren();ultima='';voz.disabled=true;entrada.value='';anexo.value='';consent.checked=false;
    if('speechSynthesis' in window) speechSynthesis.cancel();estadoMsg('Conversa limpa.');
  }
  q('[data-limpar]').onclick=limpar;
  cancelar.onclick=()=>ctrl?.abort();
  voz.onclick=()=>{if(!ultima||!('speechSynthesis' in window))return;speechSynthesis.cancel();const fala=new SpeechSynthesisUtterance(ultima);fala.lang='pt-BR';speechSynthesis.speak(fala);};
  entrada.addEventListener('input',()=>{consent.checked=false;});
  anexo.addEventListener('change',()=>{consent.checked=false;});
  async function media(){
    const f=anexo.files[0];if(!f)return undefined;
    const mime=f.type==='image/png'?'image/png':(['audio/wav','audio/x-wav'].includes(f.type)||f.name.toLowerCase().endsWith('.wav'))?'audio/wav':'';
    if(!mime||f.size>(mime==='image/png'?LIM.png:LIM.wav))throw new Error('Formato ou tamanho do anexo não permitido.');
    const buf=new Uint8Array(await f.arrayBuffer());validaMidia(buf,mime);return {mime,data:base64(buf)};
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(ctrl||gravacao||solicitandoAudio||!form.reportValidity())return;
    const texto=entrada.value.trim();if(!texto||texto.length>LIM.mensagem){estadoMsg('Digite até 800 caracteres.');return;}
    if(!endpoint){estadoMsg('Atendimento ainda não conectado. Nenhuma resposta foi simulada.');return;}
    const controlador=new AbortController();ctrl=controlador;enviar.disabled=true;cancelar.disabled=false;consent.checked=false;estadoMsg('Enviando…');
    try{
      const m=await media();const historico=[...msgs.slice(-8),{role:'user',content:texto}];
      const corpo={messages:historico,locale:'pt-BR',consent:true};if(m)corpo.media=m;
      let encoded=JSON.stringify(corpo);
      while(utf8.encode(encoded).length>(m?450000:8192)&&historico.length>1){historico.splice(0,2);encoded=JSON.stringify(corpo);}
      if(utf8.encode(encoded).length>(m?450000:8192))throw new Error('Solicitação excede o limite.');
      controlador.signal.throwIfAborted();
      const r=await fetch(endpoint,{method:'POST',signal:controlador.signal,headers:{'content-type':'application/json'},body:encoded,cache:'no-store',credentials:'omit',redirect:'error'});
      const d=await r.json().catch(()=>null);controlador.signal.throwIfAborted();
      if(r.status===429){estadoMsg('Limite temporário do atendimento. Tente novamente mais tarde.');return;}
      if(!r.ok||!d||!['generated','documented','no_match'].includes(d.status)||typeof d.answer!=='string'||d.answer.length>800)throw new Error('Resposta indisponível.');
      mostrar('Você',texto);const kind=d.status==='generated'?'CAO · IA':d.status==='documented'?'CAO · documentação':'CAO · sem correspondência';
      mostrar(kind,d.answer,d.sources);msgs.splice(0,msgs.length,...historico,{role:'assistant',content:d.answer});ultima=d.answer;voz.disabled=!('speechSynthesis' in window);
      entrada.value='';anexo.value='';estadoMsg(d.status==='generated'?'Resposta gerada com base pública.':d.status==='documented'?'Resposta baseada na documentação.':'Não encontrei uma orientação verificável.');
    }catch(err){estadoMsg(err.name==='AbortError'?'Envio cancelado.':'Não consegui atender a solicitação. Confira o anexo e tente mais tarde. Nenhuma resposta foi simulada.');}
    finally{if(ctrl===controlador){ctrl=null;enviar.disabled=false;cancelar.disabled=true;}}
  });
  // O microfone só é acionado por gesto. Gravação é local, convertida em WAV,
  // anexada para revisão e enviada somente em um segundo gesto com consentimento.
  const gravar=q('[data-gravar]'),parar=q('[data-parar]'),estadoGravacao=q('[data-gravacao]');
  function descartarGravacao(){
    geracaoAudio++;if(gravacao?.state==='recording')gravacao.stop();estadoGravacao.textContent='';
  }
  if(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.AudioContext&&window.OfflineAudioContext){
    gravar.hidden=false;
    gravar.onclick=async()=>{
      if(gravacao||ctrl||solicitandoAudio)return;
      let stream, timer;const token=++geracaoAudio;solicitandoAudio=true;gravar.disabled=true;enviar.disabled=true;
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        solicitandoAudio=false;if(token!==geracaoAudio){stream.getTracks().forEach(t=>t.stop());gravar.disabled=false;enviar.disabled=!!ctrl;return;}
        const partes=[];gravacao=new MediaRecorder(stream);const recorder=gravacao;parar.hidden=false;estadoGravacao.textContent='Gravando no seu dispositivo…';
        gravacao.ondataavailable=e=>{if(e.data.size)partes.push(e.data);};
        gravacao.onstop=async()=>{
          clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());parar.hidden=true;
          try{
            if(token!==geracaoAudio)return;
            const contexto=new AudioContext();let audio;
            try{audio=await contexto.decodeAudioData(await new Blob(partes,{type:recorder.mimeType}).arrayBuffer());}finally{await contexto.close();}
            const n=Math.min(160000,Math.floor(audio.duration*16000));if(n<1600)throw new Error('Áudio curto.');
            const offline=new OfflineAudioContext(1,n,16000), fonte=offline.createBufferSource();fonte.buffer=audio;fonte.connect(offline.destination);fonte.start();const pcm=(await offline.startRendering()).getChannelData(0);
            const buf=new ArrayBuffer(44+n*2),v=new DataView(buf),tag=(i,s)=>[...s].forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
            tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);
            for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,pcm[i]));v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
            if(token!==geracaoAudio)return;
            const dt=new DataTransfer();dt.items.add(new File([buf],'gravacao-cao.wav',{type:'audio/wav'}));anexo.files=dt.files;consent.checked=false;estadoGravacao.textContent='Gravação anexada localmente. Revise e autorize o envio.';
          }catch{if(token===geracaoAudio)estadoGravacao.textContent='Não foi possível converter. Você pode anexar um WAV compatível.';}
          finally{gravacao=null;gravar.disabled=false;enviar.disabled=!!ctrl;}
        };
        gravacao.start();timer=setTimeout(()=>{if(gravacao?.state==='recording')gravacao.stop();},9500);
      }catch{stream?.getTracks().forEach(t=>t.stop());solicitandoAudio=false;gravacao=null;gravar.disabled=false;enviar.disabled=!!ctrl;parar.hidden=true;estadoGravacao.textContent='Microfone indisponível ou não autorizado.';}
    };
    parar.onclick=()=>{if(gravacao?.state==='recording')gravacao.stop();};
  }
}
