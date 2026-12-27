// Entende pedidos simples por regras fixas (não há modelo). Contrato: { fala, acoes: [{ nome, args }] }; as ações passam por agente.chamar.
const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Apenas uma ordem positiva e direta abre a página; citações, negações e perguntas informativas não navegam.
const comando = /^(?:(?:cao|por favor|pode)\s*[, ]\s*)*(?:abre|abrir|abra|va para|ir para|me leve|me leva|leva)\b/;
export const pedidoDeAcao = texto => comando.test(limpo(texto).trim()) || /^(?:destaca|destaque|marca|mostra a secao)\b/.test(limpo(texto).trim());
export function planejarRoteiro(texto, agente) {
  const t = limpo(texto).trim();
  const destaque = t.match(/^(?:destaca|destaque|marca|mostra a secao)\s+(?:a |o )?(?:secao )?(.+)/);
  if (destaque) return { origem: "roteiro", fala: "Vou destacar a seção.", acoes: [{ nome: "highlight_section", args: { section: destaque[1].trim() } }] };
  const abrir = comando.test(t);
  const consulta = t.replace(/^(?:(?:cao|por favor|pode)\s*[, ]\s*)*/, "").replace(/\b(abre|abrir|abra|va para|ir para|me leve|me leva|leva|mostra|quero ver|pagina|para|sobre|de|do|da|o|a|os|as)\b/g, " ").replace(/[^\p{L}\p{N} -]/gu, " ").replace(/\s+/g, " ").trim();
  const { results = [] } = consulta ? agente.chamar("search_site", { query: consulta.slice(0, 100) }) : {};
  if (!results.length) return { origem: "roteiro", fala: "Não achei isso no índice do site.", acoes: [] };
  return abrir
    ? { origem: "roteiro", fala: `Abrindo ${results[0].titulo}.`, acoes: [{ nome: "open_page", args: { url: results[0].url } }] }
    : { origem: "roteiro", fala: `Achei: ${results.slice(0, 3).map((r) => r.parte ?? r.titulo).join(", ")}.`, acoes: [], opcoes: results.slice(0, 3).map((r) => ({ titulo: r.parte ?? r.titulo, url: r.url })) };
}
