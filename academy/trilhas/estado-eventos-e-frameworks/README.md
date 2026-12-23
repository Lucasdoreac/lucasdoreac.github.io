# Trilha: Estado, Eventos e Frameworks

**Estado:** duas lições prontas no SOBER; ementa completa.

## Objetivo

Como sistemas reais gerenciam o que sabem sobre o mundo, como reagem a mudanças e como frameworks organizam o controle sem que você precise reimplementar o laço principal toda vez.

## Lições disponíveis

Estas duas lições estão prontas e foram escritas no SOBER em 2026-12-01. Elas cobrem os fundamentos da trilha:

| Lição | Localização | O que cobre |
|-------|------------|-------------|
| Orientação a estado e eventos | [`sober-feat-ludoc-academy-20261201/academy/trilhas/estado-e-eventos.md`](../../../worktrees/sober-feat-ludoc-academy-20261201/academy/trilhas/estado-e-eventos.md) | Máquina de estados, polling vs. notificação, kqueue/inotify, ledger do harness, exercício com deploy. |
| Frameworks, bibliotecas e inversão de controle | [`sober-feat-ludoc-academy-20261201/academy/trilhas/frameworks.md`](../../../worktrees/sober-feat-ludoc-academy-20261201/academy/trilhas/frameworks.md) | Biblioteca vs. framework, IoC, injeção de dependência, quando cada um ajuda. |

Quando estas lições migrarem para este repositório, serão numeradas 01 e 02 desta trilha.

## Lições previstas (backlog)

3. **Statecharts: hierarquia e paralelismo** — como estados compostos simplificam sistemas com muitas combinações de estado; o artigo de Harel (1987).
4. **XState e máquinas de estados no navegador** — como definir uma máquina formalmente e visualizá-la; exercício com um componente de UI.
5. **Event sourcing: o ledger como arquitetura** — log de eventos como única fonte da verdade; reconstrução de estado; relação com o ledger do harness.
6. **Reatividade: o modelo push** — observáveis, streams, signals; como o navegador implementa reatitividade sem polling.
