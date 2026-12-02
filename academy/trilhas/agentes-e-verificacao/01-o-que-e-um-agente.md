---
titulo: "O que é um agente e o laço ferramenta-observação"
objetivo: "Entender o que distingue um agente de um script e como o laço perceber–decidir–agir–observar funciona na prática."
rf:
  - "Descrever o laço ferramenta-observação com suas quatro fases."
  - "Distinguir agente de script com um exemplo concreto."
  - "Identificar o papel da ferramenta e da observação na decisão do agente."
rnf:
  - "Demonstração acessível por teclado, sem dependência de mouse."
  - "Funciona sem JS: o texto completo da lição está no HTML renderizado."
  - "Contraste mínimo AA em modo claro e escuro."
demonstracao: "Simulação interativa de três passos de um agente simples: ele lê um arquivo (ferramenta), observa o conteúdo, decide o próximo passo e registra a ação."
exercicio: "Veja o laço abaixo e responda: em qual fase o agente consulta o calendário para saber se a reunião existe?"
resposta_exercicio: "Fase 1 — Perceber (uso de ferramenta). O agente chama a ferramenta de calendário para obter o estado atual do mundo antes de decidir qualquer coisa."
verificacao: "Após ler a lição, descreva oralmente ou por escrito o laço em quatro palavras."
o_que_testar: "Apertar Tab alcança o botão Avançar; pressionar Enter dispara o passo; a tela de leitura anuncia o estado atual a cada passo."
fontes:
  - url: "https://arxiv.org/abs/2210.03629"
    titulo: "ReAct: Synergizing Reasoning and Acting in Language Models (Yao et al., 2022)"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://www.anthropic.com/engineering/building-effective-agents"
    titulo: "Building effective agents — Anthropic Engineering"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md do personal-dev-harness — seção Agent and workflow boundaries"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 01 · O que é um agente e o laço ferramenta-observação

## O que é um agente

Um **agente** é um programa que percebe o ambiente, decide o que fazer e age — repetindo esse ciclo até completar uma tarefa ou encontrar uma condição de parada.

A diferença de um script comum é o laço. Um script executa uma sequência fixa de passos. Um agente escolhe o próximo passo com base no que observou no passo anterior.

> **Exemplo simples.** Você pede ao agente: "reorganize os arquivos desta pasta por data." Um script com passos fixos funcionaria se a estrutura fosse sempre a mesma. O agente, não: ele lê a pasta (percebe), vê que há subpastas aninhadas que o script não esperava (observa), decide chamar a ferramenta de listagem recursiva (age) e reavalia o plano com o resultado.

---

## O laço ferramenta-observação

O modelo ReAct (Yao et al., 2022) descreve o laço em quatro fases:

```
Perceber → Raciocinar → Agir (ferramenta) → Observar
     ↑____________________________________|
```

| Fase | O que acontece | Exemplo |
|------|---------------|---------|
| **Perceber** | O agente recebe a tarefa e o estado atual do mundo, incluindo o resultado da última observação. | "A pasta tem 47 arquivos, dos quais 12 sem data no nome." |
| **Raciocinar** | O agente formula um pensamento: qual é o próximo passo útil? | "Preciso ler os metadados dos 12 arquivos sem data." |
| **Agir** | O agente chama uma ferramenta com argumentos precisos. | `ler_metadados(["arquivo_a.pdf", "arquivo_b.pdf", …])` |
| **Observar** | O agente lê o resultado da ferramenta e alimenta o próximo ciclo. | `{"arquivo_a.pdf": {"criado": "2026-11-15"}, …}` |

O laço termina quando o agente decide que a tarefa está completa — ou quando um limite externo (número de voltas, tempo, custo) é atingido.

---

## Por que ferramentas importam

A ferramenta é a única forma do agente produzir efeitos no mundo real. Sem ferramenta, o agente só gera texto.

Uma ferramenta tem:
- **Nome** — o agente a chama pelo nome.
- **Contrato** — a assinatura: quais argumentos aceita, o que retorna.
- **Efeito** — o que muda no mundo (ler um arquivo, enviar uma mensagem, gravar um registro).

A observação é o retorno da ferramenta. Se a ferramenta falha, a observação carrega o erro — e o agente precisa decidir o que fazer com ele.

---

## Demonstração interativa

