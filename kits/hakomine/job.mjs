import {analyzePacks,LIMITS,safePath} from './core/pack-core.mjs';
export const POLICY=Object.freeze({hosts:Object.freeze(['raw.githubusercontent.com','lucasdoreac.github.io']),downloadTimeout:12000,jobTimeout:30000,reportBytes:256*1024,issues:100,packs:64,deps:32});
const ext=/\.(mcpack|mcaddon)$/i;
export function publicUrl(raw){
 if(typeof raw!=='string'||raw.length>2048||!/^https:\/\//i.test(raw)||/\s|[\\?#]/u.test(raw)||/%(?:2f|5c|2e|00|25)/i.test(raw))throw Error('Use endereço HTTPS direto, sem parâmetros, fragmentos ou credenciais.');
 let u;try{u=new URL(raw)}catch{throw Error('Endereço inválido.')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||!POLICY.hosts.includes(u.hostname)||u.search||u.hash)throw Error('Origem não permitida. Baixe o arquivo no seu navegador e solte aqui.');
 if(raw.includes('/../')||raw.includes('/./')||u.pathname.includes('//'))throw Error('Caminho URL ambíguo.');
 const parts=u.pathname.split('/').slice(1);if(u.hostname==='raw.githubusercontent.com'&&parts.length<4)throw Error('Use a URL Raw direta do arquivo público.');
 let name;try{name=decodeURIComponent(parts.at(-1));safePath(name)}catch{throw Error('Nome de arquivo inválido.')}
 if(!ext.test(name)||name.length>255||name.includes('/'))throw Error('URL deve apontar diretamente para .mcpack ou .mcaddon.');
 return {href:u.href,name};
}
export function localInputs(files,hasUrl=false){
 if(!Array.isArray(files)||files.length+Number(hasUrl)>LIMITS.files||(!files.length&&!hasUrl))throw Error('Selecione de 1 a 64 arquivos ou um endereço.');
 let bytes=0;for(const f of files){if(!(f instanceof Blob)||typeof f.name!=='string'||f.name.length>255||!ext.test(f.name)||f.name.includes('/'))throw Error('Selecione somente .mcpack ou .mcaddon.');safePath(f.name);if(f.size>LIMITS.file||(bytes+=f.size)>LIMITS.batch)throw Error('Limite: 25 MiB por arquivo, 50 MiB por lote.');}return bytes;
}
export async function fetchPublic(raw,maxBytes,{fetcher=fetch,signal}={}){
 const {href,name}=publicUrl(raw);if(maxBytes<=0||maxBytes>LIMITS.file)throw Error('Limite de download inválido.');
 const ctl=new AbortController(),stop=()=>ctl.abort();signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
 const timer=setTimeout(stop,POLICY.downloadTimeout);let reader;
 try{
  const response=await fetcher(href,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctl.signal});
  if(ctl.signal.aborted)throw Error('Download cancelado ou expirado.');
  if(!response.ok||response.redirected||response.url!==href||!['cors','basic'].includes(response.type)||!response.body)throw Error('Download direto indisponível.');
  const declared=response.headers.get('content-length');if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes))throw Error('Arquivo remoto supera limite.');
  reader=response.body.getReader();const bytes=new Uint8Array(maxBytes);let size=0;
  while(true){if(ctl.signal.aborted)throw Error('Download cancelado ou expirado.');const {done,value}=await reader.read();if(ctl.signal.aborted)throw Error('Download cancelado ou expirado.');if(done)break;
   if(!(value instanceof Uint8Array)||size+value.byteLength>maxBytes)throw Error('Arquivo remoto supera limite.');
   bytes.set(value,size);size+=value.byteLength;
  }
  return {name,bytes:new Blob([bytes.subarray(0,size)])};
 }catch{throw Error('Não foi possível baixar pelo limite, prazo, CORS ou resposta direta. Baixe o .mcpack/.mcaddon e solte aqui.')}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);ctl.abort();if(reader){await reader.cancel().catch(()=>{});reader.releaseLock();}}
}
const statuses=new Set(['STATIC_OK','REPAIRABLE','REVIEW','REJECTED']);
export function compactReport(r){
 let clippedFields=0;
 const text=(x,n=256)=>{
  if(typeof x!=='string')return null;
  if(x.length<=n)return x;
  clippedFields++;let end=n-1;
  // Do not cut a Unicode surrogate pair at the truncation boundary.
  if(end>0&&/[\uD800-\uDBFF]/.test(x[end-1])&&/[\uDC00-\uDFFF]/.test(x[end]))end--;
  return x.slice(0,end)+'…';
 };
 const issues=r.issues.slice(0,POLICY.issues).map(i=>({status:statuses.has(i.status)?i.status:'REVIEW',code:text(i.code,80),path:text(i.path,300),message:text(i.message,300)}));
 const packs=r.packs.slice(0,POLICY.packs).map(p=>({name:text(p.name),uuid:text(p.uuid,36),version:text(p.version,40),kind:text(p.kind,20),source:text(p.source,300),root:text(p.root,200),complete:!!p.complete,minEngine:text(p.minEngine,40),dependencyCount:p.dependencies.length,dependencies:p.dependencies.slice(0,POLICY.deps).map(d=>({uuid:text(d.uuid,36),module_name:text(d.module_name,128),version:text(d.version,64)}))}));
 const report={scope:'STATIC_MANIFEST_ARCHIVE_ONLY',status:statuses.has(r.status)?r.status:'REVIEW',target:r.target,complete:!!r.complete,counts:r.counts,packCount:r.packs.length,issueCount:r.issues.length,packs,issues,clippedFields,displayLimited:clippedFields>0||r.issues.length>issues.length||r.packs.length>packs.length||packs.some(p=>p.dependencyCount>p.dependencies.length),repairApplied:false,runtimeVerified:false,officialValidatorExecuted:false};
 const bytes=()=>new TextEncoder().encode(JSON.stringify(report)).length;
 while(bytes()>POLICY.reportBytes&&(report.packs.length||report.issues.length)){report.displayLimited=true;if(report.packs.length)report.packs.pop();else report.issues.pop();}
 if(bytes()>POLICY.reportBytes)throw Error('Resumo excede limite.');
 return report;
}
export async function runJob({files,url},{fetcher=fetch,signal}={}){
 const direct=url?publicUrl(url):null;const total=localInputs(files,!!direct);const inputs=[...files];
 if(direct)inputs.push(await fetchPublic(direct.href,Math.min(LIMITS.file,LIMITS.batch-total),{fetcher,signal}));
 if(signal?.aborted)throw Error('Análise cancelada.');
 return compactReport(await analyzePacks(inputs,{signal}));
}
