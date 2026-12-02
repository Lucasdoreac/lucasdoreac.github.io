#!/bin/sh
# Publica o site: o GitHub Pages serve a branch gh-pages como arquivos estáticos (sem build).
# Copia a árvore do HEAD, tira os planos internos, roda o verificar e empurra para gh-pages
# (sempre por cima da gh-pages remota, nunca com --force). Só rode com o "publica" do dono.
set -eu
raiz=$(cd "$(dirname "$0")/.." && pwd)
destino=$(mktemp -d "${TMPDIR:-/tmp}/site-publica-XXXXXX")
cd "$raiz"
npm run --silent verificar
git fetch -q origin gh-pages
git worktree add -q --detach "$destino" origin/gh-pages
trap 'git -C "$raiz" worktree remove --force "$destino"' EXIT
git -C "$destino" rm -rq .
git archive HEAD | tar -x -C "$destino"
rm -f "$destino"/PLANO*.md "$destino"/REVISAO-*.md "$destino"/mapa-links.md
cd "$destino"
node scripts/links-privados.mjs && node scripts/a-confirmar.mjs && node scripts/links-quebrados.mjs
git add -A
if git diff --cached --quiet; then echo "nada mudou na gh-pages"; exit 0; fi
git commit -q -m "Publica $(git -C "$raiz" rev-parse --abbrev-ref HEAD) @$(git -C "$raiz" rev-parse --short HEAD)"
git push -q origin HEAD:gh-pages
echo "publicado: https://lucasdoreac.github.io/ ($(git rev-parse --short HEAD))"
