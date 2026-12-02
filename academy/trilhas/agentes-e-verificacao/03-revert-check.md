---
titulo: "Revert-check: o teste que morde vs. o motivo errado"
objetivo: "Entender o que torna um teste uma prova real de correção: ele precisa falhar quando o defeito volta, e pelo motivo certo."
rf:
  - "Descrever o que é um revert-check e por que ele é necessário."
  - "Distinguir 'MORDE' (falha pelo defeito) de 'falha pelo motivo errado' (ImportError, NameError)."
  - "Identificar um contraexemplo: teste que passa com o defeito de volta."
rnf:
  - "Demonstração navegável por teclado, com foco visível."
  - "Contraste AA em modo claro e escuro."
  - "prefers-reduced-motion: a troca de estado é instantânea, sem transição."
  - "aria-live anuncia o resultado do teste ao trocar de estado."
demonstracao: "Três botões: (1) código com a correção — teste passa; (2) correção desfeita — teste cai pelo defeito (MORDE); (3) contraexemplo — teste cai por ImportError, não pelo defeito."
exercicio: "O teste abaixo cai quando o defeito volta. Mas ele é uma prova real? Por quê?"
resposta_exercicio: "Depende do motivo da falha. Se o teste cai com AssertionError sobre a permissão do arquivo (o defeito em si), é MORDE. Se cai com ImportError porque o módulo não foi encontrado, o defeito não foi provado — a falha existiria com ou sem o defeito."
verificacao: "Descreva, em duas frases, o que distingue um teste que morde de um teste que cai pelo motivo errado."
o_que_testar: "Tab percorre os três botões de estado; Enter ou Espaço dispara a troca; aria-live anuncia o resultado do teste; a seção de código e saída são legíveis sem cor (use border/ícone, não só cor)."
fontes:
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/scripts/revert_check.py"
    titulo: "revert_check.py — script do harness"
    data_acesso: "2026-12-01"
    lida: "não lida (mencionada no SKILL.md e na página harness/)"
  - url: "https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md"
    titulo: "SKILL.md — seção Risk-adaptive engineering quality"
    data_acesso: "2026-12-01"
    lida: "sim"
  - url: "https://lucasdoreac.github.io/harness/"
    titulo: "Harness — seção Revert-check na demonstração do site"
    data_acesso: "2026-12-01"
    lida: "sim"
---

# Lição 03 · Revert-check: o teste que morde vs. o motivo errado

## O problema

Um teste pode passar e não provar nada.

Imagine: você corrige um defeito e o teste fica verde. Mas o teste estava passando antes do defeito, e continua passando depois que o defeito volta. Nesse caso, o teste não é uma prova — é ruído verde.

O **revert-check** resolve isso. Ele faz uma pergunta simples:

> "Se eu desfizer a correção, o teste cai? E ele cai pelo defeito — não por um problema de setup?"

---

## MORDE vs. motivo errado

| Resultado | O que significa |
|-----------|----------------|
| **MORDE** | O teste falha com AssertionError que aponta o defeito específico. É uma prova. |
| **Motivo errado** | O teste falha com ImportError, NameError, FileNotFoundError — uma falha que existiria com ou sem o defeito. Não é uma prova. |
| **Continua verde** | O teste não é sensível ao defeito. Precisa ser reescrito ou substituído. |

Só conta MORDE. Qualquer outra falha com a correção desfeita precisa ser investigada antes de o teste ser aceito como guarda.

---

## O defeito desta lição

O agente salva um arquivo de configuração com permissão **0644**: qualquer processo no sistema consegue ler. A correção é usar **0600**.

```python
# Versão com defeito
def salvar_config(caminho, conteudo):
    with open(caminho, "w") as f:
        f.write(conteudo)
    os.chmod(caminho, 0o644)   # ← qualquer processo lê

# Versão corrigida
def salvar_config(caminho, conteudo):
    with open(caminho, "w") as f:
        f.write(conteudo)
    os.chmod(caminho, 0o600)   # ← só o dono lê
```

---

## Demonstração interativa

