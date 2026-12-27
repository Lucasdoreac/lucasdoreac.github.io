// Adaptador de áudio da voz do CAO (base: adaptador v3 do Muse, 27/12/2026). CANDIDATO: não está ligado à tela.
// O motor é injetado em `carregarModelo` (ver piper.js) e devolve { generate(texto, { voice }), interromper?, dispose? }.
// generate devolve { audio: Float32Array, sampling_rate }. (kokoro-js 1.2.1 não serve: só inglês.)
const VOZES = new Set(["pt_BR-faber-medium"]) // edresson-low falha: recebe fonema que o modelo não tem (CI, 27/12);
const CANCELADO = Symbol("cancelado");
const MAX_SEGUNDOS = 60;

const audioValido = (a) => a?.audio instanceof Float32Array && Number.isInteger(a.sampling_rate)
  && a.sampling_rate >= 8000 && a.sampling_rate <= 48000 && a.audio.length > 0 && a.audio.length <= a.sampling_rate * MAX_SEGUNDOS;

export function criarVoz({ aoAmplitude = () => {}, aoEstado = () => {}, carregarModelo, criarContexto = () => new AudioContext(), prazoCargaMs = 120000, prazoAudioMs = 1500 } = {}) {
  let modelo = null, carregando = null, turno = 0, vida = 0, ctx = null, fonte = null, envelope = 0, abortar = null, gerando = false, carga = null;

  // Chamar direto no gesto do visitante: criar e retomar o áudio antes de qualquer await.
  function preparar() {
    try {
      ctx ||= criarContexto();
      ctx.resume?.()?.catch?.(() => {});
    } catch { ctx = null; }
    return ctx !== null;
  }

  async function autorizar(consentiu) {
    if (!consentiu) throw new Error("Download do modelo exige consentimento.");
    preparar();
    if (modelo) return modelo;
    if (!carregarModelo) throw new Error("Não há motor de voz PT-BR para o navegador.");
    if (!carregando) {
      aoEstado("baixando-modelo");
      const minhaVida = vida;
      // Retirar o consentimento (liberar) ou estourar o prazo encerra o download em curso.
      const controle = (carga = new AbortController());
      const prazo = setTimeout(() => controle.abort(new Error("a voz demorou demais para carregar")), prazoCargaMs);
      const interrompida = new Promise((_, erro) => controle.signal.addEventListener("abort", () => erro(controle.signal.reason)));
      carregando = Promise.race([carregarModelo({ signal: controle.signal }), interrompida]).then((m) => {
        if (minhaVida !== vida) { m?.dispose?.(); return null; } // liberado durante o carregamento
        modelo = m; aoEstado("pronto"); return m;
      }, (e) => { if (minhaVida !== vida) return null; aoEstado("erro"); throw e; })
        .finally(() => { clearTimeout(prazo); if (minhaVida === vida) carregando = null; });
    }
    return carregando;
  }

  function pararFonte() {
    clearInterval(envelope);
    const f = fonte; fonte = null;
    if (f) { f.onended = null; try { f.stop(); } catch {} f.disconnect?.(); }
    aoAmplitude(0);
  }

  // Encerra o turno atual: quem está esperando em sintetizar() volta na hora.
  function encerrarTurno() {
    turno++;
    abortar?.(); abortar = null;
    if (gerando) { gerando = false; modelo?.interromper?.(); }
    pararFonte();
  }

  async function sintetizar(texto, { voz = "pt_BR-faber-medium", timeoutMs = 30000 } = {}) {
    if (!modelo) return { ok: false, erro: "Modelo não autorizado/carregado." };
    if (!VOZES.has(voz)) return { ok: false, erro: "Voz fora da whitelist." };
    if (typeof texto !== "string" || !texto.trim() || texto.length > 500) return { ok: false, erro: "Texto vazio ou acima de 500 caracteres." };
    encerrarTurno();
    const meu = turno;
    const cancelamento = new Promise((ok) => { abortar = () => ok(CANCELADO); });
    if (!preparar()) return { ok: false, erro: "Áudio indisponível." };
    aoEstado("sintetizando");
    let prazo, prazoAudio;
    try {
      const limite = new Promise((_, erro) => { prazo = setTimeout(() => erro(new Error("timeout")), timeoutMs); });
      // O prazo cobre geração e retomada do áudio. Cancelar não interrompe a inferência; o resultado é descartado.
      gerando = true;
      const audio = await Promise.race([modelo.generate(texto, { voice: voz }), limite, cancelamento]);
      if (meu === turno) gerando = false;
      if (audio === CANCELADO || meu !== turno) return { cancelado: true };
      if (!audioValido(audio)) throw new Error("áudio inválido");
      // Sem toque, resume() pode ficar pendente para sempre: espera pouco.
      const semToque = new Promise((ok) => { prazoAudio = setTimeout(ok, prazoAudioMs); });
      if (await Promise.race([ctx.resume?.(), semToque, cancelamento]) === CANCELADO || meu !== turno) return { cancelado: true };
      if (ctx.state && ctx.state !== "running") throw new Error("áudio bloqueado: precisa de um toque");
      tocar(audio, meu);
      return { ok: true, voz, rotulo: "voz provisória (não é a voz final do CAO)" };
    } catch (e) {
      if (meu !== turno) return { cancelado: true };
      if (gerando) { gerando = false; modelo?.interromper?.(); } // prazo estourado
      pararFonte(); aoEstado("erro");
      return { ok: false, erro: e.message };
    } finally {
      clearTimeout(prazo); clearTimeout(prazoAudio);
    }
  }

  function tocar({ audio, sampling_rate }, meu) {
    const buf = ctx.createBuffer(1, audio.length, sampling_rate);
    buf.copyToChannel(audio, 0);
    const f = ctx.createBufferSource();
    fonte = f; f.buffer = buf; f.connect(ctx.destination);
    f.onended = () => { if (meu !== turno) return; pararFonte(); aoEstado("repouso"); };
    const inicio = ctx.currentTime, janela = Math.round(sampling_rate * 0.04);
    aoEstado("falando");
    // A boca segue o relógio do áudio, não um contador próprio.
    envelope = setInterval(() => {
      const i = Math.floor((ctx.currentTime - inicio) * sampling_rate);
      let soma = 0;
      for (let j = i; j < i + janela && j < audio.length; j++) soma += Math.abs(audio[j]);
      aoAmplitude(Math.min(1, soma / janela * 4));
    }, 40);
    f.start();
  }

  function cancelar() { encerrarTurno(); if (modelo) aoEstado("repouso"); }
  function liberar() {
    vida++; encerrarTurno();
    carga?.abort(new Error("liberado")); carga = null;
    modelo?.dispose?.(); modelo = null; carregando = null;
    ctx?.close?.()?.catch?.(() => {}); ctx = null;
    aoEstado("liberado");
  }
  return { preparar, autorizar, sintetizar, cancelar, liberar };
}
