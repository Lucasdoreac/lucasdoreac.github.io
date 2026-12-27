// Contrato da rota agente-v1: o modelo decide ferramentas públicas; o navegador valida
// resultados e propostas. Nunca executa instruções vindas de texto livre da resposta.
export const AGENTE_V1="https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/v1/agent";
const ferramentas=new Set(["search_site","get_project_details","compare_projects","find_download","open_page","highlight_section"]);
const estados=new Set(["found","empty","unconfirmed","proposed"]);
const vazio=fala=>({fala,opcoes:[],passos:[],propostas:[]});
const curta=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
export function validarResposta(d,permitidos){
  if(!["grounded","no_match"].includes(d?.status)||!curta(d.answer,2000)||!Array.isArray(d.steps)||!d.steps.length||d.steps.length>5||!Array.isArray(d.sources)||!Array.isArray(d.proposals)||d.proposals.length>1)return null;
  const observados=new Set(),passos=[];
  for(const p of d.steps){
    if(!ferramentas.has(p?.tool)||!estados.has(p.status)||!Array.isArray(p.results)||p.results.length>6)return null;
    const results=[];
    for(const r of p.results){
      if(!permitidos.has(r?.url)||!curta(r.title,200))return null;
      observados.add(r.url);results.push({titulo:r.title,url:r.url});
    }
    passos.push({nome:p.tool,estado:p.status,resultados:results});
  }
  const vistas=new Set(),opcoes=[];
  if(d.sources.length>15)return null;
  for(const f of d.sources){
    if(!permitidos.has(f?.url)||!observados.has(f.url)||!curta(f.title,200))return null;
    if(!vistas.has(f.url)){vistas.add(f.url);opcoes.push({titulo:f.title,url:f.url});}
  }
  const propostas=[];
  for(const p of d.proposals){
    if(!permitidos.has(p?.url)||!observados.has(p.url)||typeof p.requerClique!=="boolean"||!p.args||typeof p.args!=="object"||Array.isArray(p.args)||Object.keys(p.args).length!==1)return null;
    if(p.nome==="open_page"&&p.args.url===p.url)propostas.push({nome:p.nome,args:{url:p.url},url:p.url,requerClique:p.requerClique});
    else if(p.nome==="highlight_section"&&curta(p.args.section,100))propostas.push({nome:p.nome,args:{section:p.args.section},url:p.url,requerClique:p.requerClique});
    else return null;
    if(!passos.some(x=>x.nome===p.nome&&x.estado==="proposed"&&x.resultados.some(r=>r.url===p.url)))return null;
  }
  return {fala:d.answer,opcoes,passos,propostas};
}
export async function consultarAgente(texto,{consentiu,permitidos,contexto,signal,buscar=fetch}={}){
  if(!consentiu)return vazio("Autorize a IA antes de enviar a pergunta.");
  if(!curta(texto,300))return vazio("Escreva uma pergunta de até 300 caracteres.");
  const limite=AbortSignal.any([signal??new AbortController().signal,AbortSignal.timeout(22000)]);
  try{
    limite.throwIfAborted();
    const body={locale:"pt-BR",consent:true,text:texto.trim()};
    if(permitidos.has(contexto))body.context=contexto;
    const r=await buscar(AGENTE_V1,{method:"POST",credentials:"omit",cache:"no-store",redirect:"error",signal:limite,headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    if(r.status===429)return vazio("Limite da IA atingido. O guia local continua disponível.");
    if(!r.ok)return vazio("Não consegui concluir esse plano agora. O guia local continua disponível.");
    const d=await r.json();limite.throwIfAborted();
    return validarResposta(d,permitidos)??vazio("Não consegui validar o resultado do agente.");
  }catch(e){return vazio(signal?.aborted?"Consulta cancelada.":"A consulta não terminou. Tente novamente ou use o guia local.");}
}
