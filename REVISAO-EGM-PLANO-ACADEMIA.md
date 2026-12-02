# Revisão EGM: PLANO-ACADEMIA-E-INFRA.md (rascunho v0)

**Alvo:** `/Users/lucascardoso/dev/lucasdoreac.github.io/PLANO-ACADEMIA-E-INFRA.md`
**Data:** 2026-12-01. **Painel:** 6 lentes EGM (design, codebase-details, zoom-out, comprehension, implementation-readiness, structural), uma instância cada. O plano não foi editado.
**Contexto lido:** HANDOFF-claude2-20261201.md (Pedido novo e Ordem nova das 21:25), PLANO.md, PLANO-PROFISSIONAL.md.
**Restrições aplicadas:** Mac M1 8 GB; nada publicado sem o "publica"; apagar infra só com OK do dono; gasto e conta nova são do dono.

## Veredito

O plano não é executável por Kiros sem perguntas. Ele é uma lista de intenções e hipóteses. Cobre os 5 itens do pedido só em nível de intenção e **não cobre nenhuma das 5 ordens novas das 21:25**. Resultado: 6 Blockers, 12 Majors, 8 Nits. Os 6 revisores concordaram nos Blockers 1 a 4.

Cobertura medida:

| Item | Estado |
|---|---|
| Pedido 1 Academy | Parcial: decisão não tomada, sem pós nem lacunas das faculdades, Actions e outras LMS não avaliados |
| Pedido 2 Infra | Parcial: sem inventário, backup, on-premise; Pages contradiz a Academy |
| Pedido 3 Catálogo | Fraco: só uma regra de fonte de preço |
| Pedido 4 Remotion | Fraco: duas linhas, sem orçamento de disco |
| Pedido 5 Páginas RF/RNF | Parcial: sem lista de links nem gabarito |
| Ordem 1 Kiros | Ausente |
| Ordem 2 Monitorar por estado | Ausente |
| Ordem 3 README gamificado | Ausente |
| Ordem 4 Insights do dia | Ausente |
| Ordem 5 Trilha do dono | Ausente |
| Restrições (publica, OK de apagar, gasto/conta) | Cumpridas no princípio, sem mecanismo; Classroom/Discussions e cotação violam sem aviso |

---

## 🔴 Blockers

