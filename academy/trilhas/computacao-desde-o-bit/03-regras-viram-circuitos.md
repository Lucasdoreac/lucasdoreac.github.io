---
titulo: "Regras viram circuitos"
numero: "03"
slug: "03-regras-viram-circuitos"
objetivo: "Ler operações booleanas em tabelas-verdade e explicar como duas regras de circuito produzem a soma de dois bits."
pre_requisitos:
  - "Lição 01 · Do estado ao bit"
  - "Lição 02 · Bits representam números e texto"
rf:
  - "Preencher as tabelas de NOT, AND, OR e XOR."
  - "Acompanhar as saídas de soma e transporte de um meio-somador."
  - "Separar lógica booleana de uma explicação completa do pensamento ou da IA."
rnf:
  - "Cada regra inclui todas as combinações de entradas."
  - "O circuito é identificado como modelo didático."
demonstracao: "Tabela de um meio-somador com duas entradas e duas saídas: soma e transporte."
exercicio: "Complete a saída de soma e transporte para A=1 e B=1."
resposta_exercicio: "A soma é 0 e o transporte é 1; em binário, 1+1=10."
verificacao: "Explique por que a soma e o transporte precisam de saídas separadas."
o_que_testar: "A pessoa diz que XOR produz a soma e AND produz o transporte no meio-somador, sem generalizar para toda CPU."
fontes:
  - url: "https://www.nand2tetris.org/project01"
    titulo: "Nand2Tetris · Projeto 1: portas lógicas"
    data_acesso: "2026-12-07"
    lida: "sim"
  - url: "https://www.nand2tetris.org/copy-of-cool-stuff"
    titulo: "Nand2Tetris · visão do curso e progressão de projetos"
    data_acesso: "2026-12-07"
    lida: "sim"
---

# Lição 03 · Regras viram circuitos

**Objetivo:** usar regras explícitas para transformar entradas em saídas.

## Uma tabela-verdade é uma tabela de casos

Uma tabela-verdade registra o resultado de uma operação lógica para cada combinação possível de entradas. Chamamos os valores de `0` e `1`; aqui, por convenção, eles serão interpretados como falso e verdadeiro. Em outro contexto, os bits podem significar outra coisa.

| A | NOT A |  | A | B | AND | OR | XOR |
|---:|---:|---|---:|---:|---:|---:|---:|
| 0 | 1 |  | 0 | 0 | 0 | 0 | 0 |
| 1 | 0 |  | 0 | 1 | 0 | 1 | 1 |
|  |  |  | 1 | 0 | 0 | 1 | 1 |
|  |  |  | 1 | 1 | 1 | 1 | 0 |

- **NOT** inverte um valor.
- **AND** produz 1 quando as duas entradas são 1.
- **OR** produz 1 quando pelo menos uma entrada é 1.
- **XOR** produz 1 quando as entradas são diferentes.

Essas definições são regras formais. A analogia de duas condições para acender uma lâmpada pode ajudar, mas não transforma toda decisão humana em uma porta lógica.

## Um meio-somador

Vamos somar dois bits, `A` e `B`. O resultado pode precisar de dois bits: um para a soma desta posição e outro para o transporte para a próxima posição.

| A | B | Soma | Transporte |
|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

Na coluna soma, a regra é XOR. Na coluna transporte, a regra é AND. Para `1 + 1`, a soma da coluna atual é zero, e o `1` passa para a próxima coluna: `10₂`, que vale dois.

```text
   1
+  1
----
  10
```

Esse circuito é um **meio-somador**: ele soma duas entradas sem receber transporte de uma coluna anterior. Um somador completo inclui também essa entrada adicional. A distinção importa quando os circuitos são conectados para somar números com vários bits.

## De portas a uma máquina

Uma porta recebe sinais e aplica uma regra. Compor portas cria circuitos que implementam funções maiores. O curso Nand2Tetris começa com portas NAND e constrói outras portas; mais adiante, monta somadores, memória e uma plataforma de computador. Esse caminho transforma uma abstração em componentes concretos, mas não significa que todo computador real tenha exatamente a mesma implementação.

Em software, uma expressão como `temperatura > limite` também pode produzir um valor verdadeiro ou falso. O código pode usar esse valor para escolher um caminho. Isso é uma conexão útil com a lógica, mas um programa completo contém muitas camadas, dados e operações; não é adequado dizer que cada decisão de uma IA equivale a uma porta AND.

## Prática guiada

Para `A=1` e `B=1`:

1. A entrada de soma é XOR. Qual é a saída?
2. A entrada de transporte é AND. Qual é a saída?
3. Escreva o resultado em binário.

<details>
<summary>Ver resposta e raciocínio</summary>

1. XOR(1,1) = 0, pois as entradas são iguais.
2. AND(1,1) = 1, pois ambas são 1.
3. `10₂`, que vale dois.

</details>

## Agora tente sem o exemplo

1. Preencha soma e transporte para `A=0`, `B=1`.
2. Qual operação da tabela retorna 1 para `1,0` e `0` para `1,1`?
3. Por que um meio-somador precisa de duas saídas?

<details>
<summary>Gabarito</summary>

1. Soma `1`, transporte `0`.
2. XOR.
3. Porque o resultado pode ter uma parte nesta posição e um transporte para a próxima, como em `1+1=10₂`.

</details>

## Recupere de memória

Sem consultar a tabela, explique a diferença entre AND e XOR e use `1,1` para testar sua explicação.

**Critério de domínio:** você consegue prever as duas saídas do meio-somador e explicar por que elas não são a mesma coisa.

## Próxima lição

Na [lição 04](04-instrucao-cpu-memoria.html), vamos seguir uma instrução em uma CPU didática e ver onde entram registradores, RAM e armazenamento.

## Fontes

- Nand2Tetris, [Projeto 1: portas lógicas](https://www.nand2tetris.org/project01). Acesso em 2026-12-07.
- Nand2Tetris, [visão do curso](https://www.nand2tetris.org/copy-of-cool-stuff). Acesso em 2026-12-07.
