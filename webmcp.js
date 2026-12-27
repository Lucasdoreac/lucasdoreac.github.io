// Ferramentas WebMCP do site: somente leitura, sobre o mesmo índice público da busca (dados/mapa-paginas.json).
// Sem document.modelContext (quase todo navegador hoje) nada é registrado nem baixado.
import { montarIndice, procurar } from "./busca.js";

const LIMITE = 8;

export function criarFerramentas(dados) {
  const indice = montarIndice(dados);
  const paginas = new Map(dados.paginas.filter((p) => p.situacao === "viva").map((p) => [p.url, p]));
  const resumir = (url) => {
    const p = paginas.get(url);
    return { titulo: p.titulo, url: p.url, assunto: p.assunto, estado: p.portfolio?.estado };
  };
  return [
    {
      name: "search_site",
      title: "Buscar no site do Hako",
      description: "Searches the public pages and projects of Lucas Dórea Cardoso (Hako): tools, games, study material, research and services. Queries in Portuguese work best.",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string", description: "Words to search for, in Portuguese." } },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      execute({ query } = {}) {
        if (typeof query !== "string" || !query.trim()) return { error: "Send a non-empty query." };
        const achados = procurar(indice, query);
        return {
          total: achados.length,
          results: achados.slice(0, LIMITE).map((r) => ({ ...resumir(r.item.url), ...(r.parte && { parte: r.parte.nome, url: r.parte.url }) })),
        };
      },
    },
    {
      name: "get_project_details",
      title: "Detalhes de um projeto",
      description: "Returns one public page or project with its summary, status, parts and links that prove it (repository, downloads, checksums).",
      inputSchema: {
        type: "object",
        properties: { url: { type: "string", description: "Page address exactly as returned by search_site." } },
        required: ["url"],
      },
      annotations: { readOnlyHint: true },
      execute({ url } = {}) {
        const p = paginas.get(url);
        if (!p) return { error: "Unknown address. Use an url returned by search_site." };
        const f = p.portfolio ?? {};
        return {
          ...resumir(p.url),
          resumo: f.resumo,
          partes: (p.partes ?? []).map((s) => ({ nome: s.nome, url: s.url })),
          provas: (f.provas ?? []).map(([nome, endereco]) => ({ nome, url: endereco })),
        };
      },
    },
  ];
}

export async function registrar(contexto, carregar) {
  if (!contexto?.registerTool) return [];
  const ferramentas = criarFerramentas(await carregar());
  for (const f of ferramentas) await contexto.registerTool(f);
  return ferramentas.map((f) => f.name);
}

if (typeof document !== "undefined") {
  registrar(document.modelContext, async () => {
    const r = await fetch(new URL("./dados/mapa-paginas.json", import.meta.url));
    if (!r.ok) throw new Error(`índice do site: ${r.status}`);
    return r.json();
  }).catch((e) => console.warn("WebMCP não registrado:", e.message));
}
