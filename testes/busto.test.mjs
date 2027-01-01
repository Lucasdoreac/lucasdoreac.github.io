import { test } from "node:test";
import assert from "node:assert/strict";
import { criarBusto, quadro, EXPRESSOES, FAROL_ESTADOS, calcularPose } from "../agente/busto/busto.js";

test("farol: seis pictogramas na lente, apagado sem estado e durante a piscada", () => {
  FAROL_ESTADOS.forEach((farol, i) => assert.equal(quadro({ farol }).pictograma, i));
  assert.equal(quadro({}).pictograma, null);
  assert.equal(quadro({ farol: "erro", piscada: 1 }).pictograma, null);
  assert.ok(quadro({ piscada: 1 }).luz < 0.5);
});

test("letras do motor: com letra nos dois olhos a tela apaga", () => {
  const letras = Object.fromEntries(Object.keys(EXPRESSOES).map((e) => [e, quadro({ expr: e }).esq + (quadro({ expr: e }).dir ?? "")]));
  assert.deepEqual(letras, { neutro: "C", desconfiado: "cc", sonolento: "uu", feliz: "^^", surpreso: "O", irritado: "><", cetico: "¬", pensando: "o" });
  for (const expr of Object.keys(EXPRESSOES)) assert.equal(quadro({ expr, farol: "certo" }).pictograma, EXPRESSOES[expr].dir ? null : 3);
  assert.equal(quadro({ expr: "sonolento" }).luz, 0.75);
  assert.equal(quadro({ expr: "surpreso" }).boca, 0.45);
  assert.equal(quadro({ expr: "surpreso", boca: 1 }).boca, 1);
  assert.equal(quadro({ expr: "inventado" }).luz, 1);
});

test("pose do cursor respeita os limites existentes e aceita direção em todos os quadrantes", () => {
  assert.equal(calcularPose({ x: -1, y: -1 }), "translate(-5.00px, -3.00px) rotate(-1.60deg)");
  assert.equal(calcularPose({ x: 1, y: 1 }), "translate(5.00px, 3.00px) rotate(1.60deg)");
  assert.equal(calcularPose({ x: -1, y: -1 }, "feliz"), "translate(-5.00px, -3.00px) rotate(-1.60deg)");
  assert.equal(calcularPose({ x: 0, y: 0 }), "translate(0.00px, 0.00px) rotate(0.00deg)");
  assert.equal(calcularPose({ x: 1, y: -1 }, "neutro"), "translate(5.00px, -3.00px) rotate(1.60deg)");
});

