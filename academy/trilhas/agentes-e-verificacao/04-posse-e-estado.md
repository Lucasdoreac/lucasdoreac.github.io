---
titulo: "Posse e estado: missão, branch, worktree e ledger"
objetivo: "Entender como um agente mantém o rastro do que fez, onde está trabalhando e como evitar que duas sessões pisem uma na outra."
rf:
  - "Explicar o que é uma missão e quais campos ela carrega (ID, branch, worktree, estado)."
  - "Descrever o que é um ledger e por que ele é só de acréscimo."
  - "Explicar por que a posse é da sessão, não do processo."
rnf:
  - "Demonstração navegável por teclado."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: sem animação de transição de estado."
  - "aria-live anuncia a mudança de estado ao avançar no laço."
demonstracao: "Simulação de um ledger ao vivo: três eventos de missão aparecem em sequência (criada → gate_started → completed). O usuário avança por botão e vê o ledger crescer com timestamp fictício."
exercicio: "Dois agentes lançam a mesma missão em paralelo. O que acontece se a lease de posse for amarrada ao PID do processo em vez de à sessão?"
resposta_exercicio: "Se o processo morre e é relançado com um PID novo, o novo processo vê a lease do PID anterior como 'outra sessão' e fica esperando uma lease que nunca vai liberar — ou a ignora e ambos os processos escrevem no mesmo estado, corrompendo o ledger. A lease precisa ser da sessão (um ID estável criado no início do trabalho), não do PID."
verificacao: "Liste os quatro campos mínimos de uma missão e explique o que cada um garante."
o_que_testar: "Tab alcança os botões; aria-live anuncia cada novo evento do ledger; a tabela de estados é legível com alto contraste."
fontes:
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md — seção Agent and workflow boundaries"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/issues/359"
    titulo: "Issue #359 — bug do --since no harness-agent wait"
    data_acesso: "2026-12-01"
    lida: "não lida (mencionada em estado-e-eventos.md do SOBER)"
  - url: "https://lucasdoreac.github.io/harness/"
    titulo: "Harness — seção números e log do gate"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 04 · Posse e estado: missão, branch, worktree e ledger

## O problema sem estado explícito

Um agente sem estado explícito não sabe o que fez. Reinicie o processo e ele começa do zero. Dois agentes sem coordenação vão sobrescrever o mesmo arquivo.

> **Caso real do harness (2026-12-01):** uma lease de posse amarrada ao PID de cada rodada fazia a própria sessão esperar 15 minutos pela missão que já era dela — porque um processo reiniciado tem um PID novo e não reconhecia a lease do PID anterior como sua.

A solução é dar a cada unidade de trabalho uma **identidade estável** e um **registro só de acréscimo**.

---

## Missão

Uma **missão** é a unidade de trabalho com identidade própria. Os campos mínimos:

| Campo | O que garante |
|-------|--------------|
| **ID** | Identidade única; não muda se o processo reiniciar. |
| **Branch** | Onde o trabalho acontece; impede que dois agentes usem a mesma branch. |
| **Worktree** | Diretório de trabalho isolado; o agente não toca o diretório principal. |
| **Estado** | O que a missão está fazendo agora: `fila`, `em_andamento`, `concluída`, `falhou`. |

A branch e o worktree juntos garantem **isolamento físico**: dois agentes em missões diferentes não compartilham arquivos de trabalho.

---

## Ledger

O **ledger** é o diário da missão. Duas regras:

1. **Só de acréscimo** — eventos não são editados nem apagados. Um fato aconteceu ou não aconteceu.
2. **Cada evento tem hora** — dá para reconstruir o histórico depois de uma queda.

Exemplo de ledger de uma missão:

```
2026-12-01T14:00:00Z  mission_created   missao=484 branch=feat-k3
2026-12-01T14:01:12Z  gate_started      missao=484 pr=214
2026-12-01T14:08:33Z  review_completed  missao=484 resultado=barrado
2026-12-01T14:09:44Z  correction_done   missao=484
2026-12-01T14:11:02Z  completed         missao=484
```

Com esse ledger, se o processo cair em 14:09, o próximo executor sabe exatamente onde a missão estava: a correção foi feita, falta rodar o gate de novo.

