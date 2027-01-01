// Sonda temporária, execução única por PR autorizado. Nenhum áudio, login ou usuário real.
// Chrome nativo em perfil efêmero, CDP por pipe (padrão do webmcp.e2e.mjs).
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const branch='cao-devhk0-migration-probe';
assert.equal(process.env.GITHUB_ACTIONS,'true','execução local proibida');
assert.equal(process.env.GITHUB_EVENT_NAME,'pull_request');
assert.equal(process.env.GITHUB_RUN_ATTEMPT,'1');
assert.equal(process.env.GITHUB_HEAD_REF,branch);
assert.equal(process.env.CAO_ONE_PROBE,'1');
const target='https://cao-suporte-demo.devhk0.workers.dev/api/support/v1/agent';
const origin='https://lucasdoreac.github.io';
const navigation=origin+'/robots.txt'; // origem real HTTPS, sem scripts da página inicial
const profile=mkdtempSync(join(tmpdir(),'cao-live-'));
const p=spawn(process.env.CHROME??'google-chrome',['--headless=new','--remote-debugging-pipe',`--user-data-dir=${profile}`,'--no-first-run','--disable-default-apps'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
const pending=new Map(), network=[];
let serial=0, tail='', session, closed=false, navigationStatus=null;
const closing=new Promise(resolve=>p.once('close',()=>{closed=true;resolve()}));
function rejectPending(error){for(const {reject,timer} of pending.values()){clearTimeout(timer);reject(error)}pending.clear()}
p.once('error',rejectPending);p.once('exit',()=>rejectPending(Error('Chrome encerrou')));
p.stdio[4].on('data',chunk=>{
 try{
  const frames=(tail+chunk.toString('utf8')).split('\0');tail=frames.pop();
  for(const frame of frames){
   if(!frame)continue;
   const m=JSON.parse(frame);const q=pending.get(m.id);
   if(q){pending.delete(m.id);clearTimeout(q.timer);m.error?q.reject(Error('CDP '+q.method)):q.resolve(m.result)}
   else if(m.sessionId===session){
    const n=m.params;
    if(m.method==='Network.requestWillBeSent'&&n.request.url===target)network.push({id:n.requestId,method:n.request.method,kind:'request'});
    if(m.method==='Network.responseReceived'&&n.response.url===navigation&&n.type==='Document')navigationStatus=n.response.status;
    if(m.method==='Network.responseReceived'&&n.response.url===target)network.push({id:n.requestId,kind:'response',status:n.response.status});
    if(m.method==='Network.loadingFailed'&&network.some(e=>e.id===n.requestId))network.push({id:n.requestId,kind:'failed',blocked:!!n.blockedReason,cors:!!n.corsErrorStatus});
   }
  }
 }catch{rejectPending(Error('frame CDP inválido'))}
});
function cdp(method,params={},sessionId=session,ms=15000){
 return new Promise((resolve,reject)=>{
  const id=++serial;
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('prazo CDP '+method))},ms);
  pending.set(id,{resolve,reject,timer,method});
  p.stdio[3].write(JSON.stringify({id,method,params,sessionId:sessionId??undefined})+'\0',error=>{
   if(error&&pending.has(id)){clearTimeout(timer);pending.delete(id);reject(Error('pipe CDP'))}
  });
 })
}
async function evaluate(expression,ms=15000){
 const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},session,ms);
 if(r.exceptionDetails)throw Error('avaliação CDP falhou');
 return r.result.value;
}
let attempt=0, result, passed=false;
try{
 const version=await cdp('Browser.getVersion',{},undefined);
 const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},undefined);
 ({sessionId:session}=await cdp('Target.attachToTarget',{targetId,flatten:true},undefined));
 await cdp('Page.enable');await cdp('Network.enable');
 const nav=await cdp('Page.navigate',{url:navigation});assert.ok(!nav.errorText,'navegação indisponível');
 // Poll só o DOM de navegação; nenhuma repetição de fetch para o provedor.
 const until=Date.now()+15000;
 let state;
 do{
  try{state=await evaluate('({href: location.href, origin: location.origin, ready: document.readyState, secure: isSecureContext})')}catch{}
  if(state?.href===navigation&&state.ready==='complete')break;
  await new Promise(r=>setTimeout(r,100));
 }while(Date.now()<until);
 assert.equal(state?.href,navigation);assert.equal(state?.origin,origin);assert.equal(state?.secure,true);
 assert.equal(state?.ready,'complete');assert.equal(navigationStatus,200,'origem pública não respondeu HTTP200');
 assert.equal(network.filter(e=>e.kind==='request'&&e.method==='POST').length,0,'requisição prévia inesperada');
 // Uma única chamada no contexto de origem legítimo. O navegador gera Origin e preflight.
 attempt=1;
 result=await evaluate(`(async()=>{
  const start=performance.now(), url=${JSON.stringify(target)};
  const enums=new Set(['grounded','no_match','forbidden','method','quota_exhausted','rate_limited','capacity_unavailable','upstream_timeout','model_unavailable','provider_unavailable','incomplete','timeout','cancelled','unavailable']);
  try{
   const r=await fetch(url,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,locale:'pt-BR',text:'O que é HAKO Team?'}),signal:AbortSignal.timeout(22000)});
   let j={}, bytes=0, data=[];const rd=r.body?.getReader();
   if(rd)while(true){const q=await rd.read();if(q.done)break;bytes+=q.value.length;if(bytes>65536){await rd.cancel();throw Error('oversize')}data.push(q.value)}
   if(bytes){const b=new Uint8Array(bytes);let off=0;for(const c of data){b.set(c,off);off+=c.length}try{j=JSON.parse(new TextDecoder().decode(b))}catch{}}
   const validSources=Array.isArray(j.sources)&&j.sources.length>0&&j.sources.every(x=>typeof x?.url==='string'&&x.url.startsWith(${JSON.stringify(origin+'/')}));
   const grounded=validSources&&j.sources.some(x=>x.url===${JSON.stringify(origin+'/hako-team/')})&&typeof j.answer==='string'&&!!j.answer.trim()&&Array.isArray(j.steps)&&j.steps.some(x=>x.tool==='search_site'&&x.status==='found');
   return {http:r.status,status:enums.has(j.status)?j.status:'unknown',synthesis:['model','evidence'].includes(j.synthesis)?j.synthesis:null,grounded:!!grounded,ms:Math.round(performance.now()-start)};
  }catch(e){return {http:null,status:'fetch_failed',grounded:false,ms:Math.round(performance.now()-start)}}
 })()`,28000);
 const posts=network.filter(e=>e.kind==='request'&&e.method==='POST').length;
 const preflights=network.filter(e=>e.kind==='request'&&e.method==='OPTIONS').length;
 console.log(JSON.stringify({chrome:version.product,origin:state.origin,attempt,posts,preflights,result,network:network.map(({id,...e})=>e)}));
 assert.equal(posts,1,'não houve exatamente uma submissão');
 assert.equal(result.http,200);assert.equal(result.status,'grounded');assert.equal(result.grounded,true);passed=true;
}finally{
 console.log(JSON.stringify({probeAttempts:attempt,navigationStatus,gate:passed?'PASS_TEXT_SCOPE':'HOLD'}));
 try{if(!closed)await cdp('Browser.close',{},null,2000)}catch{}
 if(!closed)p.kill('SIGTERM');
 await Promise.race([closing,new Promise(r=>setTimeout(r,3000))]);
 if(!closed)p.kill('SIGKILL');
 await closing;
 rmSync(profile,{recursive:true,force:true,maxRetries:5});
}
