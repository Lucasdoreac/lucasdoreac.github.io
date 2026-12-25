#!/usr/bin/env node
// Escreve na página inicial o que a vitrine mostra antes de qualquer script rodar: opções de busca e o
// primeiro exemplo do crivo já calculado. Também confere a origem de cada arquivo de vitrine/img.
// Uso: node scripts/vitrine.mjs            grava
//      node scripts/vitrine.mjs --conferir sai com 1 se a página ou o registro de mídia estiver desatualizado
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { passarNoCrivo, REGRAS, RESPOSTAS } from "../vitrine/crivo.js";
import { linhasHtml, resumo } from "../vitrine/crivo-tela.js";

const conferir = process.argv.includes("--conferir");
const antes = readFileSync("index.html", "utf8");
let html = antes;
const por = (marca, texto) => {
  const alvo = new RegExp(`(<!-- ${marca} -->)[\\s\\S]*?(<!-- /${marca} -->)`);
  if (!alvo.test(html)) throw new Error(`index.html sem a marca ${marca}`);
  html = html.replace(alvo, (_, a, b) => a + texto + b);
};
const unicos = (atributo) => [...new Set([...html.matchAll(new RegExp(`${atributo}="([^"]+)"`, "g"))].flatMap((m) => m[1].split("|")))].sort((a, b) => a.localeCompare(b, "pt-BR"));

// Cartões escritos à mão: área e tecnologia saem do mapa, o mesmo índice da busca do site.
for (const p of JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8")).paginas.filter((p) => p.areas)) {
  const estudo = p.partes[0].url.replace("https://lucasdoreac.github.io/", "");
  let achou = false;
  html = html.replace(/<article class="(cartao[^"]*)" data-areas="[^"]*" data-pilha="[^"]*">([\s\S]*?)<\/article>/g, (tudo, classe, dentro) => {
    if (!dentro.includes(`href="${estudo}"`)) return tudo;
    achou = true;
    return `<article class="${classe}" data-areas="${p.areas.join("|")}" data-pilha="${p.pilha.join("|")}">${dentro}</article>`;
  });
  if (!achou) throw new Error(`index.html sem o cartão de ${p.titulo}`);
}
por("areas", unicos("data-areas").map((a) => `<button type="button" class="filtro" data-area="${a}" aria-pressed="false">${a}</button>`).join(""));
por("pilhas", unicos("data-pilha").map((t) => `<option value="${t}">${t}</option>`).join(""));
html = html.replace(/(<output class="achar-total"[^>]*>)[^<]*/, (_, a) => `${a}${html.match(/data-areas="/g).length} projetos`);

const [primeira] = RESPOSTAS;
const r = passarNoCrivo(primeira.texto, REGRAS);
por("exemplos", RESPOSTAS.map((x, i) => `<button type="button" class="filtro" data-resposta="${x.id}" aria-pressed="${i === 0}">${x.nome}</button>`).join(""));
// Dentro de textarea o navegador mostraria comentários; por isso o conteúdo é trocado inteiro.
html = html.replace(/(<textarea id="crivo-texto"[^>]*>)[\s\S]*?(<\/textarea>)/, (_, a, b) => a + primeira.texto.replace(/&/g, "&amp;").replace(/</g, "&lt;") + b);
por("saida", `Código de saída ${r.codigo}. ${resumo(r)}`);
// A saída mostrada em cada pilar é a da simulação pública do próprio projeto, lida da página dele.
const semMarca = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
for (const [projeto, cenario] of [["escudo-mcp", "segredo"], ["crivo-ia", "falha"], ["trilha-controle", "pausa"]]) {
  const texto = readFileSync(`trabalho/${projeto}/index.html`, "utf8").match(new RegExp(`^\\s*${cenario}: ("(?:[^"\\\\]|\\\\.)*")`, "m"))?.[1];
  if (!texto) throw new Error(`trabalho/${projeto}: sem o cenário ${cenario}`);
  const linhas = JSON.parse(texto).split("\n").map((l, i) => {
    const classe = i === 0 ? "codigo" : /^(- \[|! |aguardando)/.test(l) ? "alerta" : "";
    return `<span${classe ? ` class="${classe}"` : ""}>${semMarca(l)}</span>`;
  });
  por(`saida-${projeto}`, `<figure class="cartao-saida"><pre>${linhas.join("")}</pre><figcaption>Simulação com dados fictícios</figcaption></figure>`);
}
por("linhas", "\n" + linhasHtml(r, primeira.texto) + "\n");

const problemas = [];
if (html !== antes) conferir ? problemas.push("index.html desatualizado: rode node scripts/vitrine.mjs") : writeFileSync("index.html", html);
const origem = JSON.parse(readFileSync("vitrine/origem.json", "utf8")).arquivos;
const pasta = readdirSync("vitrine/img").sort();
for (const f of pasta) {
  const o = origem[f];
  if (!o?.fonte || !o.autorizacao) problemas.push(`vitrine/img/${f}: sem fonte ou autorização em vitrine/origem.json`);
  if (!html.includes(`vitrine/img/${f}`)) problemas.push(`vitrine/img/${f}: não é usado na página`);
}
for (const f of Object.keys(origem)) if (!pasta.includes(f)) problemas.push(`${f}: está em origem.json e não existe`);
for (const [tag] of html.matchAll(/<(?:img|video)\b[^>]*>/g)) if (!/\bwidth="\d+"/.test(tag) || !/\bheight="\d+"/.test(tag)) problemas.push(`sem largura ou altura: ${tag.slice(0, 90)}`);
if (problemas.length) { console.error("vitrine:\n" + problemas.join("\n")); process.exit(1); }
console.log(`vitrine: página em dia, ${pasta.length} arquivos de mídia com origem registrada`);