function criarFixtureDOM({ resolverImagensAutomaticamente = true, movimentoReduzido = false } = {}) {
  let agora = 0, proximo = 0;
  const timers = new Map(), frames = new Map(), windowListeners = new Map(), documentListeners = new Map();
  const pinturas = [], imagensPendentes = [];
  const contexto = new Proxy({}, {
    get(alvo, chave) {
      if (chave === "drawImage") return (imagem) => {
        if (["base.webp", "tres-quartos.webp"].includes(imagem.nome)) pinturas.push(imagem.nome);
      };
      return alvo[chave] ?? (() => {});
    },
    set(alvo, chave, valor) { alvo[chave] = valor; return true; },
  });
  class Imagem {
    set src(valor) {
      this.nome = new URL(valor).pathname.split("/").at(-1);
      const resolver = () => this.onload?.();
      if (resolverImagensAutomaticamente) queueMicrotask(resolver);
      else imagensPendentes.push(resolver);
    }
  }
  const documento = {
    hidden: false, body: {}, documentElement: {},
    addEventListener: (nome, fn) => { const xs = documentListeners.get(nome) ?? []; xs.push(fn); documentListeners.set(nome, xs); },
    removeEventListener: (nome, fn) => documentListeners.set(nome, (documentListeners.get(nome) ?? []).filter((x) => x !== fn)),
  };
  const mediaListeners = [];
  const media = {
    matches: movimentoReduzido,
    addEventListener(nome, fn) { if (nome === "change") mediaListeners.push(fn); },
    removeEventListener(nome, fn) { if (nome === "change") { const i = mediaListeners.indexOf(fn); if (i >= 0) mediaListeners.splice(i, 1); } },
  };
  const janela = {
    Image: Imagem, document: documento,
    addEventListener(nome, fn, options) { const xs = windowListeners.get(nome) ?? []; xs.push({ fn, options }); windowListeners.set(nome, xs); },
    removeEventListener(nome, fn) { windowListeners.set(nome, (windowListeners.get(nome) ?? []).filter((x) => x.fn !== fn)); },
    matchMedia: () => media,
    requestAnimationFrame(fn) { const id = ++proximo; frames.set(id, fn); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn, ms) { const id = ++proximo; timers.set(id, { fn, due: agora + ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  const canvas = {
    width: 0, height: 0, style: {}, dataset: {}, isConnected: true,
    classList: { add() {} }, getContext: () => contexto,
    getBoundingClientRect: () => ({ x: 100, y: 100, width: 100, height: 100 }),
  };
  const emitir = (nome, evento = {}) => {
    const e = { type: nome, target: documento.body, relatedTarget: null, ...evento };
    for (const { fn } of [...(windowListeners.get(nome) ?? [])]) fn(e);
    for (const fn of [...(documentListeners.get(nome) ?? [])]) fn(e);
  };
  const quadro = () => { const lote = [...frames.values()]; frames.clear(); lote.forEach((fn) => fn(agora)); };
  const avancar = (ms) => {
    agora += ms;
    for (;;) {
      const pronto = [...timers].filter(([, t]) => t.due <= agora).sort((a, b) => a[1].due - b[1].due)[0];
      if (!pronto) break;
      timers.delete(pronto[0]); pronto[1].fn();
    }
  };
  const toque = (id, x, y) => {
    emitir("pointerdown", { pointerType: "touch", pointerId: id, clientX: x, clientY: y });
    emitir("pointerup", { pointerType: "touch", pointerId: id, clientX: x, clientY: y });
  };
  const resolverImagens = () => { for (const resolver of imagensPendentes.splice(0)) resolver(); };
  const mudarReducao = (valor) => { media.matches = valor; for (const fn of [...mediaListeners]) fn({ matches: valor }); };
  return { janela, canvas, pinturas, emitir, quadro, avancar, toque, timers, frames, windowListeners, resolverImagens, mudarReducao };
}

async function bustoFixture(f = criarFixtureDOM()) {
  const api = criarBusto(f.canvas, { janela: f.janela });
  await api.pronto;
  return { ...f, api };
}

test("focusin nativo posterior ao pointerup conserva toque, e teclado/cancelamento retomam foco e neutro", async () => {
  const f = await bustoFixture();
  assert.equal(f.timers.size, 1, "o timer de piscada inicial não foi agendado");
  f.avancar(6501); // abre uma piscada e deixa o próximo ciclo armado
  const controle = { getBoundingClientRect: () => ({ left: 300, top: 400, width: 20, height: 20 }) };
  f.emitir("pointerdown", { pointerType: "touch", pointerId: 7, clientX: 400, clientY: 200 });
  f.emitir("focusout", { relatedTarget: null });
  f.emitir("pointerup", { pointerType: "touch", pointerId: 7, clientX: 400, clientY: 200 });
  f.emitir("focusin", { target: controle }); // sequência do FAIL da CI: focusin após pointerup
  f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose({ x: 0.5, y: 0.1 }), "focusin nativo sobrescreveu a pose do toque");
  f.avancar(180); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose(), "o toque não retornou ao neutro");
  assert.equal(f.timers.size, 1, "o toque duplicou ou cancelou o ciclo de piscada");

  f.emitir("keydown", { key: "Tab" }); f.emitir("focusin", { target: controle }); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose({ x: 0.32, y: 0.52 }), "foco de teclado deixou de orientar o busto");
  f.toque(10, 400, 200);
  f.emitir("pointerdown", { pointerType: "mouse", pointerId: 11, clientX: 310, clientY: 410 });
  f.emitir("focusin", { target: controle }); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose({ x: 0.32, y: 0.52 }), "toque anterior bloqueou foco de mouse");
  f.emitir("pointerdown", { pointerType: "touch", pointerId: 8, clientX: 400, clientY: 200 });
  f.emitir("pointercancel", { pointerType: "touch", pointerId: 8 }); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose(), "pointercancel não neutralizou a pose");
  assert.equal(f.timers.size, 1, "pointercancel deixou retorno de toque além da piscada");
});

