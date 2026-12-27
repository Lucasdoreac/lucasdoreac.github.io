// Contrato de chamada de ferramenta no formato "traditional" do Workers AI
// (https://developers.cloudflare.com/workers-ai/features/function-calling/traditional/, lido em 27/12/2026).
// O backend manda `tools` ao modelo e devolve ao site choices[0].message; o site valida e executa.
const texto = (description, maxLength) => ({ type: "string", maxLength, description });
const PARAMETROS = {
  search_site: ["Search the public pages of this site.", { query: texto("Words in Portuguese.", 100) }],
  get_project_details: ["Details and proof links of one page.", { url: texto("Url returned by search_site.", 200) }],
  list_sections: ["Headings of the page the visitor is on.", {}],
  highlight_section: ["Scroll to and mark one heading of the current page.", { section: texto("Heading text.", 100) }],
  open_page: ["Open a page of this site.", { url: texto("Url returned by search_site.", 200) }],
};
export const MAX_CHAMADAS = 3;

export const ferramentasParaModelo = () => Object.entries(PARAMETROS).map(([name, [description, properties]]) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required: Object.keys(properties), additionalProperties: false } },
}));

// Aceita a mensagem do modelo e separa o que pode ser executado do que foi recusado (com o motivo).
export function interpretar(mensagem) {
  const acoes = [], recusadas = [];
  const chamadas = Array.isArray(mensagem?.tool_calls) ? mensagem.tool_calls : [];
  for (const [i, c] of chamadas.entries()) {
    const id = String(c?.id ?? `chamada-${i}`), nome = c?.function?.name;
    const recusar = (erro) => recusadas.push({ id, nome: String(nome).slice(0, 40), erro });
    if (i >= MAX_CHAMADAS) { recusar("too many calls"); continue; }
    if (!Object.hasOwn(PARAMETROS, nome)) { recusar("unknown tool"); continue; }
    let args;
    try { args = JSON.parse(c.function.arguments || "{}"); } catch { recusar("arguments are not JSON"); continue; }
    const propriedades = PARAMETROS[nome][1];
    const ruim = !args || typeof args !== "object" || Array.isArray(args)
      || Object.keys(args).some((k) => !Object.hasOwn(propriedades, k))
      || Object.entries(propriedades).some(([k, p]) => typeof args[k] !== "string" || !args[k].trim() || args[k].length > p.maxLength);
    if (ruim) { recusar("invalid arguments"); continue; }
    acoes.push({ id, nome, args });
  }
  const fala = typeof mensagem?.content === "string" ? mensagem.content.slice(0, 800) : "";
  return { fala, acoes, recusadas };
}

// O que volta ao modelo na próxima volta: o pedido dele e o retorno observado de cada chamada.
export function retornoParaModelo(mensagem, resultados) {
  return [{ role: "assistant", tool_calls: mensagem.tool_calls }, ...resultados.map(({ id, resultado }) => ({ role: "tool", tool_call_id: id, content: JSON.stringify(resultado).slice(0, 1500) }))];
}
