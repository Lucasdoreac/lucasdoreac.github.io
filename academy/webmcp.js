// Ferramentas WebMCP da Academy, somente leitura: lições do índice público do site e rotas de paginas.js.
// Sem document.modelContext nada é registrado nem baixado.
import { limpo } from "../busca.js";

const BASE = "https://lucasdoreac.github.io/academy/";
const MAX_SAIDA = 1500, MAX_BUSCA = 100, MAX_URL = 200, TRECHO = 1000;

export function montarItens(dados, rotas) {
  const academy = dados.paginas.find((p) => p.url === BASE);
  const licoes = (academy.partes ?? []).map((s) => ({ titulo: s.nome, url: s.url }));
  const internas = Object.entries(rotas).filter(([k]) => /^(glossario|trilhas)\//.test(k)).map(([k, v]) => ({ titulo: v.t, url: `${BASE}#/${k}`, rota: k }));
  return [...licoes, ...internas];
}

export function criarFerramentas(itens, lerTexto) {
  const porUrl = new Map(itens.map((i) => [i.url, i]));
  return [
    {
      name: "search_lessons",
      title: "Buscar lições da Academy",
      description: "Searches LUDOC Academy lessons, course tracks and glossary entries by title, in Portuguese.",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string", maxLength: MAX_BUSCA, description: "Words from the title, in Portuguese." } },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      execute({ query } = {}) {
        if (typeof query !== "string" || !query.trim() || query.length > MAX_BUSCA)
          return { error: `Send a query with 1 to ${MAX_BUSCA} characters.` };
        const palavras = limpo(query).split(/\s+/).filter(Boolean);
        const achados = itens.filter((i) => palavras.every((p) => limpo(i.titulo).includes(p)));
        const results = achados.slice(0, 10).map(({ titulo, url }) => ({ titulo, url }));
        while (JSON.stringify({ total: achados.length, results }).length > MAX_SAIDA) results.pop();
        return { total: achados.length, results };
      },
    },
    {
      name: "read_lesson",
      title: "Ler uma lição",
      description: "Returns the text of one lesson or glossary entry in short chunks. Call again with nextOffset to continue.",
      inputSchema: {
        type: "object",
        properties: {
          url: { type: "string", maxLength: MAX_URL, description: "An url exactly as returned by search_lessons." },
          offset: { type: "integer", minimum: 0, default: 0, description: "Where to continue reading." },
        },
        required: ["url"],
      },
      annotations: { readOnlyHint: true },
      async execute({ url, offset = 0 } = {}, { signal } = {}) {
        const item = typeof url === "string" && porUrl.get(url);
        if (!item || !Number.isInteger(offset) || offset < 0) return { error: "Use an url returned by search_lessons and an offset of 0 or more." };
        let texto;
        try { texto = (await lerTexto(item, signal)).replace(/\s+/g, " ").trim(); }
        catch (e) { if (signal?.aborted) throw e; return { error: "Could not load this lesson now." }; }
        let tamanho = TRECHO, saida;
        do {
          const fim = offset + tamanho;
          saida = { titulo: item.titulo, url, total: texto.length, text: texto.slice(offset, fim), ...(fim < texto.length && { nextOffset: fim }) };
          tamanho -= 100;
        } while (JSON.stringify(saida).length > MAX_SAIDA);
        return saida;
      },
    },
  ];
}

async function registrar() {
  if (!document.modelContext?.registerTool) return;
  const r = await fetch(new URL("../dados/mapa-paginas.json", import.meta.url));
  if (!r.ok) throw new Error(`índice do site: ${r.status}`);
  // academyPaginas vem de paginas.js, carregado antes por <script defer>.
  const rotas = academyPaginas;
  const lerTexto = async (item, signal) => {
    let html = item.rota && rotas[item.rota].h;
    if (!html) {
      // Endereço do índice, buscado na própria origem (também vale em cópia local).
      const resposta = await fetch(new URL(item.url.slice(BASE.length), new URL("./", import.meta.url)), { signal });
      if (!resposta.ok) throw new Error(String(resposta.status));
      html = await resposta.text();
    }
    const doc = new DOMParser().parseFromString(html, "text/html");
    const corpo = doc.querySelector("main") ?? doc.body;
    corpo.querySelectorAll("script, style, nav, svg").forEach((n) => n.remove());
    return corpo.textContent;
  };
  const desfazer = new AbortController();
  try {
    for (const f of criarFerramentas(montarItens(await r.json(), rotas), lerTexto)) await document.modelContext.registerTool(f, { signal: desfazer.signal });
  } catch (e) {
    desfazer.abort();
    throw e;
  }
}

if (typeof document !== "undefined") registrar().catch((e) => console.warn("WebMCP não registrado:", e.message));