test("foco posterior ao toque é distinguido de teclado com movimento reduzido", async () => {
  const f = await bustoFixture(criarFixtureDOM({ movimentoReduzido: true }));
  const poseInicial = f.canvas.style.transform;
  const controle = { getBoundingClientRect: () => ({ left: 300, top: 400, width: 20, height: 20 }) };
  f.emitir("pointerdown", { pointerType: "touch", pointerId: 9, clientX: 400, clientY: 200 });
  f.emitir("focusout", { relatedTarget: null });
  f.emitir("pointerup", { pointerType: "touch", pointerId: 9, clientX: 400, clientY: 200 });
  f.emitir("focusin", { target: controle });
  assert.equal(f.canvas.dataset.feedback, "toque", "focusin posterior substituiu feedback de toque");
  assert.equal(f.canvas.style.transform, poseInicial, "movimento reduzido perseguiu o toque");
  assert.equal(f.frames.size, 0, "movimento reduzido agendou pose para toque");
  f.emitir("keydown", { key: "Tab" }); f.emitir("focusin", { target: controle });
  assert.equal(f.canvas.dataset.feedback, "foco", "teclado não restaurou feedback de foco");
  assert.equal(f.timers.size, 1, "movimento reduzido armou piscada ou duplicou o timer de feedback");
  f.api.descartar();
  assert.equal(f.timers.size, 0, "dispose deixou timers depois da sequência toque/foco");
});

test("movimento real de mouse ou caneta encerra modalidade de toque antes do foco assistivo tardio", async () => {
  const f = await bustoFixture();
  const controle = { getBoundingClientRect: () => ({ left: 300, top: 400, width: 20, height: 20 }) };
  for (const [id, pointerType] of [[20, "mouse"], [21, "pen"]]) {
    f.toque(id, 400, 200);
    f.avancar(30);
    f.emitir("pointermove", { pointerType, pointerId: id + 1, clientX: -500, clientY: 180 });
    assert.equal(f.timers.size, 1, `${pointerType} não cancelou retorno de toque`);
    f.avancar(400);
    f.emitir("focusin", { target: controle }); f.quadro();
    assert.equal(f.canvas.style.transform, calcularPose({ x: 0.32, y: 0.52 }), `modalidade de toque bloqueou foco após ${pointerType}`);
  }
});

test("pagehide/pageshow encerra modalidade de toque antes do foco assistivo tardio", async () => {
  const f = await bustoFixture();
  const controle = { getBoundingClientRect: () => ({ left: 300, top: 400, width: 20, height: 20 }) };
  f.toque(30, 400, 200);
  f.emitir("pagehide");
  assert.equal(f.timers.size, 0, "pagehide não cancelou o retorno de toque e a piscada");
  f.emitir("pageshow"); f.quadro();
  assert.equal(f.timers.size, 1, "pageshow não rearmou um único timer de piscada");
  f.avancar(400);
  f.emitir("focusin", { target: controle }); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose({ x: 0.32, y: 0.52 }), "pagehide deixou modalidade de toque presa após restore");
});

test("pointerout de toque entre pointerup e focusin conserva toque e seu retorno", async () => {
  const controle = { getBoundingClientRect: () => ({ left: 300, top: 400, width: 20, height: 20 }) };
  for (const movimentoReduzido of [false, true]) {
    const f = await bustoFixture(criarFixtureDOM({ movimentoReduzido }));
    const poseInicial = f.canvas.style.transform;
    f.emitir("pointerdown", { pointerType: "touch", pointerId: 40, clientX: 400, clientY: 200 });
    f.emitir("focusout", { relatedTarget: null });
    f.emitir("pointerup", { pointerType: "touch", pointerId: 40, clientX: 400, clientY: 200 });
    f.emitir("pointerout", { pointerType: "touch", relatedTarget: null });
    f.emitir("focusin", { target: controle });
    if (movimentoReduzido) {
      assert.equal(f.canvas.dataset.feedback, "toque", "pointerout touch virou feedback de foco");
      assert.equal(f.canvas.style.transform, poseInicial, "movimento reduzido moveu a pose");
      assert.equal(f.frames.size, 0, "movimento reduzido agendou frame de toque");
    } else {
      f.quadro();
      assert.equal(f.canvas.style.transform, calcularPose({ x: 0.5, y: 0.1 }), "pointerout touch neutralizou antes do focusin");
      f.avancar(180); f.quadro();
      assert.equal(f.canvas.style.transform, calcularPose(), "toque não retornou ao neutro");
    }
    f.api.descartar();
  }
});

