import test from 'node:test'; import assert from 'node:assert';
import { criarVoz } from './voz.js';
const ctxFalso = () => ({ destination: {}, resume: async () => {},
  createBuffer: () => ({ copyToChannel() {} }),
  createBufferSource: () => ({ connect() {}, disconnect() {}, start() { this.onended?.(); }, stop() {} }),
  close() {} });
test('sem consentimento: zero loads', async () => {
  let loads = 0;
  const v = criarVoz({ carregarModelo: async () => { loads++; } });
  const r = await v.sintetizar('Olá');
  assert.equal(r.ok, false); assert.equal(loads, 0);
  await assert.rejects(() => v.autorizar(false));
});
test('dois turnos sobrepostos: A cancelado, B fala', async () => {
  let resolveA;
  const modelo = { generate: t => t === 'A'
    ? new Promise(r => resolveA = () => r({ audio: new Float32Array(10), sampling_rate: 24000 }))
    : Promise.resolve({ audio: new Float32Array(10), sampling_rate: 24000 }) };
  const v = criarVoz({ carregarModelo: async () => modelo, criarContexto: ctxFalso });
  await v.autorizar(true);
  const pA = v.sintetizar('A'); const pB = v.sintetizar('B');
  resolveA();
  assert.equal((await pA).cancelado, true);
  assert.equal((await pB).ok, true);
});
test('timeout devolve e descarta tardio', async () => {
  const modelo = { generate: () => new Promise(r => setTimeout(
    () => r({ audio: new Float32Array(10), sampling_rate: 24000 }), 50)) };
  const v = criarVoz({ carregarModelo: async () => modelo, criarContexto: ctxFalso });
  await v.autorizar(true);
  const r = await v.sintetizar('Olá', { timeoutMs: 10 });
  assert.equal(r.ok, false); assert.match(r.erro, /timeout/);
});
test('whitelist e limite de texto', async () => {
  const v = criarVoz({ carregarModelo: async () => ({ generate: async () => ({}) }) });
  await v.autorizar(true);
  assert.equal((await v.sintetizar('oi', { voz: 'xx' })).ok, false);
  assert.equal((await v.sintetizar('x'.repeat(501))).ok, false);
});
test('liberar durante load: stale não reativa', async () => {
  let resolve; const estados = [];
  const v = criarVoz({ aoEstado: s => estados.push(s),
    carregarModelo: () => new Promise(r => resolve = () => r({ generate: async () => ({}) })) });
  const p = v.autorizar(true); v.liberar(); resolve(); await p;
  assert.ok(!estados.includes('pronto'));
  assert.equal((await v.sintetizar('oi')).ok, false);
});
test('cancelar durante resume: sem source', async () => {
  let resolveResume, starts = 0;
  const ctx = { destination: {}, resume: () => new Promise(r => resolveResume = r),
    createBuffer: () => ({ copyToChannel() {} }),
    createBufferSource: () => ({ connect() {}, disconnect() {}, start() { starts++; }, stop() {} }) };
  const modelo = { generate: async () => ({ audio: new Float32Array(10), sampling_rate: 24000 }) };
  const v = criarVoz({ carregarModelo: async () => modelo, criarContexto: () => ctx });
  await v.autorizar(true);
  const p = v.sintetizar('oi');
  await new Promise(r => setTimeout(r, 10));
  v.cancelar(); resolveResume();
  assert.equal((await p).cancelado, true); assert.equal(starts, 0);
});
const som = () => ({ audio: new Float32Array(2400).fill(0.2), sampling_rate: 24000 });
test('cancelar geração que nunca termina volta na hora', async () => {
  const v = criarVoz({ carregarModelo: async () => ({ generate: () => new Promise(() => {}) }), criarContexto: ctxFalso });
  await v.autorizar(true);
  const t = performance.now(), p = v.sintetizar('fala', { timeoutMs: 5000 });
  v.cancelar();
  assert.equal((await p).cancelado, true);
  assert.ok(performance.now() - t < 100);
});
test('contexto é criado e retomado no gesto, antes de qualquer await', async () => {
  let resumes = 0;
  const v = criarVoz({ carregarModelo: async () => ({ generate: async () => som() }), criarContexto: () => ({ ...ctxFalso(), resume: async () => { resumes++; } }) });
  const p = v.autorizar(true);
  assert.equal(resumes, 1);
  await p;
});
test('áudio inválido e falha ao tocar viram erro, sem lançar', async () => {
  for (const ruim of [{}, { audio: [1], sampling_rate: 24000 }, { audio: new Float32Array(0), sampling_rate: 24000 }, { audio: new Float32Array(10), sampling_rate: 5 }]) {
    const v = criarVoz({ carregarModelo: async () => ({ generate: async () => ruim }), criarContexto: ctxFalso });
    await v.autorizar(true);
    assert.equal((await v.sintetizar('oi')).erro, 'áudio inválido');
  }
  const v = criarVoz({ carregarModelo: async () => ({ generate: async () => som() }), criarContexto: () => ({ ...ctxFalso(), createBuffer: () => { throw new Error('sem buffer'); } }) });
  await v.autorizar(true);
  assert.equal((await v.sintetizar('oi')).erro, 'sem buffer');
});
test('fim da fala desconecta a fonte e zera a boca; sem motor, não baixa nada', async () => {
  let desligadas = 0, boca = -1, fonte;
  const v = criarVoz({ aoAmplitude: (a) => (boca = a), carregarModelo: async () => ({ generate: async () => som() }),
    criarContexto: () => ({ ...ctxFalso(), currentTime: 0, createBufferSource: () => (fonte = { connect() {}, disconnect: () => desligadas++, start() {}, stop() {} }) }) });
  await v.autorizar(true);
  assert.equal((await v.sintetizar('oi')).ok, true);
  await new Promise((ok) => setTimeout(ok, 60));
  assert.ok(boca > 0.5, 'boca ' + boca);
  fonte.onended();
  assert.equal(desligadas, 1);
  assert.equal(boca, 0);
  await assert.rejects(criarVoz().autorizar(true), /motor de voz PT-BR/);
});
test('barge-in interrompe o motor só quando há geração em curso', async () => {
  let interrompidos = 0, n = 0;
  const v = criarVoz({ criarContexto: ctxFalso, carregarModelo: async () => ({ interromper: () => interrompidos++, generate: () => (n++ === 0 ? new Promise(() => {}) : Promise.resolve(som())) }) });
  await v.autorizar(true);
  const a = v.sintetizar('primeira');
  const b = v.sintetizar('segunda');
  assert.equal((await a).cancelado, true);
  assert.equal((await b).ok, true);
  v.cancelar();
  assert.equal(interrompidos, 1);
});
test('retirar o consentimento durante o download aborta a carga; reentrar funciona', async () => {
  const sinais = [], estados = [];
  let n = 0, descartados = 0;
  const v = criarVoz({ criarContexto: ctxFalso, aoEstado: (e) => estados.push(e),
    carregarModelo: ({ signal }) => { sinais.push(signal); return n++ === 0 ? new Promise(() => {}) : Promise.resolve({ generate: async () => som(), dispose: () => descartados++ }); } });
  const primeira = v.autorizar(true);
  v.cancelar(); // parar a fala não muda o estado enquanto não há modelo
  assert.deepEqual(estados, ['baixando-modelo']);
  v.liberar();
  assert.equal(await primeira, null);
  assert.equal(sinais[0].aborted, true);
  assert.ok(await v.autorizar(true));
  assert.equal((await v.sintetizar('oi')).ok, true);
  v.liberar();
  assert.equal(descartados, 1);
  assert.ok(!estados.includes('erro'));
});
test('carga tem prazo e áudio sem toque não trava a fala', async () => {
  const v = criarVoz({ criarContexto: ctxFalso, prazoCargaMs: 20, carregarModelo: () => new Promise(() => {}) });
  await assert.rejects(v.autorizar(true), /demorou/);
  const w = criarVoz({ prazoAudioMs: 20, carregarModelo: async () => ({ generate: async () => som() }),
    criarContexto: () => ({ ...ctxFalso(), state: 'suspended', resume: () => new Promise(() => {}) }) });
  await w.autorizar(true);
  assert.match((await w.sintetizar('oi')).erro, /bloqueado/);
});