### B1. As 5 ordens das 21:25 não estão no plano (Seções "Ordem de execução" e "Pendências")
Lentes: todas.
Descrição: o plano não menciona Kiro, o comando `harness-agent start --agent kiro --sem-sandbox`, o limite de 2 trabalhadores, "nunca com gate rodando", revisão do diff antes do gate, monitoramento por estado, README gamificado, a lição `academy/licoes/2026-12-01.md` (PR SOBER #1203) nem a trilha do dono. A ordem ainda diz "um passo por vez", enquanto o pedido é construção em paralelo.
Correção concreta:
1. Nova seção "Execução pelos Kiros" com regras literais: executor `harness-agent start --agent kiro --sem-sandbox`; no máximo 2 ao mesmo tempo; nenhum Kiro ativo durante gate; o coordenador revisa o diff antes do gate; espera por estado (uma espera bloqueante por missão ou Monitor que emite só na mudança: terminou, falhou, pediu algo), sem laço de sleep/pgrep e sem update por evento ao dono.
2. Tabela de missões (ver B3 e a lista final) com paralelismo permitido (ex.: Academy v0 em paralelo com README gamificado).
3. Seções novas para as ordens 3, 4 e 5, cada uma com arquivo de saída e critério de aceite (M7, M8, M9).
4. Bloco "Proibições do trabalhador" repetido em cada missão: sem push para branch pública ou `main`, sem deploy, sem criar conta, sem API paga, sem DELETE; só branch de trabalho e PR em rascunho (`redesenho-20261201` é o alvo do site).

### B2. Seção 2 (Infra): remoção destrutiva sem procedimento nem fronteira Kiro/dono
Lentes: design, codebase, zoom-out, comprehension, readiness, structural.
Descrição: "confirmação do dono antes de cada apagar" não diz como um trabalhador que não pode perguntar obtém o OK. Não há inventário, ordem, exportação/backup antes de apagar (Atlas e Render guardam dados; apagar cluster é irreversível), verificação pós-remoção, nem dependências entre recursos. A credencial da Admin API (Atlas), do Render e do MCP (token vencido) não tem dono definido. "Item 5 do TL;DR" é referência órfã. "On-premise como foco" não aparece.
Correção concreta: dividir em duas fases.
- **Fase A (Kiro, somente leitura, sem credencial de escrita):** gerar `infra/INVENTARIO.md` com recurso, provedor, id, dados que contém, tamanho, custo, dependentes, exportação feita (sim/não), comando de listagem, comando de remoção (marcado `NÃO EXECUTAR`), comando de verificação de que sumiu, reversibilidade.
- **Fase B (só o dono, ou missão posterior com credencial escopada que ele criar):** por recurso, arquivo `infra/remocao/<recurso>.md` com a linha "OK do dono: ____ (data)". Ordem numerada: exportar e verificar (hash e tamanho), cluster, projeto, conta. Nenhuma missão Kiro recebe token de escrita ou delete.
- Atlas: URL completa da operação de remoção e data de consulta. Trocar "item 5 do TL;DR" por "Pendências do dono, item do token".
- SOBER MCP: padrão "mantido até o dono decidir"; entra no inventário como pendente.
- Pedir ao dono uma chave só de leitura para o inventário (Pendências).

### B3. Plano inteiro: sem escopo de arquivos, passos, testes nem critério de pronto
Lentes: codebase, readiness, structural, comprehension.
Descrição: viola a regra de zero decisão para o implementador. "Uma trilha pronta", "inventário de infra", "medir o uso real" e "decisão provisória" deixam a escolha com o Kiro. Não diz repositório, diretório, formato de lição, comando de verificação.
Correção concreta: tabela de fases com colunas missão, repositório e branch, arquivos Create/Modify/Delete, comando de verificação, critério de aceite, revisor do diff, ponto de parada ("se precisar de OK do dono, escreva `PEDIDO-DONO.md` e termine; não decida"). Aceite herdado do PLANO.md: capturas Chrome headless em 1280 px e 600 px olhadas e corrigidas, foco visível, `prefers-reduced-motion`, contraste AA, link checker sem 404. Dizer que `sgate` vale só para o repositório SOBER e dar o comando de checagem do site.

### B4. Seção 1 (Academy): a decisão central do pedido não foi tomada
Lentes: design, codebase, zoom-out, structural, comprehension, readiness.
Descrição: o dono pediu "pesquise, decida e justifique". O plano traz "decisão provisória", uma hipótese de peso do Open edX sem medição e sem ler a licença. Moodle, Canvas, Frappe LMS e Actions não foram avaliados. Faltam pós, o "que as faculdades não sabem", formato de lição e gatilho de revisão.
Correção concreta:
- Tabela de 4 a 5 opções (Open edX, Moodle, Frappe LMS, Pages estático + Discussions + Actions, Classroom) com colunas RAM e disco no Mac, licença, exige login, custo, remoção total, fonte e data por célula. Célula não lida vira "não verificado" e gera missão de leitura, nunca decisão em aberto.
- Decisão: **v0 estático em Markdown/HTML puro** (alinha com PLANO.md) em `lucasdoreac.github.io/academy/`, sem serviço residente; Actions só para gerar índices e XP. Gatilho objetivo para migrar a LMS: 20 alunos reais ou necessidade de login e nota.
- Formato de lição fixo: `academy/trilhas/<slug>/<NN>-<slug>.md` com front matter (objetivo, RF, RNF, demonstração, exercício, verificação, fontes, "o que testar").
- Trilha da v0 nomeada: **Agentes e Verificação** (material real do dono), com ementa de 6 a 8 lições (título e fonte). Demais trilhas e pós: backlog fora da v0.

### B5. Contradição interna: Pages hospeda a Academy (Seção 1) e está na lista de remoção (Seção 2)
Lentes: design, comprehension, zoom-out.
Descrição: um trabalhador que executasse as duas seções derrubaria o próprio alvo. Também não está confirmado qual branch o `lucasdoreac.github.io` serve hoje nem se há URL no ar. Discussions exige repositório público; SOBER e harness são privados.
Correção concreta: regra explícita "a Academy não depende de recurso marcado para remoção". Pages só entra na Fase B depois de o dono decidir o host da Academy. Passo 0: confirmar branch servida e se há URL no ar. A v0 é local, sem serviço ativado; páginas de SOBER e harness usam dados fictícios, sem link ao repositório privado.

### B6. Efeitos externos escritos como decisão provisória (Seções 1 e 3, Cabeçalho)
Lentes: comprehension, structural, codebase.
Descrição: "começar por Pages + Discussions" e Classroom, cotação com provedores (contato externo, possível cadastro) e licença do Remotion exigem conta, gasto ou publicação, que são do dono. O cabeçalho diz "nenhuma conta nova" e a seção contradiz.
Correção concreta: marcar cada habilitação como "proposta, requer OK do dono"; incluir em Pendências do dono: ativar Discussions/Classroom, contato com provedor para cotação, conta ou organização nova, licença paga do Remotion se houver uso comercial ou mais de 3 pessoas. Cada pendência diz qual fase ela bloqueia e quais seguem sem ela.

---

## 🟡 Majors

### M1. Disco e memória sem orçamento; números contraditórios (Pendências, Seção 4)
O plano diz 6,8 GiB livres; o handoff diz 5,8 GB (97% usado). Remotion traz Chromium, ffmpeg e node_modules.
Correção: um número só, com data e comando (`df -h /`), primeiro passo de toda missão pesada. Regra: parar e avisar se livre < 3 GB (a confirmar pelo dono). Teto de 1,5 GB para o Remotion, saída em diretório limpo após cada render e fora do git, 1 render por vez, nunca durante gate. Se a ferramenta exigir instalar algo, a primeira tarefa só verifica o ambiente e pede OK.

### M2. Seção 3 (Catálogo): é regra, não desenho; contradição entre "cotação" e "fonte oficial"
Faltam lista de provedores (grandes e novos; cloud, bare metal, on-premise), esquema, definição de "entrega" e mecanismo de "vivo". Cotação vem do comercial; "página oficial" é preço de tabela.
Correção: separar **preço de catálogo** (fonte oficial, URL, data, validade de 7 dias) de **cotação por entrega** (registro com parâmetros, cálculo, data, origem). Esquema `catalogo/setups.json` (provedor, tipo, SKU, specs, preço, moeda, URL, data, validade) e `catalogo/cotacoes/AAAA-MM-DD-<entrega>.md`. Lista inicial de 6 a 8 provedores com critério. Só páginas públicas de preço, sem login; se exigir conta ou gasto: "pendente do dono", sem preencher. "Vivo" = revisão a cada 7 dias (Action diária só depois, com OK).

### M3. `tabela-de-precos-de-acoes.md` é o destino errado e sem repositório
O arquivo vive no repositório `personal-dev-harness` (`skills/personal-dev-harness/references/`) e registra preço de ações do harness, não de provedores.
Correção: catálogo no repositório do site; a tabela de ações só para o que o harness cobra por ação, com o caminho completo e uma frase de motivação.

### M4. Seção 5 (Páginas): sem lista de links, sem gabarito RF/RNF, conflito de rotas
Rotas colidem: `sober/` e `harness/` (plano), `/trabalho/sober/` e `/trabalho/harness/` (PLANO-PROFISSIONAL), `/academy/` como newsletter (PLANO.md) e `/trabalho/academy/` como estudo de caso.
Correção: missão 1 gera `mapa-links.md` (link, página alvo, existe/criar), extraindo os links do README (PR #5) e do PLANO-PROFISSIONAL. Gabarito fixo: bloco "Requisitos" com 3 a 5 RF e 3 a 5 RNF mensuráveis (contraste AA, funciona sem JS externo, teclado). Decidir rotas: `/academy/` é a academia, a newsletter vira `/academy/edicoes/`, `/trabalho/academy/` é o estudo de caso; `/trabalho/*` prevalece sobre `sober/` e `harness/` (com redirecionamento).

### M5. Seção 4 (Remotion): licença não tratada como risco; "um vídeo por setup" é compromisso grande demais
Vale só para indivíduo ou até 3 pessoas; a Academy pública pode virar uso comercial. A fonte não registra data nem se a página foi lida. Vídeo depende do catálogo.
Correção: licença "a confirmar pelo dono antes do primeiro vídeo"; trocar por **um vídeo-piloto** de um setup, depois do catálogo aprovado, com especificação (duração, resolução, comando de render, caminho de saída). Publicação do vídeo exige "publica".

### M6. Cabeçalho e "Ordem de execução (decidida)": parte é proposta, não decisão
O passo 1 ("revisão EGM pendente") é meta-trabalho; "decidida" sem OK do dono.
Correção: título "Ordem de execução (proposta até o OK do dono)"; mover o passo 1 para o status.

### M7. Ordem 3 sem especificação (README gamificado)
Correção: seção com fórmula de XP (pontos por projeto público por área), níveis, quests por área, conquistas por marco real, barra de progresso, árvore de talentos, tudo gerado por `radar/radar.py` (repositório do perfil) por workflow diário, legenda obrigatória "XP conta projetos públicos; não é nota de habilidade". Registrar que SOBER e harness são privados e ficam fora do radar (então "primeiro gate" e "primeiro MCP" não disparam hoje); "primeira página publicada" é calculada como estado e só dispara após o "publica" do dono. Saída é rascunho na PR #5.

### M8. Ordem 4 sem especificação (insights do dia)
Correção: missão "Lição 2026-12-01" em `academy/licoes/2026-12-01.md` na PR SOBER #1203, uma subseção por insight, cada uma com título, 2 a 4 linhas e a issue ligada quando houver: verificação é o gargalo; prompt sem identidade gera trabalho fantasma; marca de controle não se lê por pedaço de texto; posse é da sessão, não do processo; guarda textual não é segurança; deferência ao agente; squash engana o coletor; Mac de 8 GB pede orçamento medido. As issues são #347, #348, #357, #350, #349; o handoff não diz qual issue casa com qual insight, então o coordenador confere o mapeamento. Para o Kiro não inventar, o coordenador fornece o texto-base.

### M9. Ordem 5 sem especificação (trilha do dono)
Correção: trilha "Orientação a estado e frameworks" com lições: máquina de estados; esperar evento em vez de consultar; framework x biblioteca; inversão de controle. Cada lição com demonstração mínima (uma máquina de estados rodando no navegador), exercício e fonte oficial citada.

### M10. Cobertura incompleta do Pedido 2 (infra)
Faltam "conta e dados apagados completamente" (conta GitHub e Atlas, não só cluster), critério de inventário do Render e o foco on-premise "adaptável".
Correção: o inventário inclui conta e projeto; o catálogo (M2) marca on-premise como eixo; seção curta "Adaptação" dizendo como cada recurso migra para on-premise.

### M11. Fontes sem URL, data nem registro de leitura (Seções 1 e 2)
"WebSearch standard" não é fonte; `docs.mongodb.com ... deletegroupcluster` não é URL e o domínio parece legado; Remotion sem data nem confirmação de leitura.
Correção: lista de fontes com `https://` completo, data de acesso e "lida/não lida"; uma missão de leitura para cada "não verificado".

### M12. Termos sem definição para quem chega sem contexto
Sem explicação: LMS, Atlas, Render, MCP, gate, harness, evals, inferência, RF/RNF, Admin API, "catálogo vivo", "regra de menor esforço". O handoff pede explicar em linguagem simples.
Correção: glossário de uma linha por termo no topo, incluindo "Academy" (LMS deste plano x newsletter do site).

## 🟢 Nits

- N1. Estrutura: "Ordem de execução", "Pendências" e "Não verificado" sem numeração; o aviso "DESTRUTIVO" no título do H2 da Seção 2 deve ir para bloco de citação.
- N2. "Não verificado" lista Open edX e preços, mas esquece a licença do Remotion; mover para tarefas de leitura.
- N3. `python3 ops/owner_mcp.py conectar` sem diretório de execução; confirmar a invocação real (o arquivo existe em worktrees do SOBER, não neste repositório) e dar o `cd`.
- N4. Faltam Objetivo e não-objetivos, Riscos e mitigações, Custo ("R$ 0 nesta fase, exceto licenças e cotações com OK"), Cronograma e Métricas (nº de lições com demonstração, páginas com RF/RNF, capturas anexadas).
- N5. Decisão sobre GitHub Actions (cron do catálogo, radar, vigia de fontes) ausente; uma linha basta.
- N6. Registro de riscos curto: cota das contas Kiro, memória, token vencido, perda de dados na remoção.
- N7. Cabeçalho "nenhum gasto" não prevê limite de cota dos Kiros; dizer que cota extra de conta é decisão da frota e conta nova é do dono.
- N8. "Pendências do dono" mistura decisões (remoções, "publica") com tarefas operacionais (renovar token, atualizar macOS, limpar cache do Chrome); separar.

## O que manter

- Começar estático (Pages + Markdown) antes de qualquer LMS: menor complexidade e compatível com 8 GB.
- Aprovação do dono antes de apagar e "sem preço sem fonte".
- Pesquisa com hipótese marcada como hipótese.

---

## Lista final: o que falta para os Kiros executarem sem perguntas

1. Decidir e registrar a Academy v0: estático em `academy/`, tabela de alternativas com fonte e data, gatilho para LMS.
2. Nomear a trilha da v0 (Agentes e Verificação), com ementa de 6 a 8 lições (título e fonte) e o formato de lição com front matter.
3. Tabela de missões: repositório e branch, arquivos Create/Modify/Delete, comando de verificação, critério de aceite, ponto de parada e `PEDIDO-DONO.md`.
4. Regras de execução: `harness-agent start --agent kiro --sem-sandbox`, máx. 2 simultâneos, nunca com gate, revisão do diff antes do gate, espera por estado.
5. Bloco "Proibições do trabalhador" em cada missão: sem push público, deploy, conta, gasto, DELETE.
6. Inventário de infra (somente leitura) com formato, comandos de listagem, remoção `NÃO EXECUTAR`, verificação, exportação prévia e ordem; protocolo `OK-<recurso>` escrito só pelo dono; chave de leitura que o dono fornece.
7. Resolver o conflito de Pages (regra de dependência e passo 0 de verificação).
8. Decidir rotas finais (`/academy/`, `/academy/edicoes/`, `/trabalho/*`, redirecionamentos de `sober/` e `harness/`).
9. `mapa-links.md` (link, página, existe/criar) e gabarito RF/RNF com exemplo preenchido.
10. Esquema do catálogo, definição de "entrega", lista inicial de provedores, validade de preço, local no repositório do site.
11. Orçamento de disco e memória medido e datado, limiares de parada, teto do Remotion, e um vídeo-piloto especificado (setup, duração, resolução, comando, saída).
12. Especificação do README gamificado (fórmula de XP, níveis, quests, conquistas, árvore, legenda), com o tratamento dos repositórios privados e do marco "publicada".
13. Texto-base dos 8 insights com a ligação às issues, e conteúdo das lições da trilha de estado e frameworks.
14. Lista de pendências do dono com o que cada uma bloqueia: remoções, "publica", token do MCP, licença do Remotion, Discussions/Classroom, cotações, macOS 27.3 Beta 3, cache do Chrome.
15. Fontes com URL completa, data de acesso e estado lida/não lida; glossário de termos.
16. Critério de pronto comum: capturas 1280/600 px, autocrítica, relato do que não foi verificado, e quem revisa o diff.
