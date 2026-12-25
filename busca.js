// Busca do site inteiro. O índice é o próprio dados/mapa-paginas.json, o mesmo que monta o menu e o /mapa/.
export const limpo = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function montarIndice(dados) {
  const categoria = new Map(dados.categorias.map((c) => [c.id, c.nome]));
  return dados.paginas.filter((p) => p.situacao === "viva").map((p) => {
    const f = p.portfolio ?? {};
    const partes = (p.partes ?? []).map((s) => ({ nome: s.nome, url: s.url, texto: limpo(s.nome) }));
    const grupo = categoria.get(p.categoria);
    return {
      titulo: p.titulo, url: p.url, grupo, assunto: p.assunto, partes,
      // Do que mais identifica a página ao que menos identifica; o peso decide a ordem do resultado.
      campos: [[8, limpo(`${p.titulo} ${p.menu ?? ""}`)], [5, limpo([...(f.pilha ?? p.pilha ?? []), ...(f.areas ?? p.areas ?? [])].join(" "))], [4, partes.map((s) => s.texto).join(" ")],
        [3, limpo(grupo)], [2, limpo(p.url.replace(/^https:\/\/[^/]+/, ""))], [1, limpo(`${p.assunto} ${f.resumo ?? ""}`)]],
    };
  });
}

function peso(item, palavra) {
  let melhor = 0;
  for (const [valor, texto] of item.campos) {
    const i = texto.indexOf(palavra);
    if (i < 0) continue;
    // Começo de palavra vale o dobro: "rede" acha Redes antes de "enredo".
    const inicio = new RegExp(`(^|[^\\p{L}\\p{N}])${palavra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(texto);
    // Até três letras, só começo de palavra: "ia" não pode achar "história".
    if (inicio || palavra.length > 3) melhor = Math.max(melhor, inicio ? valor * 2 : valor);
  }
  return melhor;
}

export function procurar(indice, pergunta) {
  const palavras = limpo(pergunta).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  return indice.map((item, ordem) => {
    const pesos = palavras.map((p) => peso(item, p));
    if (pesos.includes(0)) return null;
    // Quando só o nome de uma parte combina, o resultado leva direto a ela.
    const noTitulo = palavras.every((p) => item.campos[0][1].includes(p));
    const parte = noTitulo ? undefined : item.partes.find((s) => palavras.every((p) => s.texto.includes(p)));
    return { item, parte, ordem, total: pesos.reduce((a, b) => a + b, 0) };
  }).filter(Boolean).sort((a, b) => b.total - a.total || a.ordem - b.ordem);
}
