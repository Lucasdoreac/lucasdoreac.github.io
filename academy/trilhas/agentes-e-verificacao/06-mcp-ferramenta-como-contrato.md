---
titulo: "MCP: ferramenta como contrato"
objetivo: "Entender o que é o Model Context Protocol, por que ele trata a ferramenta como um contrato explícito e como isso muda a relação entre agente e executor."
rf:
  - "Descrever o que é o MCP e qual problema ele resolve."
  - "Explicar o que é um contrato de ferramenta: nome, argumentos, retorno, efeito."
  - "Identificar como um agente descobre e chama uma ferramenta MCP."
rnf:
  - "Demonstração acessível por teclado e leitor de tela."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: sem transição de estado animada."
  - "aria-live anuncia o resultado da chamada de ferramenta."
demonstracao: "Simulação de um agente chamando uma ferramenta MCP: ele lista as ferramentas disponíveis, escolhe uma, preenche os argumentos e recebe a resposta. O usuário pode trocar os argumentos e ver o contrato sendo respeitado ou violado."
exercicio: "Por que um agente não deve chamar uma ferramenta cujo contrato ele não conhece? O que pode acontecer?"
resposta_exercicio: "Sem conhecer o contrato, o agente pode passar argumentos no tipo ou ordem errada (erro de validação), produzir efeitos não esperados (a ferramenta faz mais do que o agente pretendia), ou confiar em um retorno que tem estrutura diferente da esperada. O contrato explícito — com tipos, obrigatoriedade de campos e descrição do efeito — é o que permite ao agente validar os argumentos antes de chamar e validar o resultado depois."
verificacao: "Descreva, em duas frases, o que um contrato de ferramenta MCP contém e por que isso é mais seguro do que uma chamada de função sem documentação."
o_que_testar: "Tab percorre os campos de argumento e o botão de chamada; aria-live anuncia o resultado; os rótulos de campo têm label associado."
fontes:
  - url: "https://modelcontextprotocol.io/introduction"
    titulo: "MCP — Introduction (documentação oficial)"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://www.anthropic.com/engineering/building-effective-agents"
    titulo: "Building effective agents — Anthropic Engineering"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md — seção First-class tools"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 06 · MCP: ferramenta como contrato

## O problema que o MCP resolve

Antes do MCP, cada modelo de linguagem tinha sua própria convenção para chamar ferramentas: formato de JSON diferente, nomes de campos diferentes, sem garantia de tipos.

O resultado: a mesma ferramenta precisava ser adaptada para cada modelo. E o agente não tinha como descobrir, em tempo de execução, o que a ferramenta fazia.

O **Model Context Protocol (MCP)** padroniza a interface entre o agente (cliente) e as ferramentas (servidor):

1. O agente pede a lista de ferramentas disponíveis.
2. O servidor retorna os contratos: nome, descrição, argumentos com tipos, retorno.
3. O agente chama a ferramenta com argumentos válidos segundo o contrato.
4. O servidor valida, executa e retorna o resultado no formato esperado.

---

## O que é um contrato de ferramenta

```json
{
  "name": "mover_arquivo",
  "description": "Move um arquivo de origem para destino. Falha se o destino já existir.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "origem": { "type": "string", "description": "Caminho absoluto do arquivo a mover." },
      "destino": { "type": "string", "description": "Caminho absoluto de destino." }
    },
    "required": ["origem", "destino"]
  }
}
```

O contrato diz:
- **Nome** — como o agente chama a ferramenta.
- **Descrição** — o que ela faz e quais são as condições de falha.
- **Argumentos** — tipos, nomes e quais são obrigatórios.
- **Efeito** — o que muda no mundo (implícito na descrição; o agente não deve chamar sem ler).

---

## Arquitetura cliente-servidor

```
Agente (cliente MCP)
  │
  ├── tools/list → [lista de contratos]
  │
  └── tools/call → {name: "mover_arquivo", arguments: {origem: "/a", destino: "/b"}}
                        │
                   Servidor MCP (executa)
                        │
                   resultado: {moved: true}  ou  erro: {code: "DEST_EXISTS"}
```

O servidor **valida os argumentos antes de executar**. Se o argumento está errado, o erro chega ao agente antes de qualquer efeito no sistema.

---

## Ferramenta como primeira classe

