// Ferramentas WebMCP do site: somente leitura, sobre o mesmo índice público da busca (dados/mapa-paginas.json).
// Sem document.modelContext (quase todo navegador hoje) nada é registrado nem baixado.
import { montarIndice, procurar } from "./busca.js";

const LIMITE = 8;
// Orçamento de saída recomendado pelo Chrome (WebMCP, secure-tools). Entrada não tem limite oficial: estes são nossos.
const MAX_SAIDA = 1500;
const MAX_BUSCA = 100;
const MAX_URL = 200;

// Encolhe a lista até a resposta caber no orçamento.
const caber = (lista, montar) => {
  let n = lista.length;
  while (n > 0 && JSON.stringify(montar(lista.slice(0, n))).length > MAX_SAIDA) n--;
  return montar(lista.slice(0, n));
};

export function criarFerramentas(dados) {
  const indice = montarIndice(dados);
  const paginas = new Map(dados.paginas.filter((p) => p.situacao === "viva").map((p) => [p.url, p]));
  // Endereço de parte aponta para a página dona. Página vence parte; entre partes iguais, a primeira do índice.
  const donas = new Map();
  for (const p of paginas.values()) for (const parte of p.partes ?? []) if (!donas.has(parte.url)) donas.set(parte.url, { p, parte });
  const resumir = (p) => ({ titulo: p.titulo, pageUrl: p.url, assunto: p.assunto, estado: p.portfolio?.estado });
  return [
    {
      name: "search_site",
      title: "Buscar no site do Hako",
      description: "Searches the public pages and projects of Lucas Dórea Cardoso (Hako): tools, games, study material, research and services. Queries in Portuguese work best.",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string", maxLength: MAX_BUSCA, description: "Words to search for, in Portuguese." } },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      execute({ query } = {}) {
        if (typeof query !== "string" || !query.trim() || query.length > MAX_BUSCA)
          return { error: `Send a query with 1 to ${MAX_BUSCA} characters.` };
        const achados = procurar(indice, query);
        const itens = achados.slice(0, LIMITE).map((r) => ({
          ...resumir(paginas.get(r.item.url)), url: r.parte?.url ?? r.item.url, ...(r.parte && { parte: r.parte.nome }),
        }));
        return caber(itens, (results) => ({ total: achados.length, results }));
      },
    },
    {
      name: "get_project_details",
      title: "Detalhes de um projeto",
      description: "Returns one public page or project with its summary, status, parts and links that prove it (repository, downloads, checksums).",
      inputSchema: {
        type: "object",
        properties: { url: { type: "string", maxLength: MAX_URL, description: "A url or pageUrl exactly as returned by search_site." } },
        required: ["url"],
      },
      annotations: { readOnlyHint: true },
      execute({ url } = {}) {
        const valida = typeof url === "string" && url.length <= MAX_URL;
        const { p, parte } = (valida && (paginas.has(url) ? { p: paginas.get(url) } : donas.get(url))) || {};
        if (!p) return { error: "Unknown address. Use an url returned by search_site." };
        const f = p.portfolio ?? {};
        const partes = (p.partes ?? []).map((s) => ({ nome: s.nome, url: s.url }));
        const provas = (f.provas ?? []).map(([nome, endereco]) => ({ nome, url: endereco }));
        return caber(partes, (cabem) => ({
          ...resumir(p), ...(parte && { parte: { nome: parte.nome, url: parte.url } }), resumo: f.resumo, provas,
          totalPartes: partes.length, partes: cabem,
        }));
      },
    },
  ];
}

export async function registrar(contexto, carregar) {
  if (!contexto?.registerTool) return [];
  const ferramentas = criarFerramentas(await carregar());
  // Falhou uma, desfaz as já registradas.
  const desfazer = new AbortController();
  try {
    for (const f of ferramentas) await contexto.registerTool(f, { signal: desfazer.signal });
  } catch (e) {
    desfazer.abort();
    throw e;
  }
  return ferramentas.map((f) => f.name);
}

if (typeof document !== "undefined") {
  registrar(document.modelContext, async () => {
    const r = await fetch(new URL("./dados/mapa-paginas.json", import.meta.url));
    if (!r.ok) throw new Error(`índice do site: ${r.status}`);
    return r.json();
  }).catch((e) => console.warn("WebMCP não registrado:", e.message));
}
