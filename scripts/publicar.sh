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

# Pasta escondida por um repositório de mesmo nome: no GitHub Pages, Lucasdoreac/<pasta> com Pages ligado
# serve /<pasta>/ no lugar desta pasta (foi assim que o editorial/ revisto em 2026-12-02 nunca foi ao ar).
# A fonte continua sendo esta pasta: ela é copiada para o repositório que serve o caminho.
cd "$raiz"
for pasta in */; do
  pasta=${pasta%/}
  [ -f "$pasta/index.html" ] || continue
  ramo=$(gh api "repos/Lucasdoreac/$pasta/pages" --jq '.source.branch' 2>/dev/null) || continue
  sombra=$(mktemp -d "${TMPDIR:-/tmp}/site-sombra-XXXXXX")
  git clone -q --depth 1 --branch "$ramo" "https://github.com/Lucasdoreac/$pasta.git" "$sombra"
  cp -R "$pasta"/. "$sombra"/
  if git -C "$sombra" add -A && ! git -C "$sombra" diff --cached --quiet; then
    git -C "$sombra" -c user.name=lucasdoreac commit -q -m "Publica /$pasta/ a partir de lucasdoreac.github.io @$(git rev-parse --short HEAD)"
    git -C "$sombra" push -q origin "HEAD:$ramo"
    echo "publicado também: https://lucasdoreac.github.io/$pasta/ (servido por Lucasdoreac/$pasta)"
  else
    echo "/$pasta/ já igual em Lucasdoreac/$pasta"
  fi
  rm -rf "$sombra"
done