> **Bug real (issue #359):** o comando `harness-agent wait --mission 484` sem `--since <hora de início>` devolvia imediatamente um `failed` antigo, de uma tentativa anterior. O ledger guardava os dois ciclos. O parâmetro `--since` diz ao wait para ignorar eventos de ciclos anteriores e esperar apenas pelo ciclo atual.

---

## Posse é da sessão, não do processo

A **lease de posse** é o mecanismo que garante que só um agente escreve no ledger de uma missão por vez.

A armadilha: amarrar a lease ao **PID do processo**. Se o processo reiniciar, o PID muda, e o novo processo não reconhece a lease como sua.

A solução: amarrar a lease a um **ID de sessão** — um identificador criado no início do trabalho, que persiste através de reinícios do processo.

```
Sessão S1 cria lease: {missao: 484, sessao: "s-abc123", expires: T+300}
Processo P morre → reinicia como processo Q
Processo Q lê: sessao="s-abc123" → é minha sessão → assume a lease
```

---

## Demonstração interativa

<div class="demo-lição" id="demo-ledger">
  <p class="demo-desc">Avance pelos eventos para ver o ledger crescer. Cada evento é imutável.</p>

  <div id="ledger-tabela" role="log" aria-live="polite" aria-label="Ledger da missão 484">
    <table>
      <thead><tr><th>Hora</th><th>Evento</th><th>Detalhe</th></tr></thead>
      <tbody id="ledger-corpo">
        <tr class="ledger-vazio"><td colspan="3">Nenhum evento ainda.</td></tr>
      </tbody>
    </table>
  </div>

  <div class="demo-controles">
    <button type="button" id="btn-evento" class="botao-demo">Próximo evento</button>
    <button type="button" id="btn-reiniciar-led" class="botao-demo secundario">Recomeçar</button>
  </div>

  <p id="ledger-anuncio" aria-live="assertive" aria-atomic="true" class="sr-only"></p>
</div>

<script>
(function() {
  const eventos = [
    { hora: "14:00:00", evento: "mission_created",  detalhe: "missao=484  branch=feat-k3  sessao=s-abc123" },
    { hora: "14:01:12", evento: "gate_started",     detalhe: "missao=484  pr=214" },
    { hora: "14:08:33", evento: "review_completed", detalhe: "missao=484  resultado=barrado  modelo=claude" },
    { hora: "14:09:44", evento: "correction_done",  detalhe: "missao=484  diff=2 linhas" },
    { hora: "14:11:02", evento: "completed",        detalhe: "missao=484  pr=214  merged=true" }
  ];

  let idx = 0;
  const corpo = document.getElementById("ledger-corpo");
  const anuncio = document.getElementById("ledger-anuncio");
  const btn = document.getElementById("btn-evento");
  const btnR = document.getElementById("btn-reiniciar-led");

  function adicionar() {
    if (idx === 0) {
      corpo.innerHTML = "";
    }
    if (idx >= eventos.length) {
      btn.disabled = true;
      anuncio.textContent = "Ledger completo. Todos os eventos registrados.";
      return;
    }
    const e = eventos[idx];
    const tr = document.createElement("tr");
    tr.innerHTML = "<td>" + e.hora + "</td><td><code>" + e.evento + "</code></td><td>" + e.detalhe + "</td>";
    corpo.appendChild(tr);
    anuncio.textContent = "Evento " + (idx + 1) + ": " + e.evento + ". " + e.detalhe;
    idx++;
  }

  function reiniciar() {
    idx = 0;
    btn.disabled = false;
    corpo.innerHTML = '<tr class="ledger-vazio"><td colspan="3">Nenhum evento ainda.</td></tr>';
    anuncio.textContent = "Ledger reiniciado.";
  }

  btn.addEventListener("click", adicionar);
  btnR.addEventListener("click", reiniciar);
})();
</script>

---

## Exercício

**Situação:** dois agentes, A e B, recebem a missão 484 em paralelo. A lease usa o PID do processo. O agente A (PID 1234) começa. O processo A cai e é relançado como PID 5678.

O que acontece com o ledger? E se a lease usasse um ID de sessão estável?

<details>
<summary>Resposta</summary>

**Com lease por PID:**
- O processo reiniciado (PID 5678) não reconhece a lease do PID 1234 como sua.
- Se o agente B (PID 9999) ainda está ativo, ele assume a missão e escreve no ledger.
- O processo A reiniciado (PID 5678) também pode tentar assumir, e agora dois agentes escrevem no mesmo ledger — corrompendo o estado.

**Com lease por sessão:**
- A sessão S1 criou a lease. O processo A reinicia, mas a sessão continua sendo S1.
- O processo reiniciado lê a lease, reconhece que a sessão é a sua e a renova.
- O agente B vê a lease ativa e espera — sem corrompimento.

</details>

---

## Fontes

- Lucas Doreac, SKILL.md — seção "Agent and workflow boundaries". <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
- Issue #359 — bug do `--since` no `harness-agent wait`. <https://github.com/Lucasdoreac/personal-dev-harness/issues/359>. Acesso: 2026-12-01. Lida: não lida (mencionada em estado-e-eventos.md do SOBER).
- Harness — seção log do gate. <https://lucasdoreac.github.io/harness/>. Acesso: 2026-12-01. Lida: sim.
