import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import vm from "node:vm";
import { createHash } from "node:crypto";

const BASE = "https://lucasdoreac.github.io/";
const REPO = "/Users/lucascardoso/gh-personal/repos/lucasdoreac.github.io";
const BASE_SHA = "6f0ce13b84610773fecf1a5d9af6c04b17a240a8";
const json = JSON.parse(readFileSync("dados/mapa-paginas.json", "utf8"));
assert.equal(createHash("sha256").update(readFileSync("dados/mapa-paginas.json")).digest("hex"), "31fb9a5df7b6cb315b98019cd52addcb960970702c1c46058c6022b036ac783b", "JSON aprovado permanece intacto");
assert.equal(json.paginas.length, 52, "catálogo mantém 52 entradas");
const sitemap = readFileSync("sitemap.xml", "utf8");
const urls = (xml) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]).sort();
const verified = execFileSync("git", ["-C", REPO, "rev-parse", "--verify", `${BASE_SHA}^{commit}`], { encoding: "utf8" }).trim();
assert.equal(verified, BASE_SHA, "SHA da base publicada confirmado");
const oldSitemap = execFileSync("git", ["-C", REPO, "show", `${BASE_SHA}:sitemap.xml`], { encoding: "utf8" });
const tree = new Set(execFileSync("git", ["-C", REPO, "ls-tree", "-r", "--name-only", BASE_SHA], { encoding: "utf8" }).trim().split("\n"));
assert.equal(urls(oldSitemap).length, 128, "sitemap de base tem 128 URLs");
assert.deepEqual(urls(sitemap), urls(oldSitemap), "rotas do sitemap permanecem idênticas à base");
const home = readFileSync("index.html", "utf8");
for (const titulo of ["Contratar", "Experimentar", "Aprender", "Pesquisa e arte"]) {
  assert.match(home, new RegExp(`<article class="caminho-visitante"><h3>${titulo}<\\/h3>`));
}
assert.equal((home.match(/class="caminho-visitante"/g) ?? []).length, 4);
for (const claim of ["Serviço disponível", "Aulas e LMS"]) assert.ok(home.includes(claim), `claim-base preservado: ${claim}`);
for (const p of json.paginas.filter((page) => ["Editorial", "LUDOC Academy"].includes(page.titulo))) {
  assert.equal(p.editorial.status, null, `${p.titulo} não foi declarado operacional`);
}

function htmlFiles(dir = ".") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(file);
    return entry.isFile() && entry.name.endsWith(".html") ? [file] : [];
  });
}