test("pointerout de mouse e caneta ao sair do documento ainda neutraliza", async () => {
  const f = await bustoFixture();
  for (const [id, pointerType] of [[50, "mouse"], [51, "pen"]]) {
    f.emitir("pointermove", { pointerType, pointerId: id, clientX: -500, clientY: 180 });
    f.quadro();
    assert.notEqual(f.canvas.style.transform, calcularPose(), `${pointerType} não moveu a pose`);
    f.emitir("pointerout", { pointerType, relatedTarget: null }); f.quadro();
    assert.equal(f.canvas.style.transform, calcularPose(), `${pointerType} saiu do documento sem neutralizar`);
  }
});

test("toques rápidos substituem o retorno anterior sem neutralizar o toque novo", async () => {
  const f = await bustoFixture();
  f.toque(1, 400, 200); f.quadro();
  f.avancar(80);
  f.toque(2, 400, 200); f.quadro();
  f.avancar(100); f.quadro();
  assert.notEqual(f.canvas.style.transform, calcularPose(), "o primeiro timer neutralizou o segundo toque");
  f.avancar(80); f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose(), "o segundo toque não retornou ao neutro no prazo");
});

test("dispose idempotente cancela todos os timers e quadros pendentes após dois toques", async () => {
  const f = await bustoFixture();
  f.toque(1, 400, 200); f.avancar(80); f.toque(2, 400, 200);
  f.api.descartar(); f.api.descartar();
  assert.equal(f.timers.size, 0, "dispose deixou timeout de toque ou piscada ativo");
  assert.equal(f.frames.size, 0, "dispose deixou quadro pendente");
  assert.equal(f.windowListeners.get("pointermove").length, 0, "dispose deixou listener ativo");
  f.avancar(500); f.quadro();
  assert.equal(f.timers.size, 0, "callback assíncrono sobreviveu ao dispose");
  const pinturas = f.api.estado.desenhos;
  f.api.aoVivo.enviar({ fonte: "voz", boca: 1 });
  f.api.aoVivo.parar(); f.api.farol("audio"); f.api.trocar({ expr: "feliz" });
  assert.equal(f.api.estado.desenhos, pinturas, "API pública pintou depois do dispose");
  assert.equal(f.api.estado.boca, 0, "API pública aceitou estado depois do dispose");
  assert.equal(f.timers.size, 0); assert.equal(f.frames.size, 0);
});

test("dispose impede que imagens ainda carregando alterem o canvas depois", async () => {
  const f = criarFixtureDOM({ resolverImagensAutomaticamente: false });
  const api = criarBusto(f.canvas, { janela: f.janela });
  f.toque(1, 400, 200); f.toque(2, 400, 200);
  api.descartar(); f.resolverImagens(); await api.pronto;
  assert.equal(api.estado.desenhos, 0, "imagem carregada após dispose pintou o canvas");
  assert.equal(f.canvas.dataset.pronto, undefined, "imagem carregada após dispose publicou estado pronto");
  assert.equal(f.timers.size, 0, "imagem carregada após dispose rearmou timers");
});

test("imagens que terminam no BFCache só pintam e agendam depois de pageshow", async () => {
  const f = criarFixtureDOM({ resolverImagensAutomaticamente: false });
  const api = criarBusto(f.canvas, { janela: f.janela });
  f.emitir("pagehide"); f.resolverImagens(); await api.pronto;
  assert.equal(api.estado.desenhos, 0, "imagem pintou durante suspensão");
  assert.equal(f.canvas.dataset.pronto, undefined, "canvas marcou pronto durante suspensão");
  assert.equal(f.timers.size, 0); assert.equal(f.frames.size, 0);
  f.emitir("pageshow");
  assert.equal(f.canvas.dataset.pronto, "1", "ready não foi restaurado no pageshow");
  assert.equal(api.estado.desenhos, 1, "base não pintou na recuperação");
  assert.equal(f.timers.size, 1, "recovery não armou exatamente um timer");
});

