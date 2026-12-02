# Plano: LUDOC Academy, infra com remoção total e catálogo (v1, 2026-12-01, depois da revisão EGM)

**Status:** plano do coordenador (Claude 2). A revisão EGM está em REVISAO-EGM-PLANO-ACADEMIA.md: 6 Blockers, 12 Majors e 8 Nits, todos tratados abaixo.

**O que nunca acontece sem o dono:**
- publicar (precisa do "publica" dele);
- apagar qualquer recurso (precisa do OK dele, por recurso);
- criar conta nova;
- gastar dinheiro.

**Medido em 2026-12-01, 21:40:**
- Disco: 6,2 GiB livres em /System/Volumes/Data, 97% usado (`df -h /System/Volumes/Data`). O 5,8 do handoff e o 6,8 do v0 eram outras medições; vale este número.
- Site: o GitHub Pages está no ar em https://lucasdoreac.github.io/, servido da branch `gh-pages`. O trabalho novo fica na branch `redesenho-20261201`, não publicada.

## 0. Como o trabalho roda (ordem do dono, 21:25)
- **Quem faz o trabalho:** Kiros, lançados com `harness-agent visible --vivo 20 -- zsh -lc 'cd <worktree> && harness-agent start --mission N --worktree <worktree> --agent kiro --sem-sandbox --output <relatório> -- "<prompt>"'`.
- **Quantos e quando:** no máximo 2 Kiros ao mesmo tempo, e nenhum com gate rodando.
- **Memória:** quem decide é a admissão do lançador. Exit 75 quer dizer falta de memória: o próximo Kiro espera o anterior terminar.
- **Espera:** uma espera bloqueante por missão (`harness-agent wait --mission N --since <início>`), encadeada no próprio comando que lança o próximo. Sem laço de sleep e sem atualização ao dono a cada evento.
- **Antes do gate:** o coordenador lê o diff inteiro. Gate só pelo caminho canônico: `sgate` no SOBER; `harness-agent gate` no harness e nos repositórios com ledger.
- **Proibições que vão em todo prompt de Kiro:**
  - sem push em `main`, `gh-pages` ou outra branch pública;
  - sem deploy;
  - sem criar conta, sem API paga, sem DELETE em provedor;
  - sem assinatura de IA nos commits;
  - sem `--no-verify` e sem `--force`.
- **Fatos e números (regra de 2026-12-02, depois do K4 inventar fatos do dono):** todo número, data, medição ou fato sobre o dono (estudo, disponibilidade, prazo, uso) leva a fonte ao lado (PR, recibo, medição com data, URL). Sem fonte, vai como `<mark class="a-confirmar">A CONFIRMAR: …</mark>`, e `scripts/a-confirmar.mjs` barra o deploy enquanto existir uma. Demonstração fictícia é rotulada como fictícia no próprio bloco.
- **Quando o Kiro precisa do dono:** escreve `PEDIDO-DONO.md` na worktree e termina com `STATUS: FALHOU`, sem decidir sozinho.
- **Prova do site:** capturas com Chrome headless em 1280 px e 600 px, no tema claro e no escuro, que o Kiro olha e corrige. Também: foco visível, `prefers-reduced-motion`, contraste AA e um verificador de links sem 404.