<div class="demo-lição" id="demo-laco">
  <p class="demo-desc">Três voltas de um agente reorganizando arquivos. Use <kbd>Avançar</kbd> para ver cada fase.</p>

  <div class="demo-trilho" aria-label="Progresso do laço">
    <span class="fase" id="fase-label" aria-live="polite">Fase: —</span>
  </div>

  <div class="demo-painel">
    <div class="demo-agente" aria-label="Estado do agente">
      <h3>Agente</h3>
      <p id="agente-razao" aria-live="polite">Aguardando início.</p>
    </div>
    <div class="demo-ferramenta" aria-label="Resultado da ferramenta">
      <h3>Ferramenta / Observação</h3>
      <pre id="ferramenta-saida" aria-live="polite">—</pre>
    </div>
  </div>

  <div class="demo-controles">
    <button type="button" id="btn-avancar" class="botao-demo">Avançar</button>
    <button type="button" id="btn-reiniciar" class="botao-demo secundario">Recomeçar</button>
  </div>

  <p class="demo-estado" id="demo-estado-anuncio" aria-live="assertive" aria-atomic="true"></p>
</div>

<script>
(function() {
  const passos = [
    {
      fase: "Perceber",
      agente: "Tarefa recebida: reorganizar pasta ~/Downloads por data. Estado atual: pasta existe, permissão de leitura confirmada.",
      ferramenta: 'listar_pasta("~/Downloads")\n→ 47 arquivos; 12 sem data no nome.'
    },
    {
      fase: "Raciocinar → Agir",
      agente: "12 arquivos sem data no nome. Vou ler os metadados de cada um para descobrir a data de criação.",
      ferramenta: 'ler_metadados(["relatorio.pdf", "captura.png", …])\n→ {"relatorio.pdf": {"criado": "2026-11-15"}, "captura.png": {"criado": "2026-10-03"}, …}'
    },
    {
      fase: "Raciocinar → Agir",
      agente: "Metadados obtidos. Agora posso mover cada arquivo para a subpasta com o ano e mês corretos.",
      ferramenta: 'mover("relatorio.pdf", "2026/11/")\n→ ok\nmover("captura.png", "2026/10/")\n→ ok\n… (12 arquivos movidos)'
    },
    {
      fase: "Observar → Concluir",
      agente: "Todos os 47 arquivos estão organizados. Nenhum erro reportado. Tarefa completa.",
      ferramenta: "Verificação final: 0 arquivos sem data na raiz da pasta."
    }
  ];

  let passo = 0;

  const faseLabel = document.getElementById("fase-label");
  const agenteRazao = document.getElementById("agente-razao");
  const ferramentaSaida = document.getElementById("ferramenta-saida");
  const anuncio = document.getElementById("demo-estado-anuncio");
  const btnAvancar = document.getElementById("btn-avancar");
  const btnReiniciar = document.getElementById("btn-reiniciar");

  function atualizar() {
    if (passo >= passos.length) {
      btnAvancar.disabled = true;
      anuncio.textContent = "Demonstração concluída. Pressione Recomeçar para reiniciar.";
      return;
    }
    const p = passos[passo];
    faseLabel.textContent = "Fase: " + p.fase;
    agenteRazao.textContent = p.agente;
    ferramentaSaida.textContent = p.ferramenta;
    anuncio.textContent = "Passo " + (passo + 1) + " de " + passos.length + ": " + p.fase;
    passo++;
  }

  function reiniciar() {
    passo = 0;
    btnAvancar.disabled = false;
    faseLabel.textContent = "Fase: —";
    agenteRazao.textContent = "Aguardando início.";
    ferramentaSaida.textContent = "—";
    anuncio.textContent = "Demonstração reiniciada.";
  }

  btnAvancar.addEventListener("click", atualizar);
  btnReiniciar.addEventListener("click", reiniciar);
})();
</script>

---

## Exercício

**Situação:** um agente recebe a tarefa "marque a reunião de segunda-feira para 15h". Liste as fases do laço que ele executaria e, para cada fase, identifique o que o agente percebe, raciocina, faz ou observa.

<details>
<summary>Resposta</summary>

1. **Perceber:** o agente recebe a tarefa e o contexto atual (data de hoje, acesso ao calendário).
2. **Raciocinar → Agir:** "Preciso ver se há uma reunião na segunda-feira." Chama `ler_calendario(dia="segunda-feira")`.
3. **Observar:** `{"reunião": "revisão semanal", "horário_atual": "10h", "conflitos": []}`.
4. **Raciocinar → Agir:** "A reunião existe e não há conflito em 15h." Chama `mover_evento(id="revisao-semanal", novo_horario="15h")`.
5. **Observar:** `{"status": "ok", "confirmação": "evento atualizado"}`.
6. **Concluir:** tarefa completa.

</details>

---

## Fontes

- Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models" (2022). <https://arxiv.org/abs/2210.03629>. Acesso: 2026-12-01. Lida: sim.
- Anthropic Engineering, "Building effective agents". <https://www.anthropic.com/engineering/building-effective-agents>. Acesso: 2026-12-01. Lida: sim.
- Lucas Doreac, SKILL.md do personal-dev-harness — seção "Agent and workflow boundaries". <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
