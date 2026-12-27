import test from "node:test";
import assert from "node:assert/strict";
import {consultarAgente,validarResposta,AGENTE_V1} from "../agente/agente-remoto.js";
const url="https://lucasdoreac.github.io/hako-team/",permitidos=new Set([url]),r={title:"HAKO Team",url};
const fixture=()=>({status:"grounded",answer:"Encontrei uma página pública.",steps:[{tool:"search_site",status:"found",results:[r]},{tool:"open_page",status:"proposed",results:[r]}],sources:[r],proposals:[{nome:"open_page",args:{url},url,requerClique:true}]});
test("agente aceita somente resultados observados e proposta tipada, nunca executa",()=>{
 const v=validarResposta(fixture(),permitidos);assert.equal(v.passos.length,2);assert.deepEqual(v.propostas,[{nome:"open_page",args:{url},url,requerClique:true}]);
 for(const adulterar of [d=>d.proposals[0].args.url="https://evil.test",d=>d.proposals[0].nome="eval",d=>d.steps[1].tool="delete_file",d=>d.steps[1].status="found",d=>d.sources[0]={title:"forjada",url:"https://evil.test"}]){
   const d=fixture();adulterar(d);assert.equal(validarResposta(d,permitidos),null);
 }
});
test("consentimento, contexto só URL pública e nenhum histórico",async()=>{
 let n=0;const buscar=async(u,req)=>{n++;assert.equal(u,AGENTE_V1);assert.equal(req.credentials,"omit");assert.deepEqual(JSON.parse(req.body),{locale:"pt-BR",consent:true,text:"abre HAKO Team",context:url});return Response.json(fixture());};
 assert.match((await consultarAgente("abre HAKO Team",{consentiu:false,permitidos,buscar})).fala,/Autorize/);assert.equal(n,0);
 assert.equal((await consultarAgente("abre HAKO Team",{consentiu:true,permitidos,contexto:url,buscar})).propostas.length,1);assert.equal(n,1);
});
test("limite, cancelamento e rejeição de resultado incompleto",async()=>{
 const opts={consentiu:true,permitidos};
 assert.match((await consultarAgente("oi",{...opts,buscar:async()=>new Response(null,{status:429})})).fala,/Limite/);
 const c=new AbortController();const v=await consultarAgente("oi",{...opts,signal:c.signal,buscar:async()=>{c.abort();return Response.json(fixture());}});
 assert.equal(v.fala,"Consulta cancelada.");assert.equal(v.propostas.length,0);
 assert.equal(validarResposta({status:"grounded",answer:"fake",steps:[],sources:[],proposals:[]},permitidos),null);
});
