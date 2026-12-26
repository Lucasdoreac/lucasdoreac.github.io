---
titulo: "Verificação é o gargalo: barreira de verificação e revisor independente"
objetivo: "Entender por que verificação independente é o custo dominante em sistemas de agentes e como uma barreira de verificação com revisor independente resolve o problema."
rf:
  - "Explicar por que escrever código ficou barato enquanto verificar ainda é caro."
  - "Descrever o que é uma barreira de verificação e o que ela confere antes da integração."
  - "Explicar por que o revisor deve ser de um modelo diferente do autor."
rnf:
  - "Demonstração navegável por teclado."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: animação desativada, funcionalidade mantida."
demonstracao: "Painel mostrando a mesma revisão sendo feita pelo mesmo modelo (resultado: passa) e por um modelo diferente (resultado: barra com achado real). Clique alterna entre os dois cenários."
exercicio: "Por que revisar o próprio trabalho é menos eficaz do que pedir uma revisão independente?"
resposta_exercicio: "O modelo que escreveu o código conhece a intenção — e tende a ler o que pretendia escrever, não o que está escrito. Um segundo modelo não carrega essa intenção e lê o que está ali. Por isso, revisão independente deve envolver um modelo que não produziu a alteração."
verificacao: "Descreva, em duas frases, como funciona uma barreira de verificação e por que o revisor precisa ser de outro modelo."
o_que_testar: "Tab alcança os botões de cenário; Enter dispara a troca; aria-live anuncia o resultado da revisão."
fontes:
  - url: "https://www.anthropic.com/engineering/building-effective-agents"
    titulo: "Building effective agents — Anthropic Engineering"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 02 · Verificação é o gargalo: barreira de verificação e revisor independente

## O problema

Escrever código ficou barato. Um agente pode produzir centenas de linhas em segundos. Mas **verificar que o código faz o que diz** continua custando tempo e atenção humana — ou de outro modelo.

Resultado: o gargalo mudou. Antes era a escrita; agora é a prova.

Os exemplos desta lição são didáticos e não representam dados de serviço real.

---

## O que é uma barreira de verificação

Uma **barreira de verificação** é uma etapa obrigatória antes da integração. Ela impede que alterações entrem sem passar pelas verificações.

Uma barreira de verificação pode conferir, nessa ordem:

1. **Testes automatizados** — a suíte passa com as alterações propostas.
2. **Revisão por outro modelo** — um modelo diferente do autor lê o conjunto completo de alterações e procura defeitos bloqueantes.
3. **Teste revert-check (teste de reversão)** — o defeito apontado pelo revisor volta ao código e o teste correspondente deve falhar pelo motivo certo (ver lição 03).

Se uma falha, as alterações não são integradas até a correção e uma nova rodada de verificações.

```
Agente → [alterações] → [testes] → [revisor B] → [reversão] → integração
                 ↑ falhou? agente corrige e tenta de novo
```

---

## Por que o revisor precisa ser de outro modelo

Um modelo que revisa o próprio trabalho carrega a **intenção** de quem escreveu. Ele lê o que pretendia escrever, não o que está escrito.

Um segundo modelo, de outro fornecedor ou família, não carrega essa intenção. Ele lê o conjunto de alterações como um texto novo.

Em situações fictícias, um revisor pode encontrar autorização ampla demais, validação que depende do formato textual do comando ou proteção ausente em um caminho alternativo. São exemplos didáticos, sem ligação com uma ocorrência real.

- **Autorização ampla demais** — uma operação permite mais acesso do que a tarefa exige.
- **Validação dependente do texto** — a proteção reconhece um formato, mas pode deixar passar outro formato equivalente.
- **Proteção incompleta** — um caminho alternativo não aplica a mesma verificação.

---

## Demonstração interativa

<div class="demo-lição" id="demo-gate">
  <p class="demo-desc">Escolha o cenário para ver o resultado da revisão.</p>

  <div class="demo-cenarios" role="group" aria-label="Cenário de revisão">
    <button type="button" class="botao-demo" id="btn-mesmo" aria-pressed="true">Mesmo modelo revisa</button>
    <button type="button" class="botao-demo" id="btn-outro" aria-pressed="false">Outro modelo revisa</button>
  </div>

  <div class="demo-painel">
    <div class="demo-diff" aria-label="Alterações em revisão">
      <h3>Alteração revisada</h3>
      <pre id="diff-conteudo">- salvar(caminho, conteudo)
+ salvar(caminho, conteudo, modo="aberto")</pre>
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
      texto: "Revisão (mesmo modelo): APROVADA.\n\nNenhum problema foi identificado no conjunto de alterações."
    },
    outro: {
      status: "barrado",
      texto: "Revisão (outro modelo): BLOQUEADA.\n\nA permissão sugerida amplia o acesso além do necessário.\nUse a menor permissão adequada.\n\nA integração aguarda a correção."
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

**Situação:** um agente usa o mesmo modelo para escrever e revisar as alterações antes da integração. O revisor aprova. Um defeito chega à produção.

Identifique o problema e proponha uma correção para a barreira de verificação.

<details>
<summary>Resposta</summary>

O problema é que o revisor é do mesmo fornecedor e família do autor. Mesmo sendo instâncias diferentes, eles compartilham vieses e padrões de treinamento — o revisor tende a aprovar o que o autor escreveria.

Correção: o revisor deve ser de um modelo de outro fornecedor (por exemplo, um modelo de outro fornecedor). Assim, a probabilidade de compartilhar o mesmo ponto cego diminui.

Correção adicional: o teste revert-check (lição 03) garante que o teste não está apenas passando por acidente — ele verifica que o teste cai quando o defeito volta.

</details>

---

## Fontes

- Anthropic Engineering, "Building effective agents". <https://www.anthropic.com/engineering/building-effective-agents>. Acesso: 2026-12-01. Lida: sim.

## Verificação na prática

Uma ferramenta afirma que entregou dois relatórios. Prepare dois nomes fictícios, mas só um arquivo. Confira a entrega abrindo cada destino. O registro deve apontar exatamente qual está ausente, mesmo que a mensagem da ferramenta declare sucesso.
