import test from 'node:test';import assert from 'node:assert/strict';
import {wavPCM, criarGravador, transcrever, TRANSCRICAO} from '../agente/microfone.js';
test('WAV PCM 16k mono 5s, cabeçalho e clipping',async()=>{
 const pcm=new Float32Array(90000);pcm[0]=-2;pcm[1]=2;
 const wav=wavPCM(pcm),v=new DataView(await wav.arrayBuffer());
 assert.equal(wav.size,160044);assert.equal(v.getUint32(24,true),16000);assert.equal(v.getUint16(22,true),1);assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(46,true),32767);
 assert.throws(()=>wavPCM(new Float32Array(1599)));
});
test('sem consentimento não transmite; resultado é só texto revisável',async()=>{
 const wav=wavPCM(new Float32Array(2000));let calls=0;
 const buscar=async (url,opt)=>{calls++;assert.equal(url,TRANSCRICAO);assert.equal(opt.headers['X-CAO-Audio-Consent'],'transcribe-pt-BR');assert.equal(opt.body,wav);assert.equal(opt.credentials,'omit');return new Response(JSON.stringify({status:'review_required',transcript:' Quero ver o currículo. '}));};
 await assert.rejects(transcrever(wav,{buscar}));assert.equal(calls,0);
 assert.equal(await transcrever(wav,{consentiu:true,buscar}),'Quero ver o currículo.');assert.equal(calls,1);
});
test('cancelar durante permissão libera trilhas tardias',async()=>{
 let resolve,stops=0,got=0;const g=criarGravador({obter:()=>new Promise(r=>resolve=r),aoAudio:()=>got++});
 const p=g.iniciar();g.cancelar();resolve({getTracks:()=>[{stop(){stops++}}]});assert.equal(await p,false);assert.equal(stops,1);assert.equal(got,0);
});
test('cancelamento da transcrição descarta resposta tardia',async()=>{
 const ctrl=new AbortController(),wav=wavPCM(new Float32Array(2000));let resolve;
 const p=transcrever(wav,{consentiu:true,signal:ctrl.signal,buscar:()=>new Promise(r=>resolve=r)});
 ctrl.abort();resolve(new Response(JSON.stringify({status:'review_required',transcript:'A resposta'})));await assert.rejects(p);
});
test('gravar, parar e liberar antes de converter; cancelar invalida resultado',async()=>{
 let rec,stops=0,resolve,entregas=0;
 class Rec {constructor(){rec=this;this.state='inactive';}start(){this.state='recording';}stop(){this.state='inactive';queueMicrotask(()=>this.onstop());}}
 const g=criarGravador({obter:async()=>({getTracks:()=>[{stop(){stops++;}}]}),Recorder:Rec,converter:()=>new Promise(r=>resolve=r),aoAudio:()=>entregas++});
 await g.iniciar();g.parar();assert.equal(stops,1);await Promise.resolve();g.cancelar();resolve(wavPCM(new Float32Array(2000)));await Promise.resolve();assert.equal(entregas,0);assert.equal(stops,1);
});
