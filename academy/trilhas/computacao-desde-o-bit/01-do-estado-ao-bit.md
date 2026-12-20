---
titulo: "Do estado ao bit"
numero: "01"
slug: "01-do-estado-ao-bit"
objetivo: "Explicar bit como uma forma de distinguir duas possibilidades e contar os padrões que alguns bits podem formar."
rf:
  - "Distinguir o símbolo 0/1 do objeto físico que pode representá-lo."
  - "Calcular quantas sequências diferentes cabem em um conjunto pequeno de bits."
  - "Reconhecer que uma sequência de bits só ganha significado quando uma convenção a interpreta."
rnf:
  - "Não exige conhecimento de programação ou eletrônica."
  - "O exemplo pode ser feito com cartões ou objetos, sem tela."
demonstracao: "Atividade de cartões com valores 1, 2, 4 e 8 para representar quantidades de 0 a 15."
exercicio: "Com quatro posições binárias, quantas sequências existem? Qual padrão representa treze se as posições valem 8, 4, 2 e 1?"
resposta_exercicio: "Há 2⁴ = 16 padrões. Treze é 8 + 4 + 1, então o padrão é 1101."
verificacao: "Explique por que 101 não significa automaticamente o número cinco."
o_que_testar: "A pessoa explica os pesos das posições e afirma que a interpretação depende da convenção usada."
fontes:
  - url: "https://classic.csunplugged.org/activities/binary-numbers/"
    titulo: "CS Unplugged · Binary Numbers"
    data_acesso: "2026-12-07"
    lida: "sim"
  - url: "https://www.nand2tetris.org/copy-of-cool-stuff"
    titulo: "Nand2Tetris · sobre o curso e seus projetos"
    data_acesso: "2026-12-07"
    lida: "sim"
---

# Lição 01 · Do estado ao bit

**Objetivo:** entender como uma distinção entre duas possibilidades pode ser representada e combinada.

## Comece com uma pergunta

Uma caixa está vazia ou ocupada. Como você anotaria essa diferença para outra pessoa?

Você pode escolher `0` para vazia e `1` para ocupada. Outra pessoa poderia inverter os símbolos. O que importa é combinar a regra antes de trocar a anotação. Os símbolos são um acordo; a situação que eles descrevem é outra coisa.

## O que é um bit

**Bit** vem de *binary digit*, ou dígito binário. É uma unidade de informação que distingue duas possibilidades. Escrevemos essas possibilidades com os símbolos `0` e `1`.

Em um circuito, a distinção pode ser implementada com faixas de tensão elétrica. Em outro dispositivo, pode ser uma carga, uma orientação magnética ou uma propriedade óptica. O símbolo lógico `1` não significa sempre “tensão alta”, e `0` não significa sempre “tensão zero”: a implementação define como os estados são reconhecidos.

Também não há um significado universal de “falso” para `0` ou “verdadeiro” para `1`. Um programa ou circuito pode adotar essa interpretação em um contexto específico; em outro, os mesmos bits podem representar parte de um número, uma cor ou texto.

> **Onde a analogia para:** o cartão com a face para cima não é um transistor. Ele ajuda a contar estados, mas não mostra a física, a tolerância a ruído ou a forma como um circuito reconhece sinais.

## Combine bits

Com uma posição há dois padrões: `0` e `1`.

Com duas posições, cada uma pode ter dois valores. Liste-os:

| Primeira posição | Segunda posição | Padrão |
|---:|---:|---:|
| 0 | 0 | `00` |
| 0 | 1 | `01` |
| 1 | 0 | `10` |
| 1 | 1 | `11` |

São quatro padrões. Para `n` posições independentes, o número de padrões é `2ⁿ`: cada posição dobra as possibilidades. Portanto, três bits formam `2³ = 8` padrões; quatro formam `2⁴ = 16`.

Isso conta padrões, não significados. `10` pode ser o número dois em binário, dois estados de sensores, ou o código escolhido para uma categoria. A tabela ou o programa que interpreta a sequência fornece o significado.

## Atividade: cartões 1, 2, 4 e 8

Escreva os valores `1`, `2`, `4` e `8` em quatro cartões. Vire para cima um cartão quando quiser incluir seu valor na soma.

Para representar treze, vire os cartões `8`, `4` e `1`:

```text
Cartão:   8  4  2  1
Ligado:   1  1  0  1
Soma:     8 + 4 + 0 + 1 = 13
```

O padrão é `1101`. Cada posição tem um peso combinado previamente. Da direita para a esquerda, os pesos são potências de dois: `1`, `2`, `4`, `8`.

## Prática guiada

1. Com três cartões `4`, `2`, `1`, represente seis.
2. Leia `101` usando esses pesos.
3. Quantos padrões diferentes quatro cartões podem mostrar?

<details>
<summary>Ver resposta e raciocínio</summary>

1. Seis é `4 + 2`, então `110`.
2. `101` vale `4 + 0 + 1 = 5` **nesta convenção**.
3. São `2⁴ = 16` padrões.

</details>

## Agora tente sem o exemplo

Com quatro posições de pesos `8`, `4`, `2`, `1`:

1. Quantos padrões podem ser formados?
2. Qual padrão representa treze?
3. Se eu mostrar `101`, o que você precisa saber para interpretá-lo?

<details>
<summary>Gabarito</summary>

1. Dezesseis padrões.
2. `1101`, pois `8 + 4 + 1 = 13`.
3. A regra de interpretação: os pesos e a ordem das posições, por exemplo. Sem isso, `101` é apenas uma sequência de três bits.

</details>

## Recupere de memória

Feche a explicação e responda: o que o bit registra, o que os símbolos `0` e `1` significam, e o que ainda falta para uma sequência representar um número?

**Critério de domínio:** você consegue dar um exemplo de dois significados diferentes para a mesma sequência e explicar a convenção de cada um.

## Próxima lição

Na [lição 02](02-bits-numeros-e-texto.html), vamos combinar bits para representar números e texto e separar byte, caractere e unidade de armazenamento.

## Fontes

- CS Unplugged, [Binary Numbers](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 2026-12-07.
- Nand2Tetris, [sobre o curso](https://www.nand2tetris.org/copy-of-cool-stuff). Acesso em 2026-12-07.
