# Trilha: Agentes e Verificação

**Estado:** v0 — seis lições prontas, com demonstração interativa.

## Decisão de formato

As lições são arquivos Markdown com front matter YAML e blocos de HTML+JS inline. A página HTML da trilha (`index.html`) renderiza o Markdown no navegador via [marked.js](https://marked.js.org/) (CDN, sem build). Cada lição também pode ser lida diretamente no GitHub como Markdown puro.

Escolha: Markdown com JS inline, renderizado por `marked.js` no navegador. Razão: é a opção mais simples sem build — um arquivo HTML por trilha lê todos os `.md` via fetch e os renderiza. As demonstrações JS são extraídas e executadas após a renderização.

## Objetivo

Entender como agentes funcionam, onde a verificação é o gargalo real, e quais mecanismos concretos (gate, revert-check, evals, MCP) tornam o trabalho de agentes confiável.

## Pré-requisito

Nenhum além de saber o que é um arquivo e um programa que executa passos.

## Lições

| # | Título | Demonstração |
|---|--------|-------------|
| 01 | [O que é um agente e o laço ferramenta-observação](01-o-que-e-um-agente.md) | Simulação de três voltas do laço perceber–agir–observar |
| 02 | [Verificação é o gargalo: gate e revisor de outro modelo](02-verificacao-e-o-gargalo.md) | Mesmo modelo vs. outro modelo revisando o mesmo diff |
| 03 | [Revert-check: o teste que morde vs. o motivo errado](03-revert-check.md) | Três estados: corrigido, correção desfeita, contraexemplo |
| 04 | [Posse e estado: missão, branch, worktree e ledger](04-posse-e-estado.md) | Ledger crescendo evento a evento |
| 05 | [Evals de agente: casos dourados e cenários reproduzíveis](05-evals-de-agente.md) | Três cenários de eval, um deles instável |
| 06 | [MCP: ferramenta como contrato](06-mcp-ferramenta-como-contrato.md) | Chamada MCP com validação de argumentos |

## Material de origem

- `~/dev/worktrees/sober-feat-ludoc-academy-20261201/academy/licoes/2026-12-01.md` — log de aprendizado do harness, 2026-12-01.
- `~/dev/worktrees/sober-feat-ludoc-academy-20261201/academy/trilhas/estado-e-eventos.md` — lição de estado e eventos do SOBER.
- `~/dev/personal-dev-harness/skills/personal-dev-harness/SKILL.md` — contratos e princípios do harness.
- Página `/harness/` do site — demonstração do gate e revert-check.
