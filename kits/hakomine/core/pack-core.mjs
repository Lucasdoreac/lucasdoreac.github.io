import {inspectManifest,graph,issue,worst,target} from './rules.mjs';
export const LIMITS=Object.freeze({file:25*1024*1024,batch:50*1024*1024,decoded:100*1024*1024,entries:2048,ratio:100,depth:1,manifest:1024*1024,files:64,pathDepth:32,pathSegments:16384,pathChars:512*1024,manifestCount:128,manifestBytes:8*1024*1024,modulesPerManifest:64,dependenciesPerManifest:128,metadataRecords:2048});
class Halt extends Error{constructor(code,message,status='REJECTED'){super(message);this.code=code;this.status=status}}
const fail=(c,m,s)=>{throw new Halt(c,m,s)};
const aborted=s=>{if(s?.aborted)fail('CANCELLED','Análise cancelada, resultados incompletos','REVIEW')};
const unsupported=(m)=>fail('ZIP_UNSUPPORTED',m,'REVIEW');
const dec=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const MiB=1024*1024;
export function safePath(n){
 if(typeof n!=='string'||!n||n.length>1024||n.startsWith('/')||/\p{C}/u.test(n)||/[\\:\x00-\x1f\x7f-\x9f<>|"*?]/u.test(n))fail('PATH','Caminho inseguro');
 const windowsDevice=p=>/^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9]|LPT[1-9])$/i.test(p.split('.')[0].normalize('NFKC').trim());
 const dir=n.endsWith('/'),parts=(dir?n.slice(0,-1):n).split('/');
 if(parts.length>LIMITS.pathDepth)fail('PATH_DEPTH_LIMIT','Profundidade máxima de caminho excedida');
 if(parts.some(p=>!p||p==='.'||p==='..'||/[. ]$/.test(p)||windowsDevice(p)))fail('PATH','Segmento inseguro');
 if(parts.some(p=>p!==p.normalize('NFC')))fail('PATH_NFC','Nome não NFC, escolha manual necessária','REVIEW');
 return n;
}
const key=n=>n.replace(/\/$/,'').normalize('NFC').toUpperCase().toLowerCase();
const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0});
export function crc32(bytes){return (updateCrc(0xffffffff,bytes)^0xffffffff)>>>0}
function updateCrc(c,b){for(const x of b)c=(c>>>8)^crcTable[(c^x)&255];return c}
async function parseZip(bytes,budget,signal){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),N=bytes.length;
 const bound=(p,n,end=N)=>{if(!Number.isSafeInteger(p)||p<0||n<0||p+n>end)fail('ZIP_TRUNCATED','Estrutura ZIP truncada ou sobreposta')};
 const u16=p=>{bound(p,2);return d.getUint16(p,true)},u32=p=>{bound(p,4);return d.getUint32(p,true)};
 let eocd=-1;for(let p=N-22;p>=Math.max(0,N-65557);p--){if(u32(p)===0x06054b50&&p+22+u16(p+20)===N){if(eocd!==-1)fail('ZIP_EOCD','Final ZIP ambíguo');eocd=p}}
 if(eocd<0)fail('ZIP_EOCD','Final ZIP ausente');
 if(u16(eocd+4)||u16(eocd+6)||u16(eocd+8)!==u16(eocd+10))unsupported('ZIP multi-disco');
 const count=u16(eocd+10),cdSize=u32(eocd+12),cd=u32(eocd+16);
 if(count===65535||cdSize===0xffffffff||cd===0xffffffff)unsupported('ZIP64');
 if(!count||cd+cdSize!==eocd)fail('ZIP_CENTRAL','Diretório central inválido');
 if(budget.entries+count>LIMITS.entries)fail('ENTRY_LIMIT','Limite de entradas acumuladas excedido');budget.entries+=count;
 function extras(p,n){const end=p+n;bound(p,n);while(p<end){bound(p,4,end);const id=u16(p),len=u16(p+2);p+=4;bound(p,len,end);if(![0x5455,0x000a,0x7875,0x7855].includes(id))unsupported('Extra ZIP não reconhecido: não interpretar metadados alternativos de nomes/links');p+=len}}
 const list=[],trie={children:new Map()};let p=cd;
 // Cada componente é visitado uma vez. Diretórios implícitos/ explícitos
 // compartilham um nó; nenhum scan de todos os prefixos por arquivo.
 function insertPath(name,dir){
  const parts=name.replace(/\/$/,'').split('/');
  if(budget.pathSegments+parts.length>LIMITS.pathSegments)fail('PATH_SEGMENT_LIMIT','Limite agregado de componentes de caminho excedido');
  if(budget.pathChars+name.length>LIMITS.pathChars)fail('PATH_CHAR_LIMIT','Limite agregado de caracteres de caminho excedido');
  budget.pathSegments+=parts.length;budget.pathChars+=name.length;
  let node=trie;
  for(let i=0;i<parts.length;i++){
   const raw=parts[i],fold=key(raw),last=i===parts.length-1;
   let next=node.children.get(fold);
   if(next&&next.raw!==raw)fail('PATH_COLLISION','Colisão case/NFC em caminho/diretório');
   if(!next){next={raw,children:new Map(),kind:'directory',explicit:false};node.children.set(fold,next)}
   if(!last&&next.kind==='file')fail('PATH_COLLISION','Arquivo conflita com diretório');
   if(last){if(next.explicit)fail('PATH_COLLISION','Colisão de nomes case/NFC');if(!dir&&next.children.size)fail('PATH_COLLISION','Arquivo conflita com diretório');next.kind=dir?'directory':'file';next.explicit=true}
   node=next;
  }
 }
 const pause=async()=>{await new Promise(r=>setTimeout(r,0));aborted(signal)};
 for(let i=0;i<count;i++){aborted(signal);if(i>0&&i%64===0)await pause();bound(p,46,eocd);if(u32(p)!==0x02014b50)fail('ZIP_CENTRAL','Assinatura central inválida');
  const host=u16(p+4)>>8,need=u16(p+6),flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),size=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),disk=u16(p+34),attr=u32(p+38),offset=u32(p+42);
  bound(p+46,nl+xl+cl,eocd);if(disk||[compressed,size,offset].includes(0xffffffff))unsupported('ZIP64 ou multi-disco');
  if(flags&1||flags&64||flags&8192)fail('ZIP_ENCRYPTED','Entrada cifrada');
  if(flags&~(0x800|8|6))unsupported('Flags ZIP não suportadas');
  if(![0,8].includes(method)||need>20)unsupported('Método ou versão ZIP não suportado');
  if(method===0&&(flags&6))unsupported('Flag de compressão inválida para STORE');
  if(!nl||nl>4096)fail('PATH_LENGTH_LIMIT','Nome ZIP vazio ou acima de 4096 bytes');
  const raw=bytes.subarray(p+46,p+46+nl);if(!(flags&0x800)&&raw.some(x=>x>=128))unsupported('Codificação de nome não UTF-8');
  let name;try{name=dec.decode(raw)}catch{fail('PATH_UTF8','Nome ZIP UTF-8 inválido')}safePath(name);extras(p+46+nl,xl);
  const dir=name.endsWith('/'),unix=(attr>>>16)&0xf000;
  if(unix&&unix!==0x8000&&unix!==0x4000)fail('ZIP_LINK','Link/arquivo especial proibido');if((unix===0x4000&&!dir)||(unix===0x8000&&dir)||(attr&16&&!dir))fail('ZIP_TYPE','Tipo de entrada conflita com caminho');
  if(dir&&(compressed||size||crc||method!==0))unsupported('Entrada de diretório não vazia/STORE');
  if(method===0&&compressed!==size)fail('ZIP_SIZE','Tamanhos STORE divergentes');
  if((compressed===0&&size>0)||size>compressed*LIMITS.ratio)fail('ZIP_RATIO','Razão de expansão excede limite');
  if(budget.declared+size>LIMITS.decoded)fail('DECODED_LIMIT','Limite decodificado agregado excedido');budget.declared+=size;
  insertPath(name,dir);
  list.push({name,raw,dir,flags,method,crc,compressed,size,offset,need});p+=46+nl+xl+cl;
 }
 if(p!==eocd)fail('ZIP_CENTRAL','Comprimento central divergente');
 
 const ranges=[];
 for(let i=0;i<list.length;i++){aborted(signal);if(i>0&&i%64===0)await pause();const e=list[i],o=e.offset;bound(o,30,cd);if(u32(o)!==0x04034b50)fail('ZIP_LOCAL','Cabeçalho local inválido');const need=u16(o+4),f=u16(o+6),m=u16(o+8),c=u32(o+14),z=u32(o+18),s=u32(o+22),nl=u16(o+26),xl=u16(o+28);
  const start=o+30+nl+xl;bound(o+30,nl+xl,cd);bound(start,e.compressed,cd);
  if(need!==e.need||f!==e.flags||m!==e.method||!equal(e.raw,bytes.subarray(o+30,o+30+nl)))fail('ZIP_LOCAL_MISMATCH','Cabeçalhos local e central divergem');
  extras(o+30+nl,xl);let end=start+e.compressed;
  if(f&8){if((c&&c!==e.crc)||(z&&z!==e.compressed)||(s&&s!==e.size))fail('ZIP_DESCRIPTOR','Campos locais divergentes');bound(end,12,cd);if(u32(end)===0x08074b50){bound(end,16,cd);end+=4}if(u32(end)!==e.crc||u32(end+4)!==e.compressed||u32(end+8)!==e.size)fail('ZIP_DESCRIPTOR','Descritor de dados inválido');end+=12}
  else if(c!==e.crc||z!==e.compressed||s!==e.size)fail('ZIP_LOCAL_MISMATCH','CRC/tamanhos local e central divergem');
  e.payload=bytes.subarray(start,start+e.compressed);ranges.push([o,end]);
 }
 ranges.sort((a,b)=>a[0]-b[0]);let end=0;for(const r of ranges){if(r[0]!==end)fail('ZIP_OVERLAP','ZIP tem lacuna, prefixo ou sobreposição não suportada');end=r[1]}if(end!==cd)fail('ZIP_OVERLAP','Dados ZIP não contíguos');
 return list;
}
async function decode(e,budget,signal,keep){
 aborted(signal);let used=0,c=0xffffffff;const pieces=[];
 function take(b){aborted(signal);if(used+b.length>e.size||budget.decoded+b.length>LIMITS.decoded)fail('DECODED_LIMIT','Saída efetiva ultrapassa tamanho declarado ou limite');used+=b.length;budget.decoded+=b.length;c=updateCrc(c,b);if(keep)pieces.push(b)}
 if(e.method===0){for(let p=0;p<e.payload.length;p+=65536){take(e.payload.subarray(p,p+65536));if(p>0&&p%1048576===0){await new Promise(r=>setTimeout(r,0));aborted(signal)}}}
 else {let stream;try{stream=new DecompressionStream('deflate-raw')}catch{fail('DECOMPRESS_UNAVAILABLE','Runtime não suporta deflate-raw','REVIEW')}
  const reader=new Blob([e.payload]).stream().pipeThrough(stream).getReader();
  const stop=()=>{void reader.cancel().catch(()=>{})};signal?.addEventListener('abort',stop,{once:true});
  try{while(true){aborted(signal);const {done,value}=await reader.read();aborted(signal);if(done)break;take(value)}}catch(err){if(err instanceof Halt)throw err;fail('DEFLATE_INVALID','Dados deflate inválidos')}
  finally{signal?.removeEventListener('abort',stop);await reader.cancel().catch(()=>{});reader.releaseLock()}
 }
 if(used!==e.size||((c^0xffffffff)>>>0)!==e.crc)fail('ZIP_CRC_SIZE','CRC ou tamanho efetivo divergente');
 if(!keep)return null;const out=new Uint8Array(used);let p=0;for(const b of pieces){out.set(b,p);p+=b.length}return out;
}
async function inspectArchive(bytes,source,ext,depth,budget,signal,packs,issues){
 if(bytes.length>LIMITS.file)fail('FILE_LIMIT','Arquivo acima de 25 MiB');
 const list=await parseZip(bytes,budget,signal),files=new Map(),manifestEntries=[],nested=[];let inspected=true;
 for(const e of list){if(e.dir)continue;const n=e.name.toLowerCase(),isManifest=n==='manifest.json'||n.endsWith('/manifest.json'),isNested=/\.(?:mcpack|mcaddon|zip)$/.test(n);
  if(isManifest){if(e.size>LIMITS.manifest||budget.manifests+1>LIMITS.manifestCount||budget.manifestBytes+e.size>LIMITS.manifestBytes)fail('MANIFEST_LIMIT','Limite de quantidade/tamanho agregado dos manifestos excedido');budget.manifests++;budget.manifestBytes+=e.size;}
  if(isNested&&(depth>=LIMITS.depth||ext!=='.mcaddon'||!n.endsWith('.mcpack')))unsupported('Arquivo aninhado não suportado (apenas .mcpack em .mcaddon, profundidade1)');
  if(isNested&&e.size>LIMITS.file)fail('FILE_LIMIT','Pack aninhado acima de 25 MiB');
  const data=await decode(e,budget,signal,isManifest||isNested);files.set(e.name,true);
  if(isManifest){if(e.name.split('/').at(-1)!=='manifest.json'){inspected=false;issues.push(issue('REVIEW','MANIFEST_CASE',source+'!/'+e.name,'Nome do manifest exige revisão de caixa'));continue}manifestEntries.push({name:e.name,data})}
  if(isNested)nested.push({name:e.name,data});
 }
 if(ext==='.mcpack'&&(manifestEntries.length!==1||manifestEntries[0].name!=='manifest.json'))issues.push(issue('REVIEW','MCPACK_LAYOUT',source,'Esperado único manifesto raiz em .mcpack'));
 const roots=manifestEntries.map(e=>e.name.slice(0,-'manifest.json'.length));
 for(const r of roots)if(roots.some(s=>s!==r&&s.startsWith(r)))issues.push(issue('REVIEW','MANIFEST_NESTED',source,'Raízes de manifesto sobrepostas'));
 for(const m of manifestEntries){const p=inspectManifest(m.data,source,m.name.slice(0,-'manifest.json'.length),files,safePath,budget,LIMITS);packs.push(p);if(!p.complete)inspected=false}
 for(const n of nested){if(!await inspectArchive(n.data,source+'!/'+n.name,'.mcpack',depth+1,budget,signal,packs,issues))inspected=false}
 if(!manifestEntries.length&&!nested.length){inspected=false;issues.push(issue('REJECTED','MANIFEST_MISSING',source,'Nenhum manifesto encontrado'))}
 return inspected;
}
export async function analyzePacks(inputs,{signal}={}){
 const budget={entries:0,declared:0,decoded:0,pathSegments:0,pathChars:0,manifests:0,manifestBytes:0,metadataRecords:0},packs=[],issues=[];let total=0,complete=true,attemptedInputs=0,completedInputs=0;const inputCount=Array.isArray(inputs)?inputs.length:0;
 const finish=()=>{const all=[...issues,...packs.flatMap(p=>p.issues),...graph(packs)];return {scope:'STATIC_MANIFEST_ARCHIVE_ONLY',target:target.release,status:worst(all),complete:complete&&attemptedInputs===inputCount&&completedInputs===inputCount,limits:LIMITS,counts:{compressed:total,...budget,packs:packs.length,inputCount,attemptedInputs,completedInputs,skippedInputs:inputCount-attemptedInputs},packs,issues:all,repairApplied:false,runtimeVerified:false,officialValidatorExecuted:false}};
 try{aborted(signal);
 if(!Array.isArray(inputs)||!inputs.length||inputs.length>LIMITS.files)fail('BATCH_INPUT','Lote vazio ou mais de 64 arquivos');
 const prepared=[];
 for(const f of inputs){aborted(signal);const name=typeof f?.name==='string'?f.name:'';if(!name||name.length>255||/[\\/\x00-\x1f\x7f]/.test(name)||!(/\.(mcpack|mcaddon)$/i.test(name)))fail('FILE_NAME','Nome/extensão de arquivo não suportado');
 safePath(name);const source=f instanceof Blob?f:f.bytes,len=source instanceof Blob?source.size:source instanceof Uint8Array?source.byteLength:source instanceof ArrayBuffer?source.byteLength:-1;
 if(len<0)fail('BATCH_INPUT','Dados devem ser Blob, Uint8Array ou ArrayBuffer');if(len>LIMITS.file||total+len>LIMITS.batch)fail('FILE_LIMIT','Limite 25 MiB por arquivo, 50 MiB lote');total+=len;prepared.push({name,source});}
 const seen=new Set();
 for(const f of prepared){aborted(signal);attemptedInputs++;if(seen.has(key(f.name)))issues.push(issue('REVIEW','INPUT_NAME_DUPLICATE',f.name,'Nome de entrada repetido; identidade de pack avaliada à parte'));seen.add(key(f.name));
  const b=f.source instanceof Blob?new Uint8Array(await f.source.arrayBuffer()):f.source instanceof Uint8Array?new Uint8Array(f.source):new Uint8Array(f.source.slice(0));aborted(signal);
  try{if(await inspectArchive(b,f.name,f.name.toLowerCase().endsWith('.mcpack')?'.mcpack':'.mcaddon',0,budget,signal,packs,issues))completedInputs++;else complete=false}
  catch(e){if(!(e instanceof Halt))throw e;complete=false;issues.push(issue(e.status,e.code,f.name,e.message));if(e.code==='CANCELLED'||e.code.endsWith('LIMIT'))break}
 }
 }catch(e){if(!(e instanceof Halt))throw e;complete=false;issues.push(issue(e.status,e.code,'batch',e.message))}
 return finish();
}