## 1. Academy: decisão
**Decisão:** v0 estática, em Markdown e HTML puro, em `lucasdoreac.github.io/academy/`. Não tem serviço residente, login nem conta nova. GitHub Actions só gera índices e XP. A newsletter diária continua no SOBER (#1203); o site lê as edições dela.

**Por quê:**
- O Mac tem 8 GB e 6,2 GiB livres.
- O dono quer poder apagar tudo.
- Hoje não há nenhum aluno real.
- Uma LMS pesada é custo fixo sem uso.

**Gatilho para trocar de plataforma:** 20 alunos reais, ou necessidade de login e nota. Nessa hora, uma missão de leitura preenche a tabela abaixo com fonte e data, e eu decido.

| Opção | Por que não agora | Estado |
|---|---|---|
| Open edX | muitos serviços (LMS, Studio, MySQL, Mongo, Redis, Elasticsearch); fora do orçamento de 8 GB | licença e requisitos não verificados (falta missão de leitura) |
| Moodle | PHP + banco residente; login obrigatório | não verificado |
| Frappe LMS | Frappe + MariaDB + Redis residentes | não verificado |
| GitHub Classroom | exige alunos com conta GitHub e organização (conta nova é decisão do dono) | proposta, depende do dono |
| GitHub Discussions | exige repositório público; ativar é efeito externo | proposta, depende do dono |

**Formato de lição:** `academy/trilhas/<trilha>/<NN>-<slug>.md`, com front matter: objetivo, RF, RNF, demonstração, exercício com resposta, verificação, fontes (URL completa, data, lida sim/não) e "o que testar".

**Trilhas.** Cada uma ganha um README com ementa, enquanto as lições entram por fase:
- Agentes e Verificação (**v0**, feita do material real do dono);
- Estado, Eventos e Frameworks (trilha do dono, ordem 5);
- Ciência da Computação;
- Arquitetura e Desenvolvimento de Sistemas (ADS);
- Design;
- Segurança da Informação;
- Engenharia de Software;
- Pós (especializações);
- O que falta nas faculdades: agentes, evals, verificação, MCP, inferência.

**Rotas:**
- `/academy/`: a academia;
- `/academy/edicoes/`: a newsletter;
- `/trabalho/academy/`: o estudo de caso;
- `/trabalho/sober/` e `/trabalho/harness/`: estudos de caso. As páginas `sober/` e `harness/` que já existem mudam para lá, com redirecionamento.

## 2. Infra com remoção total, em duas fases
- **Fase A (Kiro, só leitura, sem credencial de escrita):** gera `infra/INVENTARIO.md` com uma linha por recurso:
  - recurso, provedor, id;
  - dados que contém, tamanho, custo;
  - o que depende dele;
  - se foi exportado;
  - comando de listagem;
  - comando de remoção, marcado **NÃO EXECUTAR**;
  - comando que prova que sumiu;
  - se é reversível.

  Recursos: GitHub Pages, MongoDB Atlas (cluster, projeto e conta), Render (serviços e banco), servidor MCP do SOBER.
- **Fase B (só o dono, por recurso):** um arquivo `infra/remocao/<recurso>.md` com a linha "OK do dono: ____ (data)", nesta ordem:
  1. exportar e conferir hash e tamanho;
  2. apagar o recurso;
  3. apagar o projeto;
  4. apagar a conta.

  Nenhum Kiro recebe token de escrita.
- **Regra de dependência:** a Academy não pode depender de recurso marcado para remoção. O Pages só entra na Fase B depois que o dono decidir onde a Academy fica hospedada.
- **SOBER MCP:** fica mantido até o dono decidir. O token dele está vencido; renovar com `python3 ops/owner_mcp.py conectar`.
- **Adaptação on-premise:** o inventário diz, para cada recurso, como ele roda no Mac ou num servidor próprio (Mongo local, Caddy, launchd).

## 3. Catálogo de setups (cloud, bare metal, on-premise)
- **Preço de catálogo:** `catalogo/setups.json`, com provedor, tipo, SKU, especificações, preço, moeda, URL, data e validade de 7 dias. Só vale página pública de preço, sem login.
- **Cotação por entrega:** `catalogo/cotacoes/AAAA-MM-DD-<entrega>.md`, com os parâmetros da entrega, o cálculo e as fontes. Contato com o comercial do provedor é efeito externo e depende do dono.
- **Provedores iniciais:**
  - grandes: AWS, Google Cloud, Azure;
  - menores: Hetzner, DigitalOcean, Fly.io;
  - bare metal: OVH;
  - on-premise: o Mac do dono e um mini PC.
- **Onde o catálogo mora:** no repositório do site. A `tabela-de-precos-de-acoes.md` do harness continua sendo só o preço das ações do harness.

## 4. Vídeos com Remotion
- **Licença:** grátis para indivíduo ou até 3 pessoas (https://www.remotion.dev/docs/license/faq, a reler com data antes do primeiro vídeo). Uso comercial com mais pessoas pede licença paga, que é decisão do dono.
- **Primeiro vídeo:** um piloto, de um setup do catálogo aprovado.
- **Limites:** no máximo 1,5 GB de disco; um render por vez, nunca com gate; saída fora do git, apagada depois de conferida.
- **Disco:** se sobrar menos de 3 GB livres, para e avisa.

## 5. Páginas com demonstração para cada link
- A missão começa gerando `mapa-links.md`: os links do README (PR #5) e do PLANO-PROFISSIONAL, a página alvo de cada um e se ela existe ou precisa ser criada.
- Cada página tem um bloco "Requisitos" com 3 a 5 RF e 3 a 5 RNF mensuráveis.
- SOBER e harness são privados: as demonstrações usam dados fictícios e não linkam o repositório.

## 6. Ordens das 21:25 (em execução)
| Ordem | Missão | Estado em 2026-12-01, 21:40 |
|---|---|---|
| Insights do dia + trilha do dono | SOBER 484, PR #1203, Kiro | rodando |
| README gamificado | perfil, missão 1, Kiro | na fila: abre sozinho quando o Kiro anterior terminar |
| Monitorar por estado | espera bloqueante encadeada | ativo |

## 7. Fila de missões (Kiros, até 2 por vez)
| # | Missão | Repositório e branch | Saída | Aceite |
|---|---|---|---|---|
| K3 | Academy v0: trilha Agentes e Verificação, de 6 a 8 lições, mais as ementas de todas as trilhas | site, `redesenho-20261201` | `academy/` | capturas olhadas, links sem 404, fontes com data |
| K4 | Mapa de links + páginas com RF e RNF | site, `redesenho-20261201` | `mapa-links.md`, `trabalho/*` | idem |
| K5 | Inventário de infra, Fase A | feito em 2026-12-02; **fora do site público** (IDs, IP e caminhos locais): `~/dev/notas/infra/INVENTARIO-20261202.md`; `infra/` está no .gitignore | `infra/INVENTARIO.md` só na worktree | nenhum comando de escrita executado |
| K6 | Catálogo inicial | site, `redesenho-20261201` | `catalogo/` | cada preço com URL e data |
| K7 | Vídeo-piloto Remotion | site | `videos/piloto/` | render local abaixo de 1,5 GB, só depois de K6 |

## Pendências do dono (uma pergunta de sim ou não cada)
1. Publicar o site (o "publica" dele).
2. Aprovar a Fase B de cada recurso.
3. Renovar o token do MCP com `python3 ops/owner_mcp.py conectar`. Leva cerca de 1 min.
4. Criar uma chave só de leitura do Atlas e do Render para o inventário. Sem ela, a Fase A cobre só o que o `gh` e os arquivos locais mostram.
5. Decidir sobre Discussions, Classroom e contato com provedores.
6. Licença do Remotion, se houver uso comercial.
7. Revisar o README da PR #5.
