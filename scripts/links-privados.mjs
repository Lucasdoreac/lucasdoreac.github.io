#!/usr/bin/env node
// Recusa link para repositório privado no site público: o leitor cai num 404 e o nome
// do repositório vaza. Uso: node scripts/links-privados.mjs  (exit 1 se achar).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const PRIVADOS = ["sober", "personal-dev-harness"];
const padrao = new RegExp(`github\\.com/Lucasdoreac/(${PRIVADOS.join("|")})(?![\\w.-])`, "i");
const IGNORAR = new Set(["node_modules", ".git", ".next", "out", ".sober"]);
// Planos internos citam os repositórios de propósito e não são páginas.
const ARQUIVOS_INTERNOS = /^(PLANO.*|REVISAO.*|RELATORIO.*|PEDIDO-DONO)\.md$/;

const achados = [];
function andar(dir) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) { andar(caminho); continue; }
    if (![".html", ".md", ".js", ".mjs", ".json", ".tsx", ".ts"].includes(extname(nome))) continue;
    if (dir === "." && ARQUIVOS_INTERNOS.test(nome)) continue;
    readFileSync(caminho, "utf8").split("\n").forEach((linha, i) => {
      if (padrao.test(linha)) achados.push(`${caminho}:${i + 1}: ${linha.trim().slice(0, 120)}`);
    });
  }
}
andar(".");
if (achados.length) {
  console.error(`links para repositório privado (${achados.length}):\n` + achados.join("\n"));
  process.exit(1);
}
console.log("links-privados: nenhum");
