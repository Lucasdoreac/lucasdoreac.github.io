// Adaptador local: preserva o contrato de consentimento, lifecycle e barge-in do candidato Muse V3.
// Vozes sintéticas Pingo-PTBR (SemFence), não identidade definitiva. Sem SpeechSynthesis genérico.
const VOZES = new Map([["F_s4", 0], ["M_sm4", 1]]);
// Só o texto enviado à voz muda; o texto da tela continua como foi escrito.
const PRONUNCIA = { CAO: "Cal", HAKO: "Rrako", Hako: "Rrako", Worker: "uôrquer", Cloudflare: "cláudi flér", Codex: "côdecs" };
const ESCRITAS = new RegExp(`\\b(${Object.keys(PRONUNCIA).join("|")})\\b`, "g");
export const pronunciar = (texto) => String(texto).replace(ESCRITAS, (t) => PRONUNCIA[t]);
const mensagem = (e) => e instanceof Error ? e.message : String(e);

export function criarMotorPingo(fabrica = () => new Worker(new URL("./pingo/worker.js", import.meta.url), { type: "module" })) {
  let worker = null, espera = null, seq = 0, pronto = false, geracao = 0;
  function terminar(erro = new Error("Síntese cancelada")) {
    const w = worker; worker = null; pronto = false;
    if (w) { w.onmessage = null; w.onerror = null; w.terminate(); }
    if (espera) { const e = espera; espera = null; clearTimeout(e.timer); e.reject(erro); }
  }
  function requisitar(type, data, timeoutMs) {
    if (espera) return Promise.reject(new Error("Síntese já em andamento"));
    return new Promise((resolve, reject) => {
      const id = ++seq;
      try {
        if (!worker) {
          const w = fabrica(); worker = w;
          w.onmessage = ({ data: r }) => {
            if (worker !== w || !espera || !r) return;
            const e = espera;
            if (r.type === "error" && (r.id === undefined || r.id === e.id)) return terminar(new Error(r.message || "Modelo indisponível"));
            if ((e.type === "load" && r.type === "ready") || (e.type === "speak" && r.type === "done" && r.id === e.id)) {
              espera = null; clearTimeout(e.timer); if (e.type === "load") pronto = true; e.resolve(r);
            }
          };
          w.onerror = () => { if (worker === w) terminar(new Error("Motor de voz indisponível")); };
        }
        const timer = setTimeout(() => terminar(new Error("Tempo de síntese esgotado")), timeoutMs);
        espera = { id, type, resolve, reject, timer };
        worker.postMessage({ type, id, ...data });
      } catch (e) { terminar(e); reject(e); }
    });
  }
  return {
    async carregar() { if (!pronto) await requisitar("load", {}, 60000); },
    async gerar(texto, voz) { const g = geracao; await this.carregar(); if (g !== geracao) throw Error("Síntese cancelada"); return requisitar("speak", { text: texto, voice: VOZES.get(voz), speed: 1 }, 25000); },
    cancelar() { geracao++; if (espera) terminar(); },
    liberar() { geracao++; terminar(); },
  };
}

export function criarVoz({ aoAmplitude = () => {}, aoEstado = () => {},
  criarMotor = () => criarMotorPingo(),
  criarContexto = () => new (globalThis.AudioContext || globalThis.webkitAudioContext)(),
  quadro = (fn) => requestAnimationFrame(fn), cancelarQuadro = (id) => cancelAnimationFrame(id),
} = {}) {
  let motor = null, ctx = null, fonte = null, frame = null, permitido = false, vida = 0, turno = 0;
  const estado = aoEstado;
  function pararFonte() {
    if (frame !== null) { cancelarQuadro(frame); frame = null; }
    if (fonte) { const f = fonte; fonte = null; f.onended = null; try { f.stop(); } catch {} f.disconnect?.(); }
    aoAmplitude(null); // null devolve a mandíbula à câmera ou ao repouso
  }
  function cancelar() { turno++; pararFonte(); motor?.cancelar(); estado("repouso"); }
  async function autorizar(consentiu) {
    if (!consentiu) throw Error("Download exige consentimento");
    if (permitido) return true;
    const v = ++vida;
    // AudioContext.resume é iniciado diretamente no gesto, antes de qualquer download.
    try {
      ctx = ctx || criarContexto();
      const resume = ctx.resume?.();
      estado("baixando-modelo"); motor = criarMotor();
      const m = motor;
      await resume;
      if (v !== vida || motor !== m) return false;
      await m.carregar();
      if (v !== vida || motor !== m) return false;
      permitido = true; estado("pronto"); return true;
    } catch (e) { if (v === vida) { liberar(); estado("erro"); } throw Error(mensagem(e)); }
  }
  async function sintetizar(texto, { voz = "M_sm4" } = {}) {
    if (!permitido || !motor) return { ok: false, erro: "Voz não autorizada" };
    const t = String(texto ?? "").trim();
    if (!t || t.length > 500 || !VOZES.has(voz)) return { ok: false, erro: "Texto ou voz inválidos" };
    const meu = ++turno, v = vida, m = motor; pararFonte(); m.cancelar(); estado("sintetizando");
    const atual = () => meu === turno && v === vida && m === motor && permitido;
    try {
      const r = await m.gerar(pronunciar(t), voz);
      if (!atual()) return { cancelado: true };
      const amostras = r.audio, taxa = r.sampleRate;
      if (!(amostras instanceof Float32Array) || taxa !== 16000 || !amostras.length || amostras.length > 16000 * 60 || amostras.some(x => !Number.isFinite(x))) throw Error("Áudio inválido");
      await ctx.resume?.();
      if (!atual()) return { cancelado: true };
      const buf = ctx.createBuffer(1, amostras.length, taxa); buf.copyToChannel(amostras, 0);
      const f = ctx.createBufferSource(); fonte = f; f.buffer = buf; f.connect(ctx.destination);
      const inicio = ctx.currentTime;
      f.onended = () => { if (!atual() || fonte !== f) return; fonte = null; f.disconnect?.(); if (frame !== null) cancelarQuadro(frame); frame = null; aoAmplitude(null); estado("repouso"); };
      function amplitude() {
        if (!atual() || fonte !== f) return;
        const p = Math.max(0, Math.floor((ctx.currentTime - inicio) * taxa));
        let s = 0, n = 0; for (let i = p; i < Math.min(amostras.length, p + 480); i++) { s += amostras[i] * amostras[i]; n++; }
        aoAmplitude(n ? Math.min(1, Math.sqrt(s / n) * 4) : 0);
        frame = quadro(amplitude);
      }
      estado("falando"); f.start(); if (fonte === f) amplitude();
      return { ok: true, voz, rotulo: "Pingo-PTBR sintético local", segundos: amostras.length / taxa };
    } catch (e) { if (atual()) { pararFonte(); estado("erro"); return { ok: false, erro: mensagem(e) }; } return { cancelado: true }; }
  }
  function liberar() {
    vida++; permitido = false; cancelar(); motor?.liberar(); motor = null;
    const c = ctx; ctx = null; Promise.resolve(c?.close?.()).catch(() => {}); estado("liberado");
  }
  return { autorizar, sintetizar, cancelar, liberar };
}
