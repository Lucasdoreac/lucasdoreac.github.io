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
# Sem mudança não sai mais aqui: a checagem de pastas escondidas abaixo roda em toda publicação.
if git diff --cached --quiet; then
  echo "nada mudou na gh-pages"
else
  git commit -q -m "Publica $(git -C "$raiz" rev-parse --abbrev-ref HEAD) @$(git -C "$raiz" rev-parse --short HEAD)"
  git push -q origin HEAD:gh-pages
  echo "publicado: https://lucasdoreac.github.io/ ($(git rev-parse --short HEAD))"
fi

# Pasta escondida por um repositório de mesmo nome: no GitHub Pages, Lucasdoreac/<pasta> com Pages ligado
# serve /<pasta>/ no lugar desta pasta (foi assim que o editorial/ revisto em 2026-12-02 nunca foi ao ar).
# Só as pastas listadas em scripts/espelhos.txt são copiadas para o repositório de mesmo nome; qualquer outra
# pasta escondida para a publicação sem gravar nada (ex.: se um dia o Pages for ligado em Lucasdoreac/sober,
# o portfólio nunca escreve no SOBER). O espelho também recusa sobrescrever commit feito direto no destino.
cd "$raiz"
espelhos=$(grep -v '^#' scripts/espelhos.txt 2>/dev/null || true)
escondidas=""
for pasta in */; do
  pasta=${pasta%/}
  [ -f "$pasta/index.html" ] || continue
  ramo=$(gh api "repos/Lucasdoreac/$pasta/pages" --jq '.source.branch' 2>/dev/null) || continue
  if ! printf '%s\n' "$espelhos" | grep -qx "$pasta"; then
    escondidas="$escondidas $pasta"
    continue
  fi
  sombra=$(mktemp -d "${TMPDIR:-/tmp}/site-sombra-XXXXXX")
  git clone -q --branch "$ramo" "https://github.com/Lucasdoreac/$pasta.git" "$sombra"
  ultimo=$(git -C "$sombra" log -1 --format=%s)
  case "$ultimo" in
    "Publica /$pasta/ a partir de lucasdoreac.github.io"*|"Publica a versão atual do editorial"*) ;;
    *) echo "RECUSADO: o último commit de Lucasdoreac/$pasta não veio deste espelho (\"$ultimo\"); traga a mudança para $pasta/ aqui antes de publicar"; rm -rf "$sombra"; exit 1 ;;
  esac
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
if [ -n "$escondidas" ]; then
  echo "ESCONDIDAS:$escondidas — um repositório de mesmo nome com Pages serve esses caminhos e estas pastas não vão ao ar. Nada foi gravado nele. Decida: listar em scripts/espelhos.txt ou mover a pasta."
  exit 1
fi
