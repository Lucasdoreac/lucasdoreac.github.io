import test from "node:test";
import assert from "node:assert/strict";
import { criarVoz, criarMotorPingo } from "../agente/voz.js";
const audio = () => ({ audio: new Float32Array(16000).fill(.2), sampleRate: 16000 });
function contexto() {
  const sources = [], c = { currentTime: 0, destination: {}, resume: async () => {}, close: async () => {},
    createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource: () => { const f = { connect(){}, disconnect(){}, stop(){this.stopped=true}, start(){this.started=true} }; sources.push(f); return f; },
  };
  return { c, sources };
}
const fixture = (opt = {}) => {
  let eventos = [], frames = new Map(), serial = 0; const {c,sources} = contexto();
  const motor = { carregar: async () => {}, gerar: async () => audio(), cancelar() {}, liberar() {} };
  const v = criarVoz({ criarMotor: () => motor, criarContexto: () => c, aoEstado: s => eventos.push(s), aoAmplitude: x => eventos.push(x), quadro: f => {frames.set(++serial,f);return serial}, cancelarQuadro: id => frames.delete(id), ...opt});
  return {v,motor,c,sources,eventos,frames};
};
test("zero criação antes do gesto, rejeição de consentimento", async () => {
  let n=0; const {v}=fixture({criarMotor:()=>{n++;}});
  assert.equal((await v.sintetizar("oi")).ok,false); await assert.rejects(v.autorizar(false));assert.equal(n,0);
});
test("resume é invocado no mesmo gesto, antes de carregar modelo", async () => {
  const passos=[];const {v}=fixture({criarContexto:()=>({resume(){passos.push("resume");return Promise.resolve()}}),criarMotor:()=>({carregar:async()=>passos.push("load"),cancelar(){},liberar(){}})});
  const p=v.autorizar(true);assert.deepEqual(passos,["resume"]);assert.equal(await p,true);assert.deepEqual(passos,["resume","load"]);v.liberar();
});
test("quatro ondas: áudio real do buffer, amplitude, stop e repouso", async () => {
  const {v,sources,eventos,frames}=fixture();await v.autorizar(true);
  assert.equal((await v.sintetizar("primeira")).ok,true);assert.equal(sources[0].started,true);assert.ok(eventos.some(x=>typeof x==="number"&&x>.1));assert.equal(frames.size,1);
  sources[0].onended();assert.equal(eventos.at(-1),"repouso");assert.equal(frames.size,0);assert.equal(eventos.at(-2),null);
  assert.equal((await v.sintetizar("segunda")).ok,true);v.cancelar();assert.equal(sources[1].stopped,true);assert.equal(frames.size,0);assert.equal(eventos.at(-1),"repouso");v.liberar();
});
test("download tardio após liberar não reativa", async () => {
  let resolve; const {v,eventos}=fixture({criarMotor:()=>({carregar:()=>new Promise(r=>resolve=r),cancelar(){},liberar(){}})});
  const p=v.autorizar(true); await Promise.resolve();v.liberar();resolve();assert.equal(await p,false);assert.equal(eventos.at(-1),"liberado");assert.equal((await v.sintetizar("oi")).ok,false);
});
test("barge-in descarta uma geração antiga e fala só segunda", async () => {
  let resolver; const {c,sources}=contexto(); const {v,eventos}=fixture({criarContexto:()=>c,criarMotor:()=>({carregar:async()=>{},gerar:t=>t==="A"?new Promise(r=>resolver=r):Promise.resolve(audio()),cancelar(){},liberar(){}})});
  await v.autorizar(true);const antigo=v.sintetizar("A");const novo=v.sintetizar("B");resolver(audio());assert.equal((await antigo).cancelado,true);assert.equal((await novo).ok,true);assert.equal(sources.length,1);assert.equal(eventos.filter(x=>x==="falando").length,1);v.liberar();
});
test("cancelar durante resume impede playback", async () => {
  const {v,c,sources}=fixture();await v.autorizar(true);let resolve;c.resume=()=>new Promise(r=>resolve=r);const p=v.sintetizar("A");await Promise.resolve();v.cancelar();resolve();assert.equal((await p).cancelado,true);assert.equal(sources.length,0);v.liberar();
});
test("motor Worker termina e descarta resultado tardio, nova geração usa novo Worker", async () => {
  const workers=[];const m=criarMotorPingo(()=>{const w={postMessage(v){this.msg=v},terminate(){this.terminou=true}};workers.push(w);return w;});
  const p=m.carregar();workers[0].onmessage({data:{type:"ready"}});await p;
  const g=m.gerar("oi","M_sm4");await Promise.resolve();const old=workers[0].onmessage;m.cancelar();await assert.rejects(g);assert.equal(workers[0].terminou,true);old({data:{type:"done",id:workers[0].msg.id,...audio()}});
  const n=m.gerar("novo","M_sm4");workers[1].onmessage({data:{type:"ready"}});await Promise.resolve();await Promise.resolve();workers[1].onmessage({data:{type:"done",id:workers[1].msg.id,...audio()}});assert.equal((await n).sampleRate,16000);m.liberar();
});

test("pronúncia troca só o que vai para a voz; o texto exibido não muda", async () => {
  const { pronunciar, criarVoz } = await import("../agente/voz.js");
  for (const [escrito, falado] of [["CAO", "Cal"], ["HAKO", "Rrako"], ["Hako", "Rrako"], ["Worker", "uôrquer"], ["Cloudflare", "cláudi flér"], ["Codex", "côdecs"]])
    assert.equal(pronunciar(`O ${escrito}, aqui.`), `O ${falado}, aqui.`);
  assert.equal(pronunciar("Paseo, hako-team e Caos"), "Paseo, hako-team e Caos");
  const exibido = "CAO, HAKO, Worker, Cloudflare e Codex";
  let enviado;
  const voz = criarVoz({ criarContexto: () => ({ resume() {} }), criarMotor: () => ({ carregar() {}, cancelar() {}, liberar() {}, gerar: async (t) => { enviado = t; throw Error("basta o texto"); } }) });
  await voz.autorizar(true);
  await voz.sintetizar(exibido);
  assert.equal(enviado, "Cal, Rrako, uôrquer, cláudi flér e côdecs");
  assert.equal(exibido, "CAO, HAKO, Worker, Cloudflare e Codex");
  const { readFileSync } = await import("node:fs");
  assert.ok(!readFileSync(new URL("../agente/painel.js", import.meta.url), "utf8").includes("pronunciar"), "a tela não pode usar a grafia falada");
});
