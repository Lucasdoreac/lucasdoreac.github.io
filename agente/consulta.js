// A consulta é isolada da navegação. O Worker já executou as ferramentas de leitura.
export const ENDPOINT = "https://cao-suporte-demo.ludoc-dev.workers.dev/api/support/avatar";
const leitura = new Set(["search_site", "get_project_details"]);
const resultado = (fala, opcoes = [], ferramentas = []) => ({ fala, opcoes, ferramentas });
export async function consultarIA(texto, { consentiu, permitidos, signal, buscar = fetch } = {}) {
  if (!consentiu) return resultado("Autorize o envio desta pergunta à Cloudflare primeiro.");
  if (typeof texto !== "string" || !texto.trim() || texto.length > 300) return resultado("Escreva uma pergunta de até 300 caracteres.");
  const limite = AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(20_000)]);
  try {
    limite.throwIfAborted();
    const r = await buscar(ENDPOINT, {
      method: "POST", signal: limite, credentials: "omit", redirect: "error", cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ consent: true, locale: "pt-BR", messages: [{ role: "user", content: texto.trim() }] }),
    });
    if (r.status === 429) return resultado("Limite temporário da IA. O guia local continua disponível; tente mais tarde.");
    if (!r.ok) return resultado("A IA não respondeu agora. Você pode usar o guia local.");
    const d = await r.json();
    limite.throwIfAborted();
    const chamadas = d?.message?.tool_calls;
    if (d?.status !== "generated" || typeof d.answer !== "string" || !d.answer.trim() || d.answer.length > 800
      || d.message?.role !== "assistant" || d.message.content !== d.answer || !Array.isArray(chamadas)
      || !chamadas.length || chamadas.length > 3 || chamadas.some(c => c?.type !== "function" || !leitura.has(c.function?.name)))
      return resultado("A resposta da IA não pôde ser validada.");
    // Fontes são dados, nunca comandos. O botão revalida a URL antes de abrir.
    const vistas = new Set(), opcoes = [];
    for (const f of Array.isArray(d.sources) ? d.sources.slice(0, 6) : []) {
      if (typeof f?.url !== "string" || !permitidos?.has(f.url) || vistas.has(f.url)
        || typeof f.title !== "string" || !f.title.trim()) continue;
      vistas.add(f.url); opcoes.push({ titulo: f.title.slice(0, 120), url: f.url });
      if (opcoes.length === 3) break;
    }
    if (!opcoes.length) return resultado("A IA não apresentou uma fonte pública verificável.");
    return resultado(d.answer, opcoes, [...new Set(chamadas.map(c => c.function.name))]);
  } catch (e) {
    return resultado(signal?.aborted ? "Consulta cancelada." : e?.name === "TimeoutError" ? "A consulta demorou demais. Tente mais tarde." : "A IA não respondeu agora. Você pode usar o guia local.");
  }
}
