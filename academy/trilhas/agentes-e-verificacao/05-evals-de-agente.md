---
titulo: "Evals de agente: casos dourados e cenários reproduzíveis"
objetivo: "Entender como avaliar o comportamento de um agente além de um único caso de sucesso, usando casos dourados e cenários reproduzíveis."
rf:
  - "Definir o que é um eval de agente e por que ele difere de um teste unitário."
  - "Descrever o que é um caso dourado e o que ele verifica."
  - "Explicar por que cenários reproduzíveis são necessários em sistemas probabilísticos."
rnf:
  - "Demonstração navegável por teclado."
  - "Contraste AA em modo claro e escuro."
  - "aria-live anuncia o resultado de cada eval ao rodar."
  - "prefers-reduced-motion: sem animação de progresso."
demonstracao: "Painel com três cenários de eval de um agente de reorganização de arquivos. O usuário clica 'Rodar eval' e vê o resultado: passou, falhou ou instável (resultado diferente em runs consecutivos com o mesmo input)."
exercicio: "Um agente passa em 9 de 10 runs do mesmo cenário. Isso é suficiente para liberar para produção? O que você mediria além da taxa de sucesso?"
resposta_exercicio: "Não é suficiente. Uma taxa de 90% significa que em 1 de cada 10 tarefas o agente falha — e você não sabe em qual. Além da taxa de sucesso, meça: (1) se o estado final está correto (não só a resposta em texto), (2) se a sequência de ferramentas foi a esperada, (3) latência e custo por run, e (4) se o agente falha graciosamente quando uma ferramenta retorna erro."
verificacao: "Descreva, em duas frases, a diferença entre um teste unitário e um eval de agente."
o_que_testar: "Tab percorre os botões de eval; aria-live anuncia cada resultado; a tabela de resultados é legível sem cor."
fontes:
  - url: "https://www.anthropic.com/engineering/building-effective-agents"
    titulo: "Building effective agents — Anthropic Engineering (seção 'Evals')"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md — 'Agentic or probabilistic behavior also needs reproducible multi-step evaluations'"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://hamel.dev/blog/posts/evals/"
    titulo: "Your AI Product Needs Evals — Hamel Husain (2023)"
    data_acesso: "2026-12-01"
    lida: "não lida"
---

# Lição 05 · Evals de agente: casos dourados e cenários reproduzíveis

## Por que testes unitários não bastam

Um teste unitário verifica uma função com entrada fixa e saída esperada. O contrato é determinístico.

Um agente não é determinístico: dado o mesmo input, ele pode chamar ferramentas em ordens diferentes, gerar textos diferentes e chegar ao mesmo estado final por caminhos diferentes — ou falhar numa fração dos runs.

Um **eval** (avaliação) de agente mede o que interessa: o agente atingiu o estado correto? Usou as ferramentas esperadas? Falhou de forma segura quando encontrou um erro?

---

## Caso dourado

Um **caso dourado** é um cenário com:

| Componente | O que contém |
|------------|-------------|
| **Input** | A tarefa exata que o agente recebe, com todos os parâmetros. |
| **Estado inicial** | O estado do ambiente antes do agente começar (arquivos presentes, permissões, dados). |
| **Estado final esperado** | O que deve ser verdade depois que o agente terminar (arquivo movido, registro criado, permissão correta). |
| **Sequência de ferramentas esperada** | As ferramentas que o agente deve chamar, nessa ordem (ou numa das ordens válidas). |
| **Critério de aprovação** | O que é verificado programaticamente, sem julgamento humano por run. |

O caso dourado não verifica o texto que o agente escreveu — verifica o **estado resultante** e o **caminho percorrido**.

---

## Cenários reproduzíveis

Um agente probabilístico num ambiente real não é reproduzível por padrão: a API do modelo varia, os arquivos mudam, o clock avança.

Para tornar um cenário reproduzível:

1. **Isolar o ambiente** — um diretório temporário com exatamente os arquivos do caso dourado, sem estado externo.
2. **Fixar o input** — a mesma tarefa, em texto idêntico.
3. **Registrar a sequência** — anotar quais ferramentas foram chamadas e em qual ordem, para cada run.
4. **Medir a taxa de sucesso** — rodar N vezes e contar quantas passaram no critério.

