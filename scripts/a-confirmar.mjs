#!/usr/bin/env node
// Recusa publicar afirmação sem fonte: toda marca "A CONFIRMAR" (class a-confirmar) precisa
// virar fato com fonte ou sair antes do deploy. Uso: node scripts/a-confirmar.mjs (exit 1 se achar).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const IGNORAR = new Set(["node_modules", ".git", ".next", "out", "dist", ".sober", "scripts"]);
const achados = [];
function andar(dir) {
  for (const nome of readdirSync(dir)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) { andar(caminho); continue; }
    if (![".html", ".tsx", ".js"].includes(extname(nome))) continue;
    readFileSync(caminho, "utf8").split("\n").forEach((linha, i) => {
      if (/A CONFIRMAR|class="a-confirmar"/.test(linha)) achados.push(`${caminho}:${i + 1}: ${linha.trim().slice(0, 140)}`);
    });
  }
}
andar(".");
if (achados.length) {
  console.error(`afirmações sem fonte (${achados.length}); confirme com fonte ou remova antes de publicar:\n` + achados.join("\n"));
  process.exit(1);
}
console.log("a-confirmar: nenhuma");
