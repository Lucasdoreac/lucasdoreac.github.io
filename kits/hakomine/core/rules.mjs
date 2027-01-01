import target from './target.json' with {type:'json'};
export {target};
const rank={STATIC_OK:0,REPAIRABLE:1,REVIEW:2,REJECTED:3};
export const worst=issues=>issues.reduce((s,x)=>rank[x.status]>rank[s]?x.status:s,'STATIC_OK');
export const issue=(status,code,path,message)=>({status,code,path,message});
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x)&&x!=='00000000-0000-0000-0000-000000000000';
const version=x=>Array.isArray(x)&&x.length===3&&x.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647)?x.join('.'):typeof x==='string'&&/^(0|[1-9]\d{0,9})\.(0|[1-9]\d{0,9})\.(0|[1-9]\d{0,9})$/.test(x)&&x.split('.').every(n=>Number(n)<=2147483647)?x:null;
const cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0};
function jsonStrict(bytes){
 const dec=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});let s=dec.decode(bytes),bom=s.charCodeAt(0)===0xfeff;if(bom)s=s.slice(1);
 const value=JSON.parse(s);
 // Detect duplicate decoded keys and deep structures after syntax validation.
 const tokens=s.match(/"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\]:,]/g)||[];let i=0;
 function walk(depth){if(depth>64)throw Error('profundidade JSON >64');const t=tokens[i++];if(t==='{'){let keys=new Set();if(tokens[i]==='}'){i++;return}while(true){const k=JSON.parse(tokens[i++]);if(keys.has(k))throw Error('chave JSON duplicada');keys.add(k);if(tokens[i++]!==':')throw Error('JSON inválido');walk(depth+1);if(tokens[i++]==='}')return}}
 else if(t==='['){if(tokens[i]===']'){i++;return}while(true){walk(depth+1);if(tokens[i++]===']')return}}}
 walk(0);if(i!==tokens.length)throw Error('JSON ambíguo');return {value,bom};
}
export function inspectManifest(bytes,source,root,files,safePath,budget,limits){
 const path=source+'!/'+root+'manifest.json',issues=[];const pack={source,root,name:null,uuid:null,version:null,kind:null,dependencies:[],identities:[],issues,complete:true};const add=(s,c,m)=>{if(s==='REJECTED')pack.complete=false;issues.push(issue(s,c,path,m))};
 let v;try{const r=jsonStrict(bytes);v=r.value;if(r.bom)add('REPAIRABLE','UTF8_BOM','BOM UTF-8: normalização opcional em futura cópia, sem alteração neste estágio')}catch(e){add('REJECTED','INVALID_JSON','Manifesto JSON inválido/ambíguo ou UTF-8 inválido');return pack}
 if(!obj(v)){add('REJECTED','MANIFEST_OBJECT','Manifesto precisa ser objeto');return pack}
 if(v.format_version!==2){pack.complete=false;add([1,3].includes(v.format_version)?'REVIEW':'REJECTED','FORMAT_UNVERIFIED','Formato não coberto pelo núcleo estável v2; revisão oficial necessária');return pack}
 const h=v.header;if(!obj(h)){add('REJECTED','HEADER','Header ausente ou inválido');return pack}
 if(typeof h.name==='string'&&h.name.trim()&&h.name.length<=256)pack.name=h.name;else add('REJECTED','NAME','Nome obrigatório ausente ou acima de 256 caracteres');
 if(typeof h.description!=='string'||h.description.length>4096)add('REJECTED','DESCRIPTION','Descrição deve ser texto de até 4096 caracteres');
 if(uuid(h.uuid)){pack.uuid=h.uuid;pack.identities.push(h.uuid)}else add('REJECTED','HEADER_UUID','UUID do header inválido');
 pack.version=version(h.version);if(!pack.version)add('REJECTED','HEADER_VERSION','Versão do header inválida');
 const min=version(h.min_engine_version);if(!min)add('REJECTED','MIN_ENGINE','min_engine_version obrigatório e inválido');else if(cmp(min,target.contentEngine.join('.'))>0)add('REVIEW','ENGINE_ABOVE_TARGET','Versão mínima acima do conteúdo-alvo confirmado');else if(cmp(min,target.contentEngine.join('.'))<0)add('REVIEW','ENGINE_OLD','Versão antiga; não elevar automaticamente, pode mudar comandos/schema');
 pack.minEngine=min;pack.rawVersion=pack.version?h.version:null;
 const modules=v.modules;if(!Array.isArray(modules)||!modules.length){add('REJECTED','MODULES','Módulos ausentes');return pack}
 const depsCount=Array.isArray(v.dependencies)?v.dependencies.length:0,capCount=Array.isArray(v.capabilities)?v.capabilities.length:0,records=modules.length+depsCount+capCount;
 if(modules.length>limits.modulesPerManifest||depsCount>limits.dependenciesPerManifest||capCount>64||budget.metadataRecords+records>limits.metadataRecords){add('REJECTED','METADATA_LIMIT','Limite de módulos, dependências ou capacidades excedido');return pack}
 budget.metadataRecords+=records;
 const types=new Set();let scripts=0;
 for(const m of modules){if(!obj(m)){add('REJECTED','MODULE_OBJECT','Módulo inválido');continue}
  if(uuid(m.uuid))pack.identities.push(m.uuid);else add('REJECTED','MODULE_UUID','UUID de módulo inválido');
  if(!version(m.version))add('REJECTED','MODULE_VERSION','Versão de módulo inválida');
  if(!['data','resources','script'].includes(m.type))add('REVIEW','MODULE_TYPE','Tipo de módulo fora do escopo estável BP/RP');
  types.add(m.type);
  if(m.type==='script'){scripts++;if(m.language!=='javascript')add('REVIEW','SCRIPT_LANGUAGE','Linguagem de script não confirmada');try{const ep=safePath(m.entry);if(ep.endsWith('/')||!ep.endsWith('.js')||!files.has(root+ep))add('REVIEW','SCRIPT_ENTRY','Entrada JS exata ausente ou não suportada')}catch{add('REJECTED','SCRIPT_PATH','Entrada de script usa caminho inválido')}}
 }
 pack.kind=types.has('resources')&&!types.has('data')&&!scripts?'RP':!types.has('resources')&&(types.has('data')||scripts)?'BP':'UNKNOWN';
 if(pack.kind==='UNKNOWN'||scripts>1)add('REVIEW','PACK_KIND','Mistura/tipos de módulo fora do escopo confirmado');
 if(v.dependencies!==undefined&&!Array.isArray(v.dependencies))add('REJECTED','DEPENDENCIES','Dependências devem ser lista');
 const deps=new Set();
 for(const d of Array.isArray(v.dependencies)?v.dependencies:[]){if(!obj(d)||Object.hasOwn(d,'uuid')===Object.hasOwn(d,'module_name')){add('REJECTED','DEPENDENCY_SHAPE','Dependência deve ter exatamente um identificador');continue}
  if(Object.hasOwn(d,'uuid')){const ver=version(d.version);if(!uuid(d.uuid)||!ver){add('REJECTED','DEPENDENCY_UUID_VERSION','UUID/versão de dependência inválido');continue}const key=d.uuid.toLowerCase();if(deps.has(key))add('REVIEW','DEPENDENCY_DUPLICATE','Dependência repetida');deps.add(key);pack.dependencies.push({uuid:d.uuid,version:ver,rawVersion:d.version})}
  else {const n=d.module_name,ver=d.version;if(typeof n!=='string'||typeof ver!=='string'||!n||!ver||n.length>128||ver.length>64){add('REJECTED','API_DEPENDENCY','Identificador/versão de API inválido');continue}
   if(deps.has(n))add('REVIEW','DEPENDENCY_DUPLICATE','Dependência repetida');deps.add(n);
   pack.dependencies.push({module_name:n,version:ver});const supported=Object.hasOwn(target.stableModules,n)&&target.stableModules[n].versions.includes(ver);
   if(!supported)add('REVIEW','API_UNVERIFIED','API/versão não confirmada no alvo estável; não substituir automaticamente');
   else if(ver!==target.stableModules[n].latest)add('REVIEW','API_OLD','API estável anterior; revisão de compatibilidade antes de atualizar');
  }
 }
 if(scripts&&!pack.dependencies.some(d=>d.module_name==='@minecraft/server'))add('REVIEW','SCRIPT_SERVER_DEP','Script sem dependência @minecraft/server confirmada');
 if(Array.isArray(v.capabilities)&&v.capabilities.some(x=>typeof x!=='string'||/experimental|editor/i.test(x)))add('REVIEW','CAPABILITIES','Capacidades experimentais ou não confirmadas');
 pack.containsFunctions=[...files.keys()].some(p=>p.startsWith(root)&&p.toLowerCase().endsWith('.mcfunction'));
 return pack;
}
export function graph(packs){
 const ids=new Map(),byPack=new Map(),issues=[];
 for(const p of packs){for(const id of p.identities){const k=id.toLowerCase(),prior=ids.get(k);if(prior)issues.push(issue('REVIEW','UUID_DUPLICATE',p.source+'!/'+p.root,'UUID repetido em '+prior));else ids.set(k,p.source+'!/'+p.root)}if(p.uuid){const key=p.uuid.toLowerCase();if(!byPack.has(key))byPack.set(key,[]);byPack.get(key).push(p)}}
 for(const p of packs)for(const d of p.dependencies.filter(x=>x.uuid)){const matches=byPack.get(d.uuid.toLowerCase())||[],path=p.source+'!/'+p.root; if(!matches.length)issues.push(issue('REVIEW','DEPENDENCY_MISSING',path,'Dependência não fornecida no lote: '+d.uuid));else if(matches.length!==1)issues.push(issue('REVIEW','DEPENDENCY_AMBIGUOUS',path,'Identidade de dependência ambígua'));else if(matches[0]===p)issues.push(issue('REVIEW','DEPENDENCY_SELF',path,'Dependência de si mesma'));else if(matches[0].version!==d.version)issues.push(issue('REVIEW','DEPENDENCY_VERSION_MISMATCH',path,'Versão requerida '+d.version+'; encontrada '+matches[0].version))}
 return issues;
}
