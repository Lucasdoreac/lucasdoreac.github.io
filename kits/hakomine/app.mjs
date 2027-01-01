import {localInputs,publicUrl,POLICY} from './job.mjs';
const $=id=>document.getElementById(id),form=$('input-form'),input=$('url'),picker=$('files'),drop=$('drop'),queue=$('queue'),status=$('status'),result=$('result');
let files=[],active=null,sequence=0,observedUrl=input.value;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e};
function say(s){status.textContent=s}
function displayQueue(){queue.replaceChildren(...files.map(f=>el('li',f.name+' · '+(f.size/1048576).toFixed(2)+' MiB')))}
function addFiles(list){invalidate('Seleção alterada. Envie uma nova análise.');try{const incoming=Array.from(list);const next=[...files,...incoming];localInputs(next,!!input.value.trim());files=next;displayQueue();say(files.length+' arquivo(s) selecionado(s). Relatório anterior descartado.')}catch(e){say(e.message)}}
function controls(busy){for(const id of ['url','choose','analyze','clear'])$(id).disabled=busy;$('cancel').disabled=!busy;form.setAttribute('aria-busy',String(busy))}
function stop(message){const job=active;if(job){active=null;clearTimeout(job.timer);job.worker.terminate();controls(false)}if(message)say(message)}
function invalidate(message){
 // Synchronous invalidation before validation, including rejected mutations.
 // A late Worker event cannot match a new active job id.
 sequence++;stop();result.hidden=true;
 for(const id of ['verdict','coverage','metrics','packs','issues','limited'])$(id).replaceChildren();
 $('limited').hidden=true;
 if(message)say(message);
}
function render(r){result.hidden=false;$('verdict').textContent=r.status+ ' · Bedrock '+r.target;$('coverage').textContent=r.complete?'Análise estática concluída dentro do escopo.':'Análise parcial ou interrompida — não use como validação final.';
 $('metrics').textContent=r.packCount+' pack(s), '+r.issueCount+' achado(s) · '+r.counts.entries+' entradas ZIP · '+r.counts.completedInputs+'/'+r.counts.inputCount+' arquivos completamente analisados.';
 const packs=$('packs');packs.replaceChildren();for(const p of r.packs){const a=el('article','', 'pack');a.append(el('h4',p.name||'Identidade não validada'),el('p',(p.kind||'Tipo não confirmado')+' · '+(p.version||'Versão não confirmada')+' · '+(p.uuid||'UUID não confirmado')),el('p',(p.source||'')+' / '+(p.root||'')),el('p','Dependências: '+p.dependencyCount));if(p.dependencies.length){const ul=el('ul','');for(const d of p.dependencies)ul.append(el('li',(d.uuid||d.module_name||'Identificador ausente')+' · '+(d.version||'')));a.append(ul)}packs.append(a)}
 if(!r.packs.length)packs.append(el('p','Nenhum pack pôde ser identificado.'));const issues=$('issues');issues.replaceChildren(...r.issues.map(x=>el('li',x.status+' · '+x.code+' · '+x.path+' — '+x.message)));if(!r.issues.length)issues.append(el('li','Nenhum achado nas verificações executadas.'));
 const limited=$('limited');limited.hidden=!r.displayLimited;limited.textContent='Resumo limitado por segurança: contagens totais acima. Linhas e/ou campos de texto foram abreviados; reticências marcam campos cortados.';$('result-heading').focus();say('Relatório disponível. Nenhuma reparação foi feita.')}
$('choose').onclick=()=>picker.click();picker.onchange=()=>{addFiles(picker.files);picker.value=''};
$('clear').onclick=()=>{invalidate('Escolha um arquivo ou endereço para começar.');files=[];input.value='';observedUrl='';displayQueue();input.focus()};
for(const event of ['input','change'])input.addEventListener(event,()=>{if(input.value===observedUrl)return;observedUrl=input.value;invalidate('Endereço alterado. Relatório anterior descartado; analise novamente.');});
$('cancel').onclick=()=>{invalidate('Análise cancelada; nenhum resultado declarado concluído.');$('analyze').focus()};
drop.addEventListener('dragover',e=>{e.preventDefault();if(!active){drop.dataset.drag='';e.dataTransfer.dropEffect='copy'}else e.dataTransfer.dropEffect='none'});
drop.addEventListener('dragleave',e=>{if(!drop.contains(e.relatedTarget))delete drop.dataset.drag});
drop.addEventListener('drop',e=>{e.preventDefault();delete drop.dataset.drag;addFiles(e.dataTransfer.files)});
window.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});window.addEventListener('drop',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
form.addEventListener('submit',e=>{e.preventDefault();invalidate('Verificando entrada. Relatório anterior descartado.');observedUrl=input.value;const url=input.value.trim();try{if(url)publicUrl(url);localInputs(files,!!url)}catch(err){say(err.message);return}
 result.hidden=true;let worker;try{worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})}catch{say('Worker indisponível neste navegador. Não foi executada análise.');return}
 const id=++sequence;controls(true);say('Analisando localmente. Você pode cancelar.');
 const timer=setTimeout(()=>{if(active?.id===id)stop('Prazo de 30 segundos excedido. Análise interrompida sem resultado completo.')},POLICY.jobTimeout);active={worker,id,timer};
 worker.onmessage=e=>{if(active?.id!==id||e.data?.id!==id)return;const message=e.data;stop();if(message.kind==='result')render(message.result);else say(message.message||'Análise interrompida.');};
 worker.onerror=()=>{if(active?.id===id)stop('Worker falhou. Análise incompleta. Nenhuma validação declarada.')};worker.onmessageerror=worker.onerror;
 try{worker.postMessage({id,files,url})}catch{stop('Não foi possível ler os arquivos no Worker.')}
});
window.addEventListener('pagehide',()=>stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop('Análise interrompida ao ocultar a página. Nenhum resultado completo.');});
if(typeof Worker==='function'){controls(false);say('Escolha um arquivo ou endereço para começar.')}else say('Web Worker indisponível. Nenhuma análise será executada.');