test("pagehide/pageshow suspende e rearma uma vez, inclusive após ciclos BFCache", async () => {
  const f = await bustoFixture();
  f.emitir("pagehide");
  assert.equal(f.timers.size, 0, "pagehide não suspendeu timers");
  assert.equal(f.windowListeners.get("pointermove").length, 1, "pagehide destruiu listener recuperável");
  f.emitir("pointermove", { pointerType: "mouse", clientX: -500, clientY: 150 });
  assert.equal(f.frames.size, 0, "entrada mudou a pose enquanto suspenso");
  f.emitir("pageshow"); f.emitir("pagehide"); f.emitir("pageshow");
  assert.equal(f.timers.size, 1, "pageshow duplicou ou não rearmou o timer de repouso");
  f.emitir("pointermove", { pointerType: "mouse", clientX: -500, clientY: 150 });
  assert.equal(f.frames.size, 1, "pageshow duplicou o listener de movimento");
  f.quadro();
  assert.equal(f.canvas.style.transform, calcularPose({ x: -1, y: 0 }));
  f.emitir("pagehide");
  const pinturas = f.api.estado.desenhos;
  f.emitir("pointercancel");
  f.api.aoVivo.enviar({ fonte: "voz", boca: 1 }); f.api.farol("audio"); f.api.trocar({ expr: "feliz" });
  assert.equal(f.api.estado.desenhos, pinturas, "API pública pintou enquanto suspensa");
  assert.equal(f.api.estado.boca, 0, "API pública aceitou estado enquanto suspensa");
  assert.equal(f.timers.size, 0); assert.equal(f.frames.size, 0);
  f.emitir("pageshow");
  f.api.aoVivo.enviar({ fonte: "voz", boca: 1 });
  assert.equal(f.api.estado.boca, 1, "API não recuperou após pageshow");
  assert.equal(f.api.estado.desenhos, pinturas + 1, "API não voltou a pintar após pageshow");
  assert.equal(f.timers.size, 1, "retorno criou zero ou vários timers");
});

test("movimento reduzido e imagem pendente não duplicam o timer de piscar", async () => {
  const f = criarFixtureDOM({ resolverImagensAutomaticamente: false, movimentoReduzido: true });
  const api = criarBusto(f.canvas, { janela: f.janela });
  assert.equal(f.timers.size, 0, "agendou piscada antes das imagens");
  f.mudarReducao(false); f.mudarReducao(true); f.mudarReducao(false); f.mudarReducao(false);
  assert.equal(f.timers.size, 0, "preferência nova agendou antes do canvas pronto");
  f.resolverImagens(); await api.pronto; await api.pronto;
  assert.equal(f.timers.size, 1, "ready repetido ou transição de preferência duplicou o timer");
  f.mudarReducao(false); f.mudarReducao(false);
  assert.equal(f.timers.size, 1, "agendamento repetido não foi idempotente");
  f.avancar(6501);
  assert.equal(f.timers.size, 2, "piscar periódico não substituiu o timer anterior");
  f.avancar(130);
  assert.equal(f.timers.size, 1, "timer de abertura não foi encerrado");
  f.avancar(6501);
  assert.equal(f.timers.size, 2, "segundo ciclo periódico duplicou timers");
  api.descartar();
  assert.equal(f.timers.size, 0, "dispose deixou timer periódico ou de abertura");
});

test("1000 movimentos alternados pintam só o estado final no próximo frame", async () => {
  const f = await bustoFixture();
  f.emitir("pointermove", { pointerType: "mouse", clientX: -500, clientY: 180 });
  await Promise.resolve(); await Promise.resolve();
  f.quadro();
  assert.equal(f.api.estado.lado, true, "o asset lateral não foi pintado");
  f.emitir("pointermove", { pointerType: "mouse", clientX: 800, clientY: 180 }); f.quadro();
  assert.equal(f.api.estado.lado, false, "não voltou ao rosto frontal antes da rajada");
  const antes = f.api.estado.desenhos;
  for (let i = 0; i < 1000; i++) f.emitir("pointermove", { pointerType: "mouse", clientX: i % 2 ? -500 : 800, clientY: 180 });
  assert.equal(f.api.estado.desenhos, antes, "canvas redesenhou antes do rAF");
  assert.equal(f.frames.size, 1, "pose e pintura não foram coalescidas no mesmo frame");
  f.quadro();
  assert.equal(f.api.estado.desenhos, antes + 1, "um frame pintou mais de uma vez");
  assert.equal(f.api.estado.lado, true, "a pintura não corresponde ao último ponteiro");
  assert.equal(f.pinturas.at(-1), "tres-quartos.webp", "o rosto lateral final não ficou realmente pintado");
  assert.equal(f.canvas.style.transform, calcularPose({ x: -1, y: 0.06 }));
});
