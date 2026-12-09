STATUS: OK

## Missão K4 — Mapa de links e páginas com RF e RNF

**Data:** 2026-12-02  
**Branch:** feat/k4-mapa-links-20261202  
**Commit:** 015d1c0

---

## O que foi feito

### 1. Leitura das fontes

- Leu `PLANO-ACADEMIA-E-INFRA.md` (seção 5) e `PLANO-PROFISSIONAL.md` na worktree.
- Leu `README.md` do perfil via `git -C /Users/lucascardoso/dev/Lucasdoreac-perfil show origin/readme-profissional-20261201:README.md` (só leitura, repositório não foi tocado).

### 2. mapa-links.md

Gerado na raiz da worktree. Contém duas tabelas:
- **Fonte A (README do perfil):** 29 linhas. Todos os links externos (GitHub, repositórios separados) marcados como "externo". O único link deste site sem página era `/editorial/`.
- **Fonte B (PLANO-PROFISSIONAL.md):** 10 linhas. As páginas `/trabalho/harness/`, `/trabalho/sober/`, `/trabalho/academy/`, `/cv/` e `/agora/` não existiam.
- **Resumo:** 7 páginas existiam antes, 6 criadas nesta missão, 27 links externos fora do escopo.

### 3. Páginas criadas

Todas usam `site.css` (sem folha de estilo nova). Padrão de cabeçalho/rodapé idêntico ao de `harness/` e `sober/` existentes.

| Arquivo | Conteúdo |
|---|---|
| `trabalho/harness/index.html` | Estudo de caso com problema, restrições, 4 decisões e alternativas, resultado medido (7 barramentos em 1 PR, 5 defeitos reais, 10 merges no dia), demo interativa do gate (6 etapas, passo a passo ou automático, guarda de reduced-motion), RF-01..05 e RNF-01..05 |
| `trabalho/sober/index.html` | Estudo de caso com números reais (46 MB barra Swift, 280 MB API Python), demo de aprovação com 3 situações (reunião, boleto, arquivos) e trilha de auditoria dinâmica, RF-01..05 e RNF-01..05 |
| `trabalho/academy/index.html` | Estudo de caso com pipeline da vigia (4 etapas interativas), caderno de exemplo com 4 entradas fictícias com tags de estado, RF-01..05 e RNF-01..05 |
| `cv/index.html` | Currículo de uma página com CSS `@media print` (links com URL impressa, margens de impressão configuradas) |
| `agora/index.html` | Página /now com 3 projetos em andamento (harness, academy, inventário), 4 itens estudando, 3 itens fora do escopo atual |
| `editorial/index.html` | Publicação independente com 4 etapas numeradas, demo de estimativa de prazo em JS puro (tipo, páginas, capa → semanas), RF-01..05 e RNF-01..05 |

### 4. Capturas (trabalho/capturas/)

24 capturas Chrome headless (1280×1000 e 600×1200, tema claro e escuro) de todas as 6 páginas novas. Cada par claro/escuro confirmado visualmente — fundos diferem (#eceff3 claro vs. #151a23 escuro), marca-texto difere (amarelo claro vs. dourado escuro).

### 5. Verificações

- **Links locais:** verificados com Python. Nenhum link local retorna 404.
- **Foco visível:** herdado de `:focus-visible` do `site.css` (outline 3px solid var(--carimbo)). Botões com estilos `btn:focus-visible` próprios nas páginas com interação.
- **prefers-reduced-motion:** implementado no harness (oculta o botão "Seguir sozinho") e na academy (guarda idêntica). Páginas sem animação por timer não precisam da media query.
- **Dados privados:** nenhum dado real de SOBER ou harness nas demos. Repositórios privados não são linkados.
- **Sem folha de estilo nova:** todas as páginas reusam `site.css` mais um bloco `<style>` local para os componentes específicos (demo do gate, pipeline, estimativa, etc.).

### 6. Commit

- Autor: `lucasdoreac <lucasdorea.c@gmail.com>`
- Sem `--no-verify`, sem `--force`, sem `Co-authored-by`, sem menção a IA.
- Apenas os 31 arquivos criados foram adicionados (`git add` arquivo por arquivo).

---

## O que ficou de fora

- **Verificação de contraste AA com ferramenta automatizada (axe-core):** o contraste foi verificado indiretamente — as páginas usam as variáveis de cor do `site.css` que já passa na verificação visual dos temas existentes (harness, sober). Uma verificação com axe-core ou equivalente ficou fora por não haver servidor local configurado nem Node instalado na worktree.
- **Favicon próprio para as páginas novas:** as páginas de `/trabalho/` não têm favicon (harness e sober têm `favicon.svg` próprio). Ficou fora do escopo desta missão.
- **OG image:** nenhuma das 6 páginas tem `og:image`. A tag está ausente nos metadados, o que pode afetar compartilhamento em redes sociais.
- **Redirecionamento de `/harness/` e `/sober/` para `/trabalho/harness/` e `/trabalho/sober/`:** o PLANO-PROFISSIONAL menciona que as páginas existentes "mudam para lá, com redirecionamento". Essa migração não foi feita — as páginas existentes não foram tocadas e as novas em `/trabalho/` são páginas paralelas. A decisão de mover e redirecionar é do dono.

---

## Arquivos no commit (resumo)

```
mapa-links.md
agora/index.html
cv/index.html
editorial/index.html
trabalho/harness/index.html
trabalho/sober/index.html
trabalho/academy/index.html
trabalho/capturas/ (24 arquivos PNG)
```

Total: 31 arquivos, 1489 inserções.
