---
titulo: "Verificação é o gargalo: gate e revisor de outro modelo"
objetivo: "Entender por que verificação independente é o custo dominante em sistemas de agentes e como um gate com revisor de outro modelo resolve o problema."
rf:
  - "Explicar por que escrever código ficou barato enquanto verificar ainda é caro."
  - "Descrever o que é um gate e o que ele verifica antes de um merge."
  - "Explicar por que o revisor deve ser de um modelo diferente do autor."
rnf:
  - "Demonstração navegável por teclado."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: animação desativada, funcionalidade mantida."
demonstracao: "Painel mostrando a mesma revisão sendo feita pelo mesmo modelo (resultado: passa) e por um modelo diferente (resultado: barra com achado real). Clique alterna entre os dois cenários."
exercicio: "Por que revisar o próprio trabalho é menos eficaz do que ter outro modelo como revisor?"
resposta_exercicio: "O modelo que escreveu o código conhece a intenção — e tende a ler o que pretendia escrever, não o que está escrito. Um segundo modelo não carrega essa intenção e lê o que está ali. Os dados do gate do harness em 2026-12-01 mostram: 28 de 129 revisões foram feitas pelo Codex sobre trabalho do próprio Codex, e 29 não sabiam o autor; apenas 5 vieram do Claude. Revisão do mesmo fornecedor não é verificação independente."
verificacao: "Descreva, em duas frases, o que um gate verifica e por que o revisor precisa ser de outro modelo."
o_que_testar: "Tab alcança os botões de cenário; Enter dispara a troca; aria-live anuncia o resultado da revisão."
fontes:
  - url: "https://www.anthropic.com/engineering/building-effective-agents"
    titulo: "Building effective agents — Anthropic Engineering"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/issues/357"
    titulo: "Issue #357 — dados de revisões no gate do harness em 2026-12-01"
    data_acesso: "2026-12-01"
    lida: "não lida (mencionada no log da lição 2026-12-01.md)"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md — seção Agent and workflow boundaries"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 02 · Verificação é o gargalo: gate e revisor de outro modelo

## O problema

Escrever código ficou barato. Um agente pode produzir centenas de linhas em segundos. Mas **verificar que o código faz o que diz** continua custando tempo e atenção humana — ou de outro modelo.

Resultado: o gargalo mudou. Antes era a escrita; agora é a prova.

> **Medido no harness em 2026-12-01:** de 129 revisões no gate, 28 foram feitas pelo Codex sobre trabalho do próprio Codex e 29 não sabiam quem escreveu. Apenas 5 vieram do Claude. Revisão do mesmo fornecedor não é verificação independente — o modelo conhece seu próprio estilo e tende a aprovar o que ele mesmo escreveria.

---

## O que é um gate

Um **gate** é um ponto de verificação obrigatório antes de um merge. Ele não é opcional: o agente não consegue mesclar sem passar pelo gate.

O gate do harness verifica, nessa ordem:

1. **Testes automatizados** — a suíte passa com o diff aplicado.
2. **Revisão por outro modelo** — um modelo diferente do autor lê o diff inteiro e procura defeitos bloqueantes.
3. **Revert-check** — o defeito apontado pelo revisor volta ao código e o teste correspondente deve cair pelo motivo certo (ver lição 03).

Se qualquer um falha, o merge não entra até o agente corrigir e o gate rodar de novo.

```
Agente → PR → [testes] → [revisor B] → [revert-check] → merge
                 ↑ falhou? agente corrige e tenta de novo
```

---

## Por que o revisor precisa ser de outro modelo

Um modelo que revisa o próprio trabalho carrega a **intenção** de quem escreveu. Ele lê o que pretendia escrever, não o que está escrito.

Um segundo modelo, de outro fornecedor ou família, não carrega essa intenção. Ele lê o diff como um texto novo.

Na prática, o revisor independente encontrou, em um dia de operação do harness:

- **Permissão de arquivo alargada** numa troca atômica (0644 em vez de 0600 — qualquer processo local conseguia ler o arquivo).
- **Guarda textual vendida como segurança** (procurar uma palavra no comando não impede o efeito; o mesmo comando escrito de outro jeito passaria).
- **Cliente liberado sem a guarda** (a guarda foi instalada no servidor mas não no cliente que chamava o servidor).

