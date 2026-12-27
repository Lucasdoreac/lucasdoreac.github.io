import test from "node:test";
import assert from "node:assert/strict";
import {criarEscuta} from "../agente/escuta.js";
import {pronunciar} from "../agente/voz.js";
function fixture(){
  const inst=[],pedidos=[],estados=[],parciais=[];
  class R{constructor(){inst.push(this)}start(){this.onstart?.()}abort(){this.abortado=true}emitir(t,f){const r=[{transcript:t}];r.isFinal=f;this.onresult?.({resultIndex:0,results:[r]})}}
  const escuta=criarEscuta({Reconhecimento:R,aoEstado:x=>estados.push(x),aoPedido:x=>pedidos.push(x),aoParcial:x=>parciais.push(x)});
  return {inst,pedidos,estados,parciais,escuta};
}
test("consentimento pelo gesto, parcial não executa, final único pausa e retoma",()=>{
 const {inst,pedidos,estados,parciais,escuta}=fixture();
 assert.equal(inst.length,0);assert.equal(escuta.iniciar(),true);
 assert.equal(inst[0].lang,"pt-BR");assert.equal(inst[0].continuous,true);assert.equal(inst[0].interimResults,true);
 inst[0].emitir("abra o",false);assert.equal(parciais.at(-1),"abra o");assert.deepEqual(pedidos,[]);
 const atrasado=inst[0].onresult;inst[0].emitir("abra o currículo",true);assert.equal(inst[0].abortado,true);assert.deepEqual(pedidos,["abra o currículo"]);assert.equal(estados.at(-1),"respondendo");
 atrasado({results:[]});assert.equal(pedidos.length,1);escuta.retomar();assert.equal(inst.length,2);escuta.parar();assert.equal(inst[1].abortado,true);assert.equal(escuta.ativo(),false);escuta.retomar();assert.equal(inst.length,2);
});
test("permissão negada encerra sem reconectar",()=>{const {inst,escuta,estados}=fixture();escuta.iniciar();inst[0].onerror({error:"not-allowed"});assert.equal(escuta.ativo(),false);assert.equal(estados.at(-1),"negado");assert.equal(inst.length,1)});
test("nome falado Cal, grafia original fora do sintetizador",()=>{assert.equal(pronunciar("Oi, sou o CAO. CAO Companion; CÃO; CAOS."),"Oi, sou o Cal. Cal Companion; CÃO; CAOS.")});
