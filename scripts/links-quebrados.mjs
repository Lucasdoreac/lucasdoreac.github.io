// Recusa link interno sem destino no site publicado (achado de 2026-12-02: 8 trilhas da Academy
// linkadas sem página, só com README). Resolve cada href a partir da página onde ele está.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, posix } from "node:path";

const raiz = process.cwd();
const ignorar = new Set([".git", "node_modules", ".next", "out", "app", "components"]);
function* html(dir) {
  for (const nome of readdirSync(dir)) {
    if (ignorar.has(nome)) continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) yield* html(p);
    else if (nome.endsWith(".html")) yield p;
  }
}
const quebrados = [];
for (const arquivo of html(raiz)) {
  const pagina = "/" + relative(raiz, arquivo).split("\\").join("/");
  for (const [, h] of readFileSync(arquivo, "utf8").matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#|data:|javascript:)/.test(h) || h.includes("$")) continue;
    const alvo = new URL(h, "https://site" + pagina).pathname;
    const local = join(raiz, decodeURIComponent(alvo));
    const ok = (existsSync(local) && statSync(local).isFile()) || existsSync(join(local, "index.html"));
    if (!ok) quebrados.push(`${pagina} -> ${h}`);
  }
}
if (quebrados.length) {
  console.error(`links-quebrados: ${quebrados.length}\n` + quebrados.join("\n"));
  process.exit(1);
}
console.log("links-quebrados: nenhum");
