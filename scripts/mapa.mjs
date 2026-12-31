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
const totalEnderecos = new Set([BASE + "mapa/", ...vivas.flatMap((p) => [p.url, ...(p.partes ?? []).map((s) => s.url)])].filter((u) => u.startsWith(BASE) && !u.includes("#"))).size;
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
const DIRETOS = [
  ["Trabalho", "#trabalho"],
  ["Produtos", "#produtos"],
  ["Laboratório", "#laboratorio"],
  ["Currículo", "cv/"],
  ["Contato", "#contato"],
];

// Largura e altura lidas do próprio arquivo, para o HTML nunca discordar da imagem.
function dimensoesWebp(arquivo) {
  const b = readFileSync(arquivo);
  const tipo = b.toString("latin1", 12, 16);
  if (tipo === "VP8 ") return { largura: b.readUInt16LE(26) & 0x3fff, altura: b.readUInt16LE(28) & 0x3fff };
  if (tipo === "VP8X") return { largura: b.readUIntLE(24, 3) + 1, altura: b.readUIntLE(27, 3) + 1 };
  throw new Error(`${arquivo}: formato WebP não reconhecido (${tipo})`);
}

function portfolio(molde) {
  const grupos = ["trabalho", "produtos", "laboratorio"];
  const titulo = { trabalho: "Trabalho e serviços", produtos: "Produtos autorais", laboratorio: "Laboratório e estudos" };
  const etiqueta = { trabalho: "Trabalho", produtos: "Produtos", laboratorio: "Laboratório" };
  const descricao = {
    trabalho: "Sites feitos para marcas e um serviço independente, com a página pública de cada trabalho.",
    produtos: "Produtos e iniciativas que mantenho, com o estado atual visível em cada página.",
    laboratorio: "Experimentos, materiais de estudo e ferramentas autorais; esta seção não representa experiência profissional contratada."
  };
  const escAttr = (t) => esc(t).replace(/'/g, "&#39;");
  const render = (grupo) => dados.paginas.filter((p) => p.portfolio?.grupo === grupo).sort((a, b) => (a.portfolio.ordem ?? 999) - (b.portfolio.ordem ?? 999)).map((p) => {
    const f = p.portfolio;
    const href = ligar(p.url, "");
    const foto = (nome) => {
      const { largura, altura } = dimensoesWebp(`vitrine/img/${nome}.webp`);
      return { avif: `vitrine/img/${nome}.avif`, webp: `vitrine/img/${nome}.webp`, medidas: `width="${largura}" height="${altura}"` };
    };
    const grande = foto(f.imagem);
    const cel = f.semCelular ? null : foto(f.imagem + "-cel");
    const imagem = `<div class="vitrine-imagem"><picture>${cel ? `<source media="(max-width: 46rem)" type="image/avif" srcset="${cel.avif}" ${cel.medidas}><source media="(max-width: 46rem)" type="image/webp" srcset="${cel.webp}" ${cel.medidas}>` : ""}<source type="image/avif" srcset="${grande.avif}"><img src="${grande.webp}" alt="${escAttr(f.alt)}" ${grande.medidas} loading="lazy" decoding="async"></picture>${f.nota ? `<span class="vitrine-nota">${esc(f.nota)}</span>` : ""}</div>`;
    const legenda = f.estado ? `<span class="vitrine-estado">${esc(f.estado)}</span>` : "";
    const detalhe = f.detalheUrl ? `<a class="vitrine-abrir" href="${ligar(f.detalheUrl, "")}">${esc(f.detalheTexto)}</a>` : "";
    const provas = (f.provas ?? []).map(([texto, url]) => `<li><a href="${escAttr(url)}" aria-label="${escAttr(`${texto}: ${p.titulo}`)}">${esc(texto)}</a></li>`).join("");
    const pilha = f.pilha.map((t) => `<li>${esc(t)}</li>`).join("");
    return `<article class="vitrine-item vao-${f.vao}${f.alto ? " vitrine-alto" : ""}" data-areas="${escAttr(f.areas.join("|"))}" data-pilha="${escAttr(f.pilha.join("|"))}">${imagem}<div class="vitrine-texto">${legenda}<h3>${esc(p.titulo)}</h3><p>${esc(f.resumo)}</p><ul class="pilha" aria-label="Tecnologias">${pilha}</ul><div class="vitrine-links"><a class="vitrine-abrir vitrine-principal" href="${href}" aria-label="Abrir página: ${escAttr(p.titulo)}">Abrir página →</a>${detalhe}<ul class="provas" aria-label="Provas">${provas}</ul></div></div></article>`;
  }).join("\n");
  const html = grupos.map((grupo) => `<section class="secao vitrine-secao" id="${grupo}" data-colecao aria-labelledby="vitrine-${grupo}"><div class="casca"><p class="etiqueta">${etiqueta[grupo]}</p><h2 id="vitrine-${grupo}">${titulo[grupo]}</h2><p class="subtitulo">${descricao[grupo]}</p><div class="vitrine-grade">${render(grupo)}</div></div></section>`).join("\n");
  return molde.replace(/<!-- portfolio:inicio -->[\s\S]*?<!-- portfolio:fim -->/, `<!-- portfolio:inicio -->\n${html}\n<!-- portfolio:fim -->`);
}

function caminhosHome(molde) {
  const definicoes = [
    ["contratar", "Contratar", "Currículo, portfólio e contato."],
    ["experimentar", "Experimentar", "Projetos e demonstrações descritos nas próprias páginas."],
    ["aprender", "Aprender", "Aulas, guias e materiais de estudo."],
    ["pesquisa_arte", "Pesquisa e arte", "Pesquisas, estudos visuais e trabalhos autorais."]
  ];
  const html = definicoes.map(([id, titulo, descricao]) => {
    const itens = dados.paginas.filter((p) => p.editorial?.caminho === id && p.url)
      .filter((p) => p.titulo !== "Início")
      .slice(0, 4)
      .map((p) => `<li><a href="${ligar(p.url, "")}">${esc(p.titulo)}</a></li>`).join("");
    const principal = id === "contratar" ? `<li><a href="#contato">Conversar sobre vaga ou projeto</a></li>` : "";
    return `<article class="caminho-visitante"><h3>${titulo}</h3><p>${descricao}</p><ul>${principal}${itens}</ul></article>`;
  }).join("\n");
  const bloco = `<!-- caminhos:inicio --><section class="secao caminhos-home" aria-labelledby="caminhos-titulo"><div class="casca"><p class="etiqueta">Por onde começar</p><h2 id="caminhos-titulo">Escolha seu caminho</h2><div class="caminhos-grade">${html}</div></div></section><!-- /caminhos -->`;
  if (/<!-- caminhos:inicio -->[\s\S]*?<!-- \/caminhos -->/.test(molde)) {
    return molde.replace(/<!-- caminhos:inicio -->[\s\S]*?<!-- \/caminhos -->/, bloco);
  }
  return molde.replace(/(<main id="conteudo"[^>]*>)/, `$1\n    ${bloco}`);
}

function menu(pagina, raiz, listaPropria) {
  let currentClaimed = false;
  const atual = (url) => {
    if (url !== pagina || currentClaimed) return "";
    currentClaimed = true;
    return ' aria-current="page"';
  };
  const renderDireto = () => DIRETOS.map(([nome, destino]) => {
    const url = BASE + destino;
    const href = destino.startsWith("#") ? (pagina === BASE ? destino : raiz + destino) : destino === "cao/" ? url : raiz + destino;
    return `<li><a href="${href}"${atual(url)}>${nome}</a></li>`;
  }).join("");
  const diretoTopo = listaPropria ?? renderDireto();
  const diretoPainel = renderDireto();
  const grupos = dados.categorias.map((c) => {
    const todas = daCategoria(c.id);
    const itens = todas.filter((p) => p.menu).map((p) => `<li><a href="${ligar(p.url, raiz)}"${atual(p.url)}>${esc(p.menu)}</a></li>`).join("");
    return `<section><h2><a href="${raiz}mapa/#${c.id}">${esc(c.nome)} <span>${todas.length}</span></a></h2><ul>${itens}</ul></section>`;
  }).join("\n        ");
  const mapaCurrent = atual(BASE + "mapa/");
  return `<form class="busca-site" role="search" aria-label="Site" action="${raiz}mapa/"><label class="so-leitor" for="busca-site">Buscar no site</label><span class="busca-campo"><input id="busca-site" name="q" type="search" placeholder="Buscar no site" autocomplete="off" spellcheck="false" enterkeyhint="search"></span></form>
    <nav aria-label="Navegação principal"><ul class="menu">${diretoTopo}</ul>
      <button class="menu-abrir" type="button" aria-controls="menu-site" aria-expanded="false" hidden><span class="longo">Todas as páginas</span><span class="curto">Menu</span></button>
      <div class="menu-painel" id="menu-site">
        <ul class="menu-diretos">${diretoPainel}</ul>
        <div class="menu-grupos">
        ${grupos}
        </div>
        <p class="menu-mapa"><a href="${raiz}mapa/"${mapaCurrent}>Mapa do site: ${vivas.length} entradas, com endereço e assunto →</a></p>
      </div>
      <script>(function(){const nav=document.currentScript.closest('nav');if(!nav)return;const botao=nav.querySelector('.menu-abrir');const painel=nav.querySelector('#menu-site');if(!botao||!painel)return;function fechar(devolverFoco=false){painel.hidden=true;botao.setAttribute('aria-expanded','false');if(devolverFoco)botao.focus()}function primeiroVisivelFocavel(){return [...painel.querySelectorAll('a[href]')].find(a=>{const estilo=window.getComputedStyle(a);return !a.hidden&&estilo.display!=='none'&&estilo.visibility!=='hidden'&&estilo.visibility!=='collapse'&&a.getClientRects().length>0})}try{botao.addEventListener('click',()=>{const aberto=botao.getAttribute('aria-expanded')==='true';botao.setAttribute('aria-expanded',String(!aberto));painel.hidden=aberto;if(!aberto)(primeiroVisivelFocavel()||botao).focus()});painel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();fechar(true)}});painel.addEventListener('click',e=>{if(e.target.closest('a'))fechar()});document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!painel.hidden)fechar()});nav.classList.add('menu-js');botao.hidden=false;painel.hidden=true}catch{nav.classList.remove('menu-js');botao.hidden=true;painel.hidden=false}})()</script>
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
    .replace(/<!-- conferido -->[\s\S]*?<!-- \/conferido -->/, `<!-- conferido -->${vivas.length} entradas no mapa (${totalEnderecos} endereços no sitemap), todos respondendo 200 quando conferidos em <time datetime="${dados.conferido}">${dados.conferido.split("-").reverse().join("/")}</time>.<!-- /conferido -->`)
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
      const marca = /(?:<form class="busca-site"[\s\S]*?<\/form>\s*)?<nav aria-label="Navegação principal">[\s\S]*?<\/nav>/;
      if (p === "mapa/index.html") html = paginaMapa(html);
      if (p === "index.html") html = caminhosHome(portfolio(html));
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
  console.log(`mapa: ${vivas.length} entradas, ${mudou.length} arquivo(s) gravado(s)`);
}