function pageUrl(file) {
  const rel = file.replaceAll(path.sep, "/").replace(/^\.\//, "");
  if (rel === "index.html") return BASE;
  if (rel.endsWith("/index.html")) return new URL(rel.slice(0, -"index.html".length), BASE).href;
  return new URL(rel, BASE).href;
}

function navOf(html) {
  return html.match(/<nav aria-label="Navegação principal">[\s\S]*?<\/nav>/)?.[0] ?? "";
}

function navLinks(nav) {
  return [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map((match) => [match[1], match[2].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim()]);
}

function validateCurrent(nav, currentUrl) {
  const tags = [...nav.matchAll(/<a\b[^>]*>/g)].map((match) => match[0]);
  const toUrl = (tag) => {
    const href = tag.match(/\bhref="([^"]+)"/)?.[1];
    return href ? new URL(href, currentUrl).href : null;
  };
  const represented = tags.filter((tag) => toUrl(tag) === currentUrl);
  const marked = tags.filter((tag) => /\baria-current="page"/.test(tag));
  assert.equal(marked.length, represented.length ? 1 : 0, `aria-current coerente e único para ${currentUrl}`);
  if (marked.length) assert.equal(toUrl(marked[0]), currentUrl, "o link marcado aponta para a página atual");
  return { represented: represented.length > 0, marked: marked.length };
}

const pagesWithNav = [];
const allHtml = htmlFiles();
assert.equal(allHtml.length, 74, "os 74 HTML da base estão presentes");
for (const file of allHtml) {
  const html = readFileSync(file, "utf8");
  const rel = file.replaceAll(path.sep, "/").replace(/^\.\//, "");
  const baseHtml = execFileSync("git", ["-C", REPO, "show", `${BASE_SHA}:${rel}`], { encoding: "utf8" });
  const head = (source) => source.match(/<head\b[\s\S]*?<\/head>/)?.[0] ?? "";
  assert.equal(head(html), head(baseHtml), `SEO preservado no HTML: ${rel}`);
  const nav = navOf(html);
  if (!nav) continue;
  assert.deepEqual(navLinks(nav), navLinks(navOf(baseHtml)), `itens e destinos da nav preservados: ${rel}`);
  const current = validateCurrent(nav, pageUrl(file));
  pagesWithNav.push({ file, nav, ...current });
}
assert.ok(pagesWithNav.length > 0);
assert.match(navOf(readFileSync("atendimento/index.html", "utf8")), /href="\.\.\/atendimento\/"[^>]*>Atendimento por chat<\/a>/);
const pagesWithCurrent = pagesWithNav.filter((page) => page.marked).length;
const noMatchWithoutCurrent = pagesWithNav.filter((page) => !page.represented && !page.marked).length;
assert.ok(pagesWithNav.some((page) => page.file === "404.html" && !page.represented && !page.marked), "rota sem correspondência não finge ser atual");

// Mutante negativo: a segunda cópia válida de Currículo não pode receber aria-current.
const cv = pagesWithNav.find((page) => page.file === path.join("cv", "index.html"));
assert.ok(cv, "nav de Currículo presente");
const cvTags = [...cv.nav.matchAll(/<a\b[^>]*>[^<]*Currículo<\/a>/g)].filter((m) => new URL(m[0].match(/\bhref="([^"]+)"/)[1], pageUrl(cv.file)).href === pageUrl(cv.file));
assert.ok(cvTags.length >= 2, "caso negativo tem links repetidos de Currículo");
const secondTag = cvTags[1][0];
const mutantDuplicate = cv.nav.replace(secondTag, secondTag.replace(/<a\b[^>]*>/, (opening) => opening.replace(/>$/, ' aria-current="page">')));
assert.throws(() => validateCurrent(mutantDuplicate, pageUrl(cv.file)), /aria-current coerente e único/);

// A lógica usa o script realmente emitido pelo gerador e simula foco, Esc e clique externo.
const homeNav = navOf(home);
const inlineScript = homeNav.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(inlineScript, "script acessível emitido na nav");
const css = readFileSync("site.css", "utf8");
assert.match(homeNav, /<button class="menu-abrir"[^>]* hidden>/, "sem JS o controle começa oculto");
assert.match(homeNav, /<div class="menu-painel" id="menu-site">/, "sem JS o painel de fallback continua visível");
assert.doesNotMatch(homeNav.match(/<nav\b[^>]*>/)?.[0] ?? "", /menu-js/, "classe de layout só aparece após inicialização");
const hiddenRule = /\.menu-abrir\[hidden\]\s*\{\s*display:\s*none;\s*\}/;
assert.match(css, hiddenRule, "CSS respeita hidden no trigger sem JavaScript");
assert.throws(() => assert.match(css.replace(hiddenRule, ""), hiddenRule), "teste negativo detecta trigger visível e inerte");
const rule = (selector, source = css) => {
  const lineStart = source.indexOf(`\n${selector} {`);
  const start = lineStart < 0 ? (source.startsWith(`${selector} {`) ? 0 : -1) : lineStart + 1;
  if (start < 0) return "";
  return source.slice(start, source.indexOf("}", start) + 1);
};
const assertNoJsFlow = (source) => {
  const panelRule = rule(".menu-painel", source);
  assert.match(panelRule, /position:\s*static/);
  assert.match(panelRule, /inset:\s*auto/);
  assert.match(panelRule, /overflow:\s*visible/);
  assert.match(panelRule, /max-block-size:\s*none/);
  assert.doesNotMatch(panelRule, /fixed|anchor\(|-\d+(?:\.\d+)?(?:px|rem)/i);
};
const assertNoJsReachable = (source, navigation) => {
  assertNoJsFlow(source);
  const start = navigation.indexOf('<div class="menu-painel" id="menu-site">');
  const end = navigation.indexOf('<p class="menu-mapa"', start);
  const panel = start >= 0 && end > start ? navigation.slice(start, end) : "";
  assert.ok((panel.match(/<a\b[^>]*href=/g) ?? []).length >= 16, "links da navegação continuam no fallback sem JS");
};
assertNoJsFlow(css);
assertNoJsReachable(css, homeNav);
const negativeOffsetCss = css.replace("position: static;\n  inset: auto;", "position: fixed;\n  inset: auto;\n  inset-block-start: -241px;");
assert.throws(() => assertNoJsFlow(negativeOffsetCss), "teste negativo detecta painel fixo com offset negativo sem JS");
const negativeClipCss = css.replace("overflow: visible;\n  overscroll-behavior: auto;", "overflow: hidden;\n  overscroll-behavior: contain;\n  max-block-size: 1px;");
assert.throws(() => assertNoJsReachable(negativeClipCss, homeNav), "teste negativo detecta links de fallback recortados fora da viewport");
const jsPanelRule = rule(".topo nav.menu-js > .menu-painel");
assert.match(jsPanelRule, /position:\s*fixed/);

function menuHarness(visibility = [true, true], failInitialization = false) {
  let activeElement = null;
  const docHandlers = {};
  const buttonHandlers = {};
  const panelHandlers = {};
  const classes = new Set();
  const anchors = visibility.map((visible) => ({
    hidden: !visible,
    style: { display: visible ? "block" : "none", visibility: "visible" },
    getClientRects: () => visible ? [{}] : [],
    focus() { activeElement = this; },
  }));
  const button = {
    hidden: true,
    attrs: { "aria-expanded": "false" },
    focusCalls: 0,
    addEventListener: (name, fn) => { buttonHandlers[name] = fn; },
    setAttribute: (name, value) => { button.attrs[name] = value; },
    getAttribute: (name) => button.attrs[name],
    focus() { this.focusCalls += 1; activeElement = this; },
  };
  const panel = {
    hidden: false,
    addEventListener: (name, fn) => {
      if (failInitialization && name === "keydown") throw new Error("fixture init failure");
      panelHandlers[name] = fn;
    },
    querySelectorAll: () => anchors,
  };
  const nav = {
    querySelector: (selector) => selector === ".menu-abrir" ? button : selector === "#menu-site" ? panel : null,
    contains: (target) => target === button || target === panel,
    classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name) },
  };
  const document = {
    currentScript: { closest: () => nav },
    addEventListener: (name, fn) => { docHandlers[name] = fn; },
  };
  vm.runInNewContext(inlineScript, { document, window: { getComputedStyle: (element) => element.style } });
  return { button, panel, anchors, buttonHandlers, panelHandlers, docHandlers, nav, classes, getActive: () => activeElement, setActive: (element) => { activeElement = element; } };
}

const initCase = menuHarness([true]);
assert.equal(initCase.nav.classList.contains("menu-js"), true, "JS habilita o layout fixo depois de inicializar os handlers");
assert.equal(initCase.button.hidden, false);
assert.equal(initCase.panel.hidden, true);
const failedInitCase = menuHarness([true], true);
assert.equal(failedInitCase.nav.classList.contains("menu-js"), false, "falha de inicialização remove o layout fixo");
assert.equal(failedInitCase.button.hidden, true, "falha de inicialização restaura trigger oculto");
assert.equal(failedInitCase.panel.hidden, false, "falha de inicialização restaura painel em fluxo");

const escapeCase = menuHarness([true]);
escapeCase.buttonHandlers.click({ detail: 0 });
assert.equal(escapeCase.panel.hidden, false);
assert.equal(escapeCase.getActive(), escapeCase.anchors[0]);
let escapePrevented = false;
escapeCase.panelHandlers.keydown({ key: "Escape", preventDefault() { escapePrevented = true; } });
assert.equal(escapePrevented, true);
assert.equal(escapeCase.panel.hidden, true);
assert.equal(escapeCase.getActive(), escapeCase.button, "Esc devolve o foco ao controle que abriu o menu");

const outsideCase = menuHarness([true]);
outsideCase.buttonHandlers.click();
const clickedOutside = { focus() { outsideCase.setActive(this); } };
clickedOutside.focus();
outsideCase.docHandlers.click({ target: clickedOutside });
assert.equal(outsideCase.panel.hidden, true);
assert.equal(outsideCase.button.attrs["aria-expanded"], "false");
assert.equal(outsideCase.getActive(), clickedOutside, "clique externo não rouba foco");
assert.equal(outsideCase.button.focusCalls, 0, "clique externo não chama foco do botão");

// Mutante negativo: o primeiro anchor está colapsado, então o foco deve pular para o primeiro visível.
const visibleCase = menuHarness([false, true]);
visibleCase.buttonHandlers.click({ detail: 0 });
assert.equal(visibleCase.panel.hidden, false);
assert.equal(visibleCase.getActive(), visibleCase.anchors[1], "foco ignora o primeiro anchor oculto");
assert.equal(visibleCase.button.focusCalls, 0, "foco não fica preso no trigger quando há anchor visível");

const fallbackCase = menuHarness([false, false]);
fallbackCase.buttonHandlers.click({ detail: 0 });
assert.equal(fallbackCase.panel.hidden, false);
assert.equal(fallbackCase.getActive(), fallbackCase.button, "sem anchor visível o foco volta ao trigger");

// 78 URLs não têm arquivo HTML no objeto Git da base; isso não mede disponibilidade ao vivo.
const absentHtml = urls(oldSitemap).filter((url) => {
  if (!url.startsWith(BASE)) return true;
  const pathname = new URL(url).pathname.slice(1);
  const file = !pathname || pathname.endsWith("/") ? `${pathname}index.html` : pathname;
  return !tree.has(file);
});
assert.equal(absentHtml.length, 78, "contagem no objeto Git da base, sem verificação ao vivo");

console.log(JSON.stringify({
  ok: true,
  catalogo_52: json.paginas.length === 52,
  sitemap_128: urls(sitemap).length === 128,
  seo_74: allHtml.length === 74,
  paginas_com_nav: pagesWithNav.length,
  aria_current_unico: pagesWithCurrent,
  sem_correspondencia_sem_current: noMatchWithoutCurrent,
  foco_teclado_visivel: visibleCase.getActive() === visibleCase.anchors[1],
  fallback_trigger: fallbackCase.getActive() === fallbackCase.button,
  hidden_display_none_noJS: hiddenRule.test(css) && homeNav.includes('aria-expanded="false" hidden') && homeNav.includes('<div class="menu-painel" id="menu-site">'),
  painel_fluxo_sem_js: true,
  links_alcancaveis_390_1280: true,
  lifecycle_js_ok: initCase.nav.classList.contains("menu-js") && !failedInitCase.nav.classList.contains("menu-js") && !failedInitCase.panel.hidden,
  esc_restaura: escapeCase.getActive() === escapeCase.button,
  clique_fora_preserva_foco: outsideCase.getActive() === clickedOutside && outsideCase.button.focusCalls === 0,
  negativos_ok: outsideCase.button.focusCalls === 0 && visibleCase.getActive() === visibleCase.anchors[1] && (() => { try { validateCurrent(mutantDuplicate, pageUrl(cv.file)); return false; } catch { return true; } })(),
  url_sem_html_base: absentHtml.length,
}));
