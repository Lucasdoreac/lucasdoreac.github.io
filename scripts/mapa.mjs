#!/usr/bin/env node
// Monta, a partir de dados/mapa-paginas.json, o menu de todas as páginas, a página /mapa/ e o sitemap.xml.
// Uso: node scripts/mapa.mjs            grava os arquivos
//      node scripts/mapa.mjs --conferir sai com 1 se algum arquivo estiver diferente do que os dados mandam
//      node scripts/mapa.mjs --ao-vivo  abre cada endereço e sai com 1 se algum não responder 200
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, posix } from "node:path";

const BASE = "https://lucasdoreac.github.io/";
const dados = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const vivas = dados.paginas.filter((p) => p.situacao === "viva");
const daCategoria = (id) => vivas.filter((p) => p.categoria === id);
const planejadas = dados.paginas.filter((p) => p.situacao === "planejada");
const caminho = (url) => url.replace(BASE, "/");

if (process.argv.includes("--ao-vivo")) {
  const ruins = [];
  for (const p of vivas) {
    for (const url of [p.url, ...(p.partes ?? []).map((s) => s.url)]) {
      const r = await fetch(url).catch((e) => ({ status: e.message }));
      if (r.status !== 200) ruins.push(`${r.status} ${url}`);
    }
  }
  console.log(ruins.length ? `fora do ar:\n${ruins.join("\n")}` : "todas as páginas do mapa respondem 200");
  process.exit(ruins.length ? 1 : 0);
}

// Endereço relativo quando a página mora neste repositório; completo quando outro repositório a serve.
const local = (url) => {
  if (!url.startsWith(BASE)) return false;
  const c = url.slice(BASE.length).split("#")[0];
  return c === "" || existsSync(c.endsWith("/") ? c + "index.html" : c);
};
const ligar = (url, raiz) => (local(url) ? (raiz + url.slice(BASE.length)) || "./" : url);
const atual = (url, pagina) => (url === pagina ? ' aria-current="page"' : "");

const DIRETOS = [
  ["Projetos", "#projetos"],
  ["Serviços", "#servicos"],
  ["CAO", "cao/"],
  ["Currículo", "cv/"],
  ["Contato", "#contato"],
];

function menu(pagina, raiz, listaPropria) {
  const direto = DIRETOS.map(([nome, destino]) => {
    const url = BASE + destino;
    const href = destino.startsWith("#") ? (pagina === BASE ? destino : raiz + destino) : destino === "cao/" ? url : raiz + destino;
    return `<li><a href="${href}"${atual(url, pagina)}>${nome}</a></li>`;
  }).join("");
  const grupos = dados.categorias.map((c) => {
    const todas = daCategoria(c.id);
    const itens = todas.filter((p) => p.menu).map((p) => `<li><a href="${ligar(p.url, raiz)}"${atual(p.url, pagina)}>${esc(p.menu)}</a></li>`).join("");
    return `<section><h2><a href="${raiz}mapa/#${c.id}">${esc(c.nome)} <span>${todas.length}</span></a></h2><ul>${itens}</ul></section>`;
  }).join("\n        ");
  return `<nav aria-label="Navegação principal"><ul class="menu">${listaPropria ?? direto}</ul>
      <button class="menu-abrir" type="button" popovertarget="menu-site" aria-controls="menu-site"><span class="longo">Todas as páginas</span><span class="curto">Menu</span></button>
      <div class="menu-painel" id="menu-site" popover>
        <ul class="menu-diretos">${direto}</ul>
        <div class="menu-grupos">
        ${grupos}
        </div>
        <p class="menu-mapa"><a href="${raiz}mapa/"${atual(BASE + "mapa/", pagina)}>Mapa do site: ${vivas.length} páginas, com endereço e assunto →</a></p>
      </div>
    </nav>`;
}

