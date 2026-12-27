// Motor PT-BR provisório para voz.js: Piper (VITS) via @diffusionstudio/vits-web 1.0.3, num Web Worker.
// Devolve a função `carregarModelo`. Nada é baixado até ela ser chamada (depois do consentimento).
// O texto fica no aparelho; biblioteca e modelo vêm de jsdelivr, cdnjs e huggingface.co e o modelo fica no OPFS.
export function carregarPiper({ voz = "pt_BR-faber-medium", aoProgresso = () => {}, criarTrabalhador = () => new Worker(new URL("./piper-worker.js", import.meta.url), { type: "module" }) } = {}) {
  let trabalhador = null, n = 0;
  const pendentes = new Map();
  const fechar = (motivo) => {
    trabalhador?.terminate(); trabalhador = null;
    for (const p of pendentes.values()) p.erro(new Error(motivo));
    pendentes.clear();
  };
  const abrir = () => {
    trabalhador = criarTrabalhador();
    trabalhador.onmessage = ({ data }) => {
      if (data.progresso) return aoProgresso(data.progresso);
      const p = pendentes.get(data.id); pendentes.delete(data.id);
      if (data.erro) p?.erro(new Error(data.erro)); else p?.ok(data);
    };
    trabalhador.onerror = (e) => fechar(e.message || "falha no trabalhador de voz");
  };
  const pedir = (texto, v, primeira = false) => new Promise((ok, erro) => {
    if (!trabalhador) abrir();
    const id = ++n;
    pendentes.set(id, { ok, erro });
    trabalhador.postMessage({ id, texto, voz: v, primeira });
  });
  return async ({ signal } = {}) => {
    signal?.throwIfAborted();
    const desistir = () => fechar("liberado"); // encerrar o worker interrompe o download
    signal?.addEventListener("abort", desistir);
    try { await pedir("oi", voz, true); } // baixa e confere o modelo com uma síntese curta
    finally { signal?.removeEventListener("abort", desistir); }
    return {
      generate: async (texto, { voice }) => { const { audio, sampling_rate } = await pedir(texto, voice); return { audio, sampling_rate }; },
      // A inferência não aceita cancelamento: encerrar o worker é o que de fato a interrompe.
      interromper: () => fechar("interrompido"),
      dispose: () => fechar("liberado"),
    };
  };
}
