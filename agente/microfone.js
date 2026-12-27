// Derivado do gravador components/suporte/suporte.js; nenhum áudio sai sem clique explícito.
export const TRANSCRICAO = "https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/avatar/transcribe";
export const MAX_AMOSTRAS = 80000;
export function wavPCM(pcm) {
  const n = Math.min(MAX_AMOSTRAS, pcm.length);
  if (n < 1600) throw new Error("Áudio muito curto.");
  const buf = new ArrayBuffer(44+n*2), v = new DataView(buf);
  const tag = (i,s) => [...s].forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
  tag(0,"RIFF"); v.setUint32(4,36+n*2,true); tag(8,"WAVE"); tag(12,"fmt ");
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);
  v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,pcm[i]||0));v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
  return new Blob([buf],{type:"audio/wav"});
}
export async function converterWav(blob) {
  const contexto = new AudioContext(); let audio;
  try { audio = await contexto.decodeAudioData(await blob.arrayBuffer()); }
  finally { await contexto.close(); }
  const n = Math.min(MAX_AMOSTRAS, Math.floor(audio.duration*16000));
  if(n<1600) throw new Error("Áudio muito curto.");
  const offline=new OfflineAudioContext(1,n,16000), fonte=offline.createBufferSource();
  fonte.buffer=audio;fonte.connect(offline.destination);fonte.start();
  return wavPCM((await offline.startRendering()).getChannelData(0));
}
export function criarGravador({ obter=()=>navigator.mediaDevices.getUserMedia({audio:true,video:false}), Recorder=globalThis.MediaRecorder, converter=converterWav, aoEstado=()=>{}, aoAudio=()=>{} }={}) {
  let atual=null;
  const liberar=t=>{clearTimeout(t?.timer); if(t?.stream){t.stream.getTracks().forEach(x=>x.stop());t.stream=null;}};
  const cancelar=()=>{const t=atual; atual=null; if(t){if(t.rec?.state==="recording"){try{t.rec.stop();}catch{}} liberar(t);t.partes.length=0;} aoEstado("repouso");};
  const parar=()=>{const t=atual;if(t?.rec?.state==="recording"){clearTimeout(t.timer);t.rec.stop();liberar(t);}};
  async function iniciar() {
    cancelar(); const t={partes:[],size:0}; atual=t; aoEstado("permissao");
    try {
      const stream=await obter(); t.stream=stream;
      if(atual!==t){liberar(t);return false;}
      const rec=new Recorder(stream); t.rec=rec;
      rec.ondataavailable=e=>{if(atual===t&&e.data.size){t.size+=e.data.size;if(t.size>2_000_000){cancelar();aoEstado("erro");return;}t.partes.push(e.data);}};
      rec.onerror=()=>{if(atual===t){cancelar();aoEstado("erro");}};
      rec.onstop=async()=>{
        liberar(t); if(atual!==t)return;
        aoEstado("convertendo");
        try {
          const blob=new Blob(t.partes,{type:rec.mimeType});t.partes.length=0;
          const wav=await converter(blob);
          if(atual!==t)return;
          atual=null;aoEstado("pronto");aoAudio(wav);
        } catch {if(atual===t){atual=null;aoEstado("erro");}}
      };
      rec.start();aoEstado("gravando");t.timer=setTimeout(parar,4900);return true;
    } catch {liberar(t);if(atual===t){atual=null;aoEstado("erro");}return false;}
  }
  return {iniciar,parar,cancelar};
}
export async function transcrever(wav,{consentiu,signal,buscar=fetch}={}) {
  if(!consentiu)throw new Error("Autorize o envio do áudio à Cloudflare.");
  if(!(wav instanceof Blob)||wav.type!=="audio/wav"||wav.size<3244||wav.size>160044)throw new Error("Gravação inválida.");
  const limite=AbortSignal.any([signal??new AbortController().signal,AbortSignal.timeout(16000)]);
  limite.throwIfAborted();
  const r=await buscar(TRANSCRICAO,{method:"POST",credentials:"omit",redirect:"error",cache:"no-store",signal:limite,headers:{"Content-Type":"audio/wav","X-CAO-Audio-Consent":"transcribe-pt-BR"},body:wav});
  if(r.status===429)throw new Error("Limite temporário de transcrição. Aguarde um minuto.");
  if(!r.ok)throw new Error("Não consegui transcrever agora. Você pode tentar mais tarde.");
  const d=await r.json();limite.throwIfAborted();
  if(d?.status!=="review_required"||typeof d.transcript!=="string"||!d.transcript.trim()||d.transcript.length>300)throw new Error("Transcrição não pôde ser validada.");
  return d.transcript.trim();
}