Nenhum dos três teria sido pego pelo modelo que escreveu o código.

---

## Demonstração interativa

<div class="demo-lição" id="demo-gate">
  <p class="demo-desc">Escolha o cenário para ver o resultado da revisão.</p>

  <div class="demo-cenarios" role="group" aria-label="Cenário de revisão">
    <button type="button" class="botao-demo" id="btn-mesmo" aria-pressed="true">Mesmo modelo revisa</button>
    <button type="button" class="botao-demo" id="btn-outro" aria-pressed="false">Outro modelo revisa</button>
  </div>

  <div class="demo-painel">
    <div class="demo-diff" aria-label="Diff em revisão">
      <h3>Diff (PR #214)</h3>
      <pre id="diff-conteudo">- salvar(caminho, conteudo)
+ salvar(caminho, conteudo, modo=0o644)</pre>
    </div>
    <div class="demo-resultado" aria-label="Resultado da revisão">
      <h3>Revisão</h3>
      <div id="revisao-resultado" aria-live="polite" aria-atomic="true">
        <p class="revisao-status" data-status="aguardando">Escolha um cenário.</p>
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  const btnMesmo = document.getElementById("btn-mesmo");
  const btnOutro = document.getElementById("btn-outro");
  const resultado = document.getElementById("revisao-resultado");

  const cenarios = {
    mesmo: {
      status: "aprovado",
      texto: "Revisão (Codex sobre Codex): APROVADO.\n\nO parâmetro modo=0o644 é uma escolha explícita. Sem achados bloqueantes."
    },
    outro: {
      status: "barrado",
      texto: "Revisão (Claude sobre Codex): BARRADO.\n\nAchado bloqueante: modo=0o644 deixa o arquivo legível para qualquer processo no sistema. Este arquivo contém credenciais. Use modo=0o600.\n\nMerge bloqueado até a correção."
    }
  };

  function mostrar(cenario) {
    const c = cenarios[cenario];
    resultado.innerHTML = '<p class="revisao-status" data-status="' + c.status + '">' + c.texto.replace(/\n/g, "<br>") + '</p>';
  }

  btnMesmo.addEventListener("click", function() {
    btnMesmo.setAttribute("aria-pressed", "true");
    btnOutro.setAttribute("aria-pressed", "false");
    mostrar("mesmo");
  });

  btnOutro.addEventListener("click", function() {
    btnOutro.setAttribute("aria-pressed", "true");
    btnMesmo.setAttribute("aria-pressed", "false");
    mostrar("outro");
  });

  mostrar("mesmo");
})();
</script>

---

## Exercício

**Situação:** um agente usa GPT-4 para escrever código e GPT-4 para revisar o diff antes do merge. O revisor aprova. Um bug chega à produção.

Identifique o problema e proponha uma correção para o processo de gate.

<details>
<summary>Resposta</summary>

O problema é que o revisor é do mesmo fornecedor e família do autor. Mesmo sendo instâncias diferentes, eles compartilham vieses e padrões de treinamento — o revisor tende a aprovar o que o autor escreveria.

Correção: o revisor deve ser de um modelo de outro fornecedor (por exemplo, Claude revisando trabalho do Codex, ou vice-versa). Assim, a probabilidade de compartilhar o mesmo ponto cego diminui.

Correção adicional: o revert-check (lição 03) garante que o teste não está apenas passando por acidente — ele verifica que o teste cai quando o defeito volta.

</details>

---

## Fontes

- Anthropic Engineering, "Building effective agents". <https://www.anthropic.com/engineering/building-effective-agents>. Acesso: 2026-12-01. Lida: sim.
- Issue #357 — dados de revisões no gate do harness em 2026-12-01. <https://github.com/Lucasdoreac/personal-dev-harness/issues/357>. Acesso: 2026-12-01. Lida: não lida (mencionada no log 2026-12-01.md do SOBER).
- SKILL.md — seção "Agent and workflow boundaries". <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
