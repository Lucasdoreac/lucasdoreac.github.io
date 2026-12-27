// Quem escolhe as ações. Contrato: { fala, acoes: [{ nome, args }], origem }. As ações passam sempre por agente.chamar.
// planejarRoteiro é FIXTURE (regras fixas, sem modelo). planejarPeloSuporte usa o endpoint que o site já tem.
import { interpretar } from "./contrato.js";
const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function planejarRoteiro(texto, agente) {
  const t = limpo(texto);
  const destaque = t.match(/(?:destaca|destaque|marca|mostra a secao)\s+(?:a |o )?(?:secao )?(.+)/);
  if (destaque) return { origem: "roteiro", fala: "Vou destacar a seção.", acoes: [{ nome: "highlight_section", args: { section: destaque[1].trim() } }] };
  const abrir = /\b(abre|abrir|abra|va para|ir para|leva|me leve)\b/.test(t);
  const consulta = t.replace(/\b(abre|abrir|abra|va para|ir para|me leve|me leva|leva|mostra|quero ver|pagina|para|sobre|de|do|da|o|a|os|as)\b/g, " ").replace(/[^\p{L}\p{N} -]/gu, " ").replace(/\s+/g, " ").trim();
  const { results = [] } = consulta ? agente.chamar("search_site", { query: consulta.slice(0, 100) }) : {};
  if (!results.length) return { origem: "roteiro", fala: "Não achei isso no índice do site.", acoes: [] };
  return abrir
    ? { origem: "roteiro", fala: `Abrindo ${results[0].titulo}.`, acoes: [{ nome: "open_page", args: { url: results[0].url } }] }
    : { origem: "roteiro", fala: `Achei: ${results.slice(0, 3).map((r) => r.parte ?? r.titulo).join(", ")}.`, acoes: [], opcoes: results.slice(0, 3).map((r) => ({ titulo: r.parte ?? r.titulo, url: r.url })) };
}

// Limite comprovado: o endpoint devolve { status, answer, sources }, não chamadas de ferramenta.
// Por isso as fontes viram sugestões que a pessoa clica; nada é executado por escolha do modelo.
export async function planejarPeloSuporte(historico, { endpoint, signal, consentiu, buscar = fetch }) {
  if (!consentiu) return { origem: "suporte", fala: "Para perguntar ao modelo, autorize o envio à Cloudflare.", acoes: [] };
  const r = await buscar(endpoint, { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: historico.slice(-5), locale: "pt-BR", consent: true }), cache: "no-store", credentials: "omit", redirect: "error" });
  if (r.status === 429) return { origem: "suporte", fala: "Limite temporário do atendimento. Tente mais tarde.", acoes: [] };
  const d = r.ok ? await r.json().catch(() => null) : null;
  // Quando o backend passar a devolver a mensagem do modelo com tool_calls, o site já a entende.
  if (d?.message?.tool_calls) {
    const { fala, acoes, recusadas } = interpretar(d.message);
    return { origem: "modelo", fala: fala || (acoes.length ? "Certo." : "Não posso fazer isso neste site."), acoes, recusadas };
  }
  if (typeof d?.answer !== "string" || d.answer.length > 800) return { origem: "suporte", fala: "O modelo não respondeu agora.", acoes: [] };
  const opcoes = (Array.isArray(d.sources) ? d.sources : []).filter((f) => typeof f?.url === "string").slice(0, 3).map((f) => ({ titulo: String(f.title).slice(0, 120), url: f.url }));
  return { origem: "suporte", fala: d.answer, acoes: [], opcoes };
}
