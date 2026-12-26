---
titulo: "Posse e estado: missão, ramo, worktree e registro de eventos"
objetivo: "Entender como um agente mantém o rastro do que fez, onde está trabalhando e como evitar que duas sessões pisem uma na outra."
rf:
  - "Explicar o que é uma missão e quais campos ela carrega (ID, ramo, worktree, estado)."
  - "Descrever o que é um registro de eventos e por que ele é só de acréscimo."
  - "Explicar por que a posse é da sessão, não do processo."
rnf:
  - "Demonstração navegável por teclado."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: sem animação de transição de estado."
  - "aria-live anuncia a mudança de estado ao avançar no laço."
demonstracao: "Simulação de um registro de eventos ao vivo: três eventos de missão aparecem em sequência (criada → gate_started → completed). O usuário avança por botão e vê o registro de eventos crescer com timestamp fictício."
exercicio: "Dois agentes lançam a mesma missão em paralelo. O que acontece se a posse temporária de posse for amarrada ao PID do processo em vez de à sessão?"
resposta_exercicio: "Se o processo morre e é relançado com um PID novo, o novo processo vê a posse temporária do PID anterior como 'outra sessão' e fica esperando uma posse temporária que nunca vai liberar — ou a ignora e ambos os processos escrevem no mesmo estado, corrompendo o registro de eventos. A posse temporária precisa ser da sessão (um ID estável criado no início do trabalho), não do PID."
verificacao: "Liste os quatro campos mínimos de uma missão e explique o que cada um garante."
o_que_testar: "Tab alcança os botões; aria-live anuncia cada novo evento do registro de eventos; a tabela de estados é legível com alto contraste."
fontes:
  - url: "https://lucasdoreac.github.io/harness/"
    titulo: "Harness — seção números e log do barreira de verificação"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 04 · Posse e estado: missão, ramo, worktree e registro de eventos

## O problema sem estado explícito

Um agente sem estado explícito não sabe o que fez. Reinicie o processo e ele começa do zero. Dois agentes sem coordenação vão sobrescrever o mesmo arquivo.

> **Caso real do harness (2026-12-01):** uma posse temporária de posse amarrada ao PID de cada rodada fazia a própria sessão esperar 15 minutos pela missão que já era dela — porque um processo reiniciado tem um PID novo e não reconhecia a posse temporária do PID anterior como sua.

A solução é dar a cada unidade de trabalho uma **identidade estável** e um **registro só de acréscimo**.

---

## Missão

Uma **missão** é a unidade de trabalho com identidade própria. Os campos mínimos:

| Campo | O que garante |
|-------|--------------|
| **ID** | Identidade única; não muda se o processo reiniciar. |
| **Ramo** | Onde o trabalho acontece; impede que dois agentes usem a mesma ramo. |
| **Worktree** | Diretório de trabalho isolado; o agente não toca o diretório principal. |
| **Estado** | O que a missão está fazendo agora: `fila`, `em_andamento`, `concluída`, `falhou`. |

A ramo e o worktree juntos garantem **isolamento físico**: dois agentes em missões diferentes não compartilham arquivos de trabalho.

---

## Registro de eventos

O **registro de eventos** é o diário da missão. Duas regras:

1. **Só de acréscimo** — eventos não são editados nem apagados. Um fato aconteceu ou não aconteceu.
2. **Cada evento tem hora** — dá para reconstruir o histórico depois de uma queda.

Exemplo de registro de eventos de uma missão:

```
2026-12-01T14:00:00Z  mission_created   tarefa=exemplo branch=exemplo
2026-12-01T14:01:12Z  gate_started      tarefa=exemplo pedido=exemplo
2026-12-01T14:08:33Z  review_completed  tarefa=exemplo resultado=barrado
2026-12-01T14:09:44Z  correction_done   tarefa=exemplo
2026-12-01T14:11:02Z  completed         tarefa=exemplo
```

Com esse registro de eventos, se o processo cair em 14:09, o próximo executor sabe exatamente onde a missão estava: a correção foi feita, falta rodar o barreira de verificação de novo.

> **Bug real (pedido de alteração):** o comando `harness-agent wait --tarefa demonstrativa` sem `--since <hora de início>` devolvia imediatamente um `failed` antigo, de uma tentativa anterior. O registro de eventos guardava os dois ciclos. O parâmetro `--since` diz ao wait para ignorar eventos de ciclos anteriores e esperar apenas pelo ciclo atual.

---

## Posse é da sessão, não do processo

A **posse temporária de posse** é o mecanismo que garante que só um agente escreve no registro de eventos de uma missão por vez.

A armadilha: amarrar a posse temporária ao **PID do processo**. Se o processo reiniciar, o PID muda, e o novo processo não reconhece a posse temporária como sua.

A solução: amarrar a posse temporária a um **ID de sessão** — um identificador criado no início do trabalho, que persiste através de reinícios do processo.

```
Sessão S1 cria lease: {tarefa: "exemplo", sessao: "sessao-exemplo", expires: T+300}
Processo P morre → reinicia como processo Q
Processo Q lê: sessao="sessao-exemplo" → é minha sessão → assume a lease
```

---

## Demonstração interativa

<div class="demo-lição" id="demo-ledger">
  <p class="demo-desc">Avance pelos eventos para ver o registro de eventos crescer. Cada evento é imutável.</p>

  <div id="ledger-tabela" role="log" aria-live="polite" aria-label="Ledger da tarefa demonstrativa">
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
    { hora: "14:00:00", evento: "mission_created",  detalhe: "tarefa=exemplo  branch=exemplo  sessao=sessao-exemplo" },
    { hora: "14:01:12", evento: "gate_started",     detalhe: "tarefa=exemplo  pedido=exemplo" },
    { hora: "14:08:33", evento: "review_completed", detalhe: "tarefa=exemplo  resultado=barrado  modelo=claude" },
    { hora: "14:09:44", evento: "correction_done",  detalhe: "tarefa=exemplo  diff=2 linhas" },
    { hora: "14:11:02", evento: "completed",        detalhe: "tarefa=exemplo  pedido=exemplo  merged=true" }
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

**Situação:** dois agentes, A e B, recebem a tarefa demonstrativa em paralelo. A posse temporária usa o PID do processo. O agente A (PID inicial) começa. O processo A cai e é relançado como PID reiniciado.

O que acontece com o registro de eventos? E se a posse temporária usasse um ID de sessão estável?

<details>
<summary>Resposta</summary>

**Com posse temporária por PID:**
- O processo reiniciado (PID reiniciado) não reconhece a posse temporária do PID inicial como sua.
- Se o agente B (PID de B) ainda está ativo, ele assume a missão e escreve no registro de eventos.
- O processo A reiniciado (PID reiniciado) também pode tentar assumir, e agora dois agentes escrevem no mesmo registro de eventos — corrompendo o estado.

**Com posse temporária por sessão:**
- A sessão S1 criou a posse temporária. O processo A reinicia, mas a sessão continua sendo S1.
- O processo reiniciado lê a posse temporária, reconhece que a sessão é a sua e a renova.
- O agente B vê a posse temporária ativa e espera — sem corrompimento.

</details>

---

## Fontes

- Harness — seção log do barreira de verificação. <https://lucasdoreac.github.io/harness/>. Acesso: 2026-12-01. Lida: sim.

## Verificação na prática

Em uma tarefa fictícia com duas pessoas, registre quem edita qual arquivo e a versão inicial. Simule uma troca de responsável. Quem recebe deve identificar a última alteração e a próxima ação apenas pelo registro.