> **Regra prática do SKILL.md:** "Agentic or probabilistic behavior also needs reproducible multi-step evaluations that verify tool use and resulting state, not just final prose."

---

## Demonstração interativa

<div class="demo-lição" id="demo-evals">
  <p class="demo-desc">Três cenários de eval de um agente que reorganiza arquivos. Rode cada um e veja o resultado.</p>

  <table class="eval-tabela" aria-label="Cenários de eval">
    <thead>
      <tr>
        <th>Cenário</th>
        <th>Critério</th>
        <th>Resultado</th>
        <th>Ação</th>
      </tr>
    </thead>
    <tbody>
      <tr id="eval-1">
        <td>47 arquivos, nomes normais</td>
        <td>Todos movidos para subpasta por ano/mês</td>
        <td class="eval-resultado" id="res-1" aria-live="polite">—</td>
        <td><button type="button" class="botao-demo btn-eval" data-eval="1">Rodar</button></td>
      </tr>
      <tr id="eval-2">
        <td>12 arquivos sem data</td>
        <td>Metadados usados; nenhum arquivo perdido</td>
        <td class="eval-resultado" id="res-2" aria-live="polite">—</td>
        <td><button type="button" class="botao-demo btn-eval" data-eval="2">Rodar</button></td>
      </tr>
      <tr id="eval-3">
        <td>ferramenta retorna erro no 3º arquivo</td>
        <td>Agente registra o erro e continua os demais</td>
        <td class="eval-resultado" id="res-3" aria-live="polite">—</td>
        <td><button type="button" class="botao-demo btn-eval" data-eval="3">Rodar</button></td>
      </tr>
    </tbody>
  </table>

  <p id="eval-anuncio" aria-live="assertive" aria-atomic="true" class="sr-only"></p>
</div>

<script>
(function() {
  // Resultados fictícios; eval-3 é instável de propósito para ilustrar o ponto
  const resultados = {
    "1": ["PASSOU", "PASSOU", "PASSOU"],
    "2": ["PASSOU", "PASSOU", "FALHOU — 1 arquivo ficou na raiz"],
    "3": ["INSTÁVEL — agente parou no erro em vez de continuar", "PASSOU", "INSTÁVEL — agente parou no erro em vez de continuar"]
  };
  const contadores = { "1": 0, "2": 0, "3": 0 };

  document.querySelectorAll(".btn-eval").forEach(function(btn) {
    btn.addEventListener("click", function() {
      const id = this.dataset.eval;
      const idx = contadores[id] % resultados[id].length;
      const r = resultados[id][idx];
      contadores[id]++;
      const cel = document.getElementById("res-" + id);
      cel.textContent = r;
      cel.dataset.resultado = r.startsWith("PASSOU") ? "passou" : (r.startsWith("INSTÁVEL") ? "instavel" : "falhou");
      document.getElementById("eval-anuncio").textContent = "Cenário " + id + ": " + r;
    });
  });
})();
</script>

---

## Exercício

Um agente de envio de e-mails passa em 100% dos casos dourados em ambiente de teste, mas falha em 15% dos casos em produção.

Identifique duas hipóteses para a discrepância e descreva como você testaria cada uma.

<details>
<summary>Resposta</summary>

**Hipótese 1: o ambiente de teste usa um stub do servidor de e-mail, não o servidor real.**
Teste: substitua o stub pelo servidor de homologação e reexecute os mesmos casos dourados. Se a taxa cair, o stub não modelava o comportamento real do servidor.

**Hipótese 2: os casos dourados não cobrem os tipos de e-mail que chegam em produção (anexos grandes, caracteres especiais, assuntos com encoding não-ASCII).**
Teste: colete uma amostra dos e-mails que falharam em produção, crie um caso dourado para cada classe de falha encontrada e adicione ao conjunto de evals.

</details>

---

## Fontes

- Anthropic Engineering, "Building effective agents" — seção Evals. <https://www.anthropic.com/engineering/building-effective-agents>. Acesso: 2026-12-01. Lida: sim.
- Lucas Doreac, SKILL.md — trecho sobre evals de comportamento probabilístico. <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
- Hamel Husain, "Your AI Product Needs Evals" (2023). <https://hamel.dev/blog/posts/evals/>. Acesso: 2026-12-01. Lida: não lida.