O SKILL.md do harness tem uma regra: "A capability that a person or an agent uses more than once ships as a tool, not a loose script: a `tool.toml` manifest, install and launcher, local human UI, deterministic CLI, API or MCP for agents, health check, metrics and real-use evidence."

Isso significa: se o agente precisa chamar algo mais de uma vez, esse algo vira uma ferramenta com contrato, não um script sem interface. A diferença é rastreabilidade, validação e substituição — você pode trocar a implementação da ferramenta sem mudar o agente, desde que o contrato se mantenha.

---

## Demonstração interativa

<div class="demo-lição" id="demo-mcp">
  <p class="demo-desc">Simule uma chamada MCP. Preencha os argumentos e observe o que o servidor valida antes de executar.</p>

  <div class="demo-mcp-layout">
    <div class="mcp-contrato" aria-label="Contrato da ferramenta">
      <h3>Contrato</h3>
      <pre><code class="mcp-schema">mover_arquivo(origem: string!, destino: string!)
Efeito: move o arquivo. Falha se destino existir.</code></pre>
    </div>

    <div class="mcp-chamada" aria-label="Chamada">
      <h3>Chamada</h3>
      <div class="mcp-campo">
        <label for="arg-origem">origem</label>
        <input type="text" id="arg-origem" value="/Downloads/relatorio.pdf" autocomplete="off">
      </div>
      <div class="mcp-campo">
        <label for="arg-destino">destino</label>
        <input type="text" id="arg-destino" value="/Documentos/2026/11/relatorio.pdf" autocomplete="off">
      </div>
      <button type="button" id="btn-chamar" class="botao-demo">Chamar ferramenta</button>
    </div>

    <div class="mcp-resultado" aria-label="Resultado do servidor">
      <h3>Resposta</h3>
      <pre id="mcp-resposta" aria-live="polite" aria-atomic="true">—</pre>
    </div>
  </div>
</div>

<script>
(function() {
  const btn = document.getElementById("btn-chamar");
  const resposta = document.getElementById("mcp-resposta");

  btn.addEventListener("click", function() {
    const origem = document.getElementById("arg-origem").value.trim();
    const destino = document.getElementById("arg-destino").value.trim();

    if (!origem) {
      resposta.textContent = 'erro: {"code": "VALIDATION_ERROR", "field": "origem", "message": "campo obrigatório ausente"}';
      return;
    }
    if (!destino) {
      resposta.textContent = 'erro: {"code": "VALIDATION_ERROR", "field": "destino", "message": "campo obrigatório ausente"}';
      return;
    }
    if (destino === origem) {
      resposta.textContent = 'erro: {"code": "SAME_PATH", "message": "origem e destino são o mesmo caminho"}';
      return;
    }
    if (destino.includes("existe")) {
      resposta.textContent = 'erro: {"code": "DEST_EXISTS", "message": "o destino já existe; use force=true para sobrescrever"}';
      return;
    }
    resposta.textContent = '{\n  "moved": true,\n  "origem": "' + origem + '",\n  "destino": "' + destino + '"\n}';
  });
})();
</script>

---

## Exercício

Você tem um agente que precisa deletar arquivos. O contrato da ferramenta `deletar_arquivo` não menciona se a deleção é permanente ou vai para a lixeira.

O que o agente deve fazer antes de chamar a ferramenta?

<details>
<summary>Resposta</summary>

O agente deve verificar o contrato completo da ferramenta antes de qualquer chamada com efeito irreversível.

Se o contrato não especifica se a deleção é permanente ou vai para lixeira, o agente deve:
1. Tratar como permanente (princípio do menor privilégio: assumir o efeito mais drástico).
2. Exigir confirmação explícita do operador antes de chamar, se houver um mecanismo para isso.
3. Se não houver mecanismo de confirmação, registrar no log que a chamada vai acontecer e por quê, antes de chamar.

O contrato ambíguo é um defeito da ferramenta, não do agente — mas o agente é responsável pelo efeito que produz.

</details>

---

## Fontes

- Anthropic, "Model Context Protocol — Introduction". <https://modelcontextprotocol.io/introduction>. Acesso: 2026-12-01. Lida: sim.
- Anthropic Engineering, "Building effective agents". <https://www.anthropic.com/engineering/building-effective-agents>. Acesso: 2026-12-01. Lida: sim.
- Lucas Doreac, SKILL.md — seção "First-class tools". <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