function paginaMapa(molde) {
  const grupos = dados.categorias.map((c) => {
    const itens = daCategoria(c.id).map((p) => {
      const partes = (p.partes ?? []).map((s) => `<li><a href="${ligar(s.url, "../")}">${esc(s.nome)}</a></li>`).join("");
      return `<li class="folha">
            <h3><a href="${ligar(p.url, "../")}">${esc(p.titulo)}</a></h3>
            <p>${esc(p.assunto)}</p>
            <span class="endereco">${esc(caminho(p.url))}</span>${partes ? `\n            <ul class="partes" aria-label="Dentro de ${esc(p.titulo)}">${partes}</ul>` : ""}
          </li>`;
    }).join("\n          ");
    return `<section class="ramo" id="${c.id}" aria-labelledby="r-${c.id}">
        <div class="ramo-topo"><h2 id="r-${c.id}">${esc(c.nome)}</h2><p>${esc(c.assunto)}</p></div>
        <ul class="folhas">
          ${itens}
        </ul>
      </section>`;
  }).join("\n      ");
  const prep = planejadas.map((p) => `<li class="folha"><h3>${esc(p.titulo)}</h3><p>${esc(p.assunto)}</p><span class="endereco">sem endereço</span></li>`).join("\n          ");
  return molde
    .replace(/<!-- indice -->[\s\S]*?<!-- \/indice -->/, `<!-- indice --><ul class="indice">${dados.categorias.map((c) => `<li><a href="#${c.id}">${esc(c.nome)} <span>${daCategoria(c.id).length}</span></a></li>`).join("")}</ul><!-- /indice -->`)
    .replace(/<!-- conferido -->[\s\S]*?<!-- \/conferido -->/, `<!-- conferido -->${vivas.length} páginas no ar, abertas uma a uma em <time datetime="${dados.conferido}">${dados.conferido.split("-").reverse().join("/")}</time>.<!-- /conferido -->`)
    .replace(/<!-- ramos -->[\s\S]*?<!-- \/ramos -->/, `<!-- ramos -->\n      ${grupos}\n      <section class="ramo" id="em-preparo" aria-labelledby="r-em-preparo">
        <div class="ramo-topo"><h2 id="r-em-preparo">Em preparo</h2><p>Ainda não foram publicadas.</p></div>
        <ul class="folhas">
          ${prep}
        </ul>
      </section>\n      <!-- /ramos -->`);
}

const saida = new Map();
const pular = new Set([".git", "node_modules", "app", "components", "capturas", "direcao"]);
(function andar(dir) {
  for (const nome of readdirSync(dir || ".")) {
    if (pular.has(nome)) continue;
    const p = posix.join(dir, nome);
    if (statSync(p).isDirectory()) andar(p);
    else if (nome.endsWith(".html")) {
      let html = readFileSync(p, "utf8");
      const marca = /<nav aria-label="Navegação principal">[\s\S]*?<\/nav>/;
      if (p === "mapa/index.html") html = paginaMapa(html);
      if (marca.test(html)) {
        const raiz = p === "404.html" ? "/" : "../".repeat(p.split("/").length - 1);
        const propria = p === "atendimento/index.html" ? html.match(/<ul class="menu">([\s\S]*?)<\/ul>/)[1] : undefined;
        html = html.replace(marca, () => menu(BASE + p.replace(/index\.html$/, ""), raiz, propria));
      }
      saida.set(p, html);
    }
  }
})("");

const enderecos = [BASE + "mapa/", ...vivas.flatMap((p) => [p.url, ...(p.partes ?? []).map((s) => s.url)])]
  .filter((u) => u.startsWith(BASE) && !u.includes("#"));
saida.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...new Set(enderecos)].map((u) => `  <url><loc>${esc(encodeURI(u))}</loc></url>`).join("\n")}
</urlset>
`);

const mudou = [...saida].filter(([p, t]) => !existsSync(p) || readFileSync(p, "utf8") !== t);
if (process.argv.includes("--conferir")) {
  if (mudou.length) { console.error("mapa: rode node scripts/mapa.mjs; desatualizados:\n" + mudou.map(([p]) => p).join("\n")); process.exit(1); }
  console.log("mapa: menu, página e sitemap iguais aos dados");
} else {
  for (const [p, t] of mudou) writeFileSync(p, t);
  console.log(`mapa: ${vivas.length} páginas, ${mudou.length} arquivo(s) gravado(s)`);
}