<div class="demo-lição" id="demo-revert">
  <p class="demo-desc">Escolha o estado do código e observe o que o teste diz.</p>

  <div class="demo-cenarios" role="group" aria-label="Estado do código">
    <button type="button" class="botao-demo" id="btn-corrigido" aria-pressed="true">1. Com a correção</button>
    <button type="button" class="botao-demo" id="btn-desfeito" aria-pressed="false">2. Correção desfeita</button>
    <button type="button" class="botao-demo" id="btn-contra" aria-pressed="false">3. Contraexemplo</button>
  </div>

  <div class="demo-painel revert-painel">
    <div class="demo-codigo" aria-label="Código em teste">
      <h3>Código</h3>
      <pre><code id="rev-codigo"></code></pre>
    </div>
    <div class="demo-saida">
      <h3>Saída do teste</h3>
      <pre class="saida-teste" aria-live="polite" aria-atomic="true"><code id="rev-saida"></code></pre>
      <p class="veredito-rev" id="rev-veredito" data-resultado="" aria-live="polite"></p>
    </div>
  </div>
</div>

<script>
(function() {
  const estados = {
    corrigido: {
      codigo: "def salvar_config(caminho, conteudo):\n    with open(caminho, 'w') as f:\n        f.write(conteudo)\n    os.chmod(caminho, 0o600)  # correto",
      saida: "test_permissao_config ... PASSED\n\n1 passed in 0.03s",
      veredito: "PASSA",
      resultado: "passa"
    },
    desfeito: {
      codigo: "def salvar_config(caminho, conteudo):\n    with open(caminho, 'w') as f:\n        f.write(conteudo)\n    os.chmod(caminho, 0o644)  # defeito de volta",
      saida: "test_permissao_config ... FAILED\n\nAssertionError: permissão esperada 0o600, encontrada 0o644\n— o arquivo está legível para outros processos.\n\n1 failed in 0.03s",
      veredito: "MORDE — falha pelo defeito correto",
      resultado: "morde"
    },
    contra: {
      codigo: "def salvar_config(caminho, conteudo):\n    with open(caminho, 'w') as f:\n        f.write(conteudo)\n    os.chmod(caminho, 0o644)  # defeito de volta",
      saida: "test_permissao_config ... ERROR\n\nImportError: cannot import name 'os' from 'config'\n\n1 error in 0.01s",
      veredito: "MOTIVO ERRADO — falha por ImportError, não pelo defeito",
      resultado: "errado"
    }
  };

  const btns = {
    corrigido: document.getElementById("btn-corrigido"),
    desfeito: document.getElementById("btn-desfeito"),
    contra: document.getElementById("btn-contra")
  };
  const codigo = document.getElementById("rev-codigo");
  const saida = document.getElementById("rev-saida");
  const veredito = document.getElementById("rev-veredito");

  function mostrar(estado) {
    const e = estados[estado];
    codigo.textContent = e.codigo;
    saida.textContent = e.saida;
    veredito.textContent = e.veredito;
    veredito.dataset.resultado = e.resultado;
    for (const [k, btn] of Object.entries(btns)) {
      btn.setAttribute("aria-pressed", String(k === estado));
    }
  }

  for (const [k, btn] of Object.entries(btns)) {
    btn.addEventListener("click", function() { mostrar(k); });
  }

  mostrar("corrigido");
})();
</script>

---

## Exercício

O teste abaixo é executado com a correção desfeita (permissão volta para 0644) e cai. Ele é um MORDE?

```python
def test_arquivo_existe():
    salvar_config("/tmp/conf.cfg", "chave=valor")
    assert os.path.exists("/tmp/conf.cfg")
```

Resultado ao desfazer a correção: `PASSED`.

<details>
<summary>Resposta</summary>

Não é MORDE — é ainda pior: o teste **continua passando** com o defeito de volta.

O teste verifica se o arquivo existe, não se a permissão está correta. O defeito (permissão 0644) não afeta a existência do arquivo. Esse teste nunca vai morder esse defeito específico.

Para ser MORDE, o teste precisaria verificar a permissão:

```python
def test_permissao_config():
    salvar_config("/tmp/conf.cfg", "chave=valor")
    modo = oct(os.stat("/tmp/conf.cfg").st_mode)[-3:]
    assert modo == "600", f"permissão esperada 600, encontrada {modo}"
```

</details>

---

## Fontes

- Lucas Doreac, `revert_check.py` — script do harness. <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/scripts/revert_check.py>. Acesso: 2026-12-01. Lida: não lida (mencionada no SKILL.md e na página harness/).
- Lucas Doreac, SKILL.md — seção "Risk-adaptive engineering quality". <https://github.com/Lucasdoreac/personal-dev-harness/blob/main/skills/personal-dev-harness/SKILL.md>. Acesso: 2026-12-01. Lida: sim.
- Harness — seção Revert-check. <https://lucasdoreac.github.io/harness/>. Acesso: 2026-12-01. Lida: sim (HTML lido diretamente).
