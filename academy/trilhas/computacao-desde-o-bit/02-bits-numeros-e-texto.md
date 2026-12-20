---
titulo: "Bits representam números e texto"
numero: "02"
slug: "02-bits-numeros-e-texto"
objetivo: "Converter números pequenos entre decimal, binário e hexadecimal e explicar como bytes representam texto sob uma codificação."
pre_requisitos:
  - "Lição 01 · Do estado ao bit"
rf:
  - "Ler pesos posicionais em binário e converter um número pequeno para decimal."
  - "Agrupar quatro bits para obter um dígito hexadecimal."
  - "Distinguir byte, caractere, ponto de código e sequência de bytes."
  - "Usar prefixos decimais e binários sem confundi-los."
rnf:
  - "Toda conversão mostra os pesos e as somas intermediárias."
  - "Os exemplos distinguem texto de sua codificação."
demonstracao: "Conversão anotada de 1101 para 13 e de 1101 0010 para D2, seguida de A e ã em UTF-8."
exercicio: "Converta 10110 para decimal, agrupe 1101 0010 em hexadecimal e diga quantos bytes UTF-8 os exemplos A e ã usam."
resposta_exercicio: "10110 vale 16+4+2=22. 1101 0010 é D2. A usa um byte (41); ã usa dois bytes (C3 A3)."
verificacao: "Explique por que um byte não significa, por si só, uma letra."
o_que_testar: "A resposta distingue dados, convenção de codificação, bytes e unidade decimal/binária."
fontes:
  - url: "https://physics.nist.gov/cuu/Units/binary.html"
    titulo: "NIST · Prefixos para múltiplos binários"
    data_acesso: "2026-12-07"
    lida: "sim"
  - url: "https://unicode.org/faq/utf_bom.html"
    titulo: "Unicode · UTF-8, UTF-16, UTF-32 e BOM"
    data_acesso: "2026-12-07"
    lida: "sim"
---

# Lição 02 · Bits representam números e texto

**Objetivo:** descobrir como uma sequência de bits pode representar números e texto quando adotamos uma regra de codificação.

## Binário é valor posicional

No sistema decimal, as posições valem potências de dez: `1`, `10`, `100`… O mesmo princípio funciona em binário, mas cada posição vale uma potência de dois.

Leia `10110₂` da direita para a esquerda:

| Posição | Peso | Bit | Contribuição |
|---|---:|---:|---:|
| mais à direita | 1 | 0 | 0 |
|  | 2 | 1 | 2 |
|  | 4 | 1 | 4 |
|  | 8 | 0 | 0 |
| mais à esquerda | 16 | 1 | 16 |

Some as contribuições: `16 + 4 + 2 = 22`. Portanto, `10110₂ = 22₁₀`.

Com `n` bits há `2ⁿ` padrões. Se os padrões forem interpretados como inteiros sem sinal começando em zero, eles vão de `0` a `2ⁿ − 1`. Com oito bits, são 256 padrões: de `00000000` (0) a `11111111` (255).

## Byte: um agrupamento definido

Nesta trilha, **byte** significa oito bits. É uma unidade comum para descrever armazenamento e dados. O byte não sabe se guarda um número, uma letra, uma cor ou parte de um arquivo: é a regra usada por um sistema que interpreta seus valores.

O padrão `01000001` vale 65 como inteiro binário sem sinal. Em uma codificação compatível com ASCII, a mesma sequência representa a letra `A`. Não há conflito: a sequência é a mesma; mudou a interpretação.

## Texto também precisa de uma codificação

Unicode atribui pontos de código a caracteres. UTF-8 transforma cada ponto de código em uma sequência de um a quatro bytes. Assim, não é correto supor que cada letra visual sempre ocupa um byte.

Exemplos em UTF-8:

| Texto | Ponto de código | Bytes (hexadecimal) | Bits |
|---|---|---|---|
| `A` | U+0041 | `41` | `01000001` |
| `ã` | U+00E3 | `C3 A3` | `11000011 10100011` |

O primeiro exemplo usa um byte; o segundo, dois. Um texto visível como `á` pode ainda ser representado por um caractere pré-composto ou por uma letra seguida de marca combinante. Ao estudar strings em programação, “caractere”, ponto de código e byte não são sempre a mesma contagem.

## Hexadecimal encurta sequências

Um dígito hexadecimal representa quatro bits. Os símbolos vão de `0` a `9` e depois de `A` a `F`.

Agrupe `11010010` em blocos de quatro:

```text
1101 0010
  D    2
```

Logo, `11010010₂ = D2₁₆`. Para converter cada grupo, `1101` vale `8 + 4 + 1 = 13`, que é `D`; `0010` vale `2`.

## Tamanho de dados: decimal e binário

Prefixos SI seguem potências de dez: `1 kB = 1 000 B` e `1 MB = 1 000 000 B`. Prefixos binários seguem potências de dois: `1 KiB = 1 024 B` e `1 MiB = 1 048 576 B`. Nomes e símbolos diferentes evitam ambiguidade. Um produto ou sistema pode exibir unidades de formas distintas; confira a unidade indicada antes de comparar capacidades.

## Prática guiada

1. Leia `1101₂` em decimal.
2. Qual é o hexadecimal de `1101 0010₂`?
3. Quantos bytes UTF-8 aparecem nos exemplos de `A` e `ã`?

<details>
<summary>Ver resposta e raciocínio</summary>

1. `8 + 4 + 0 + 1 = 13`.
2. `D2₁₆`: `1101` vale 13 (`D`) e `0010` vale 2.
3. `A` usa um byte (`41`); `ã` usa dois (`C3 A3`).

</details>

## Agora tente sem o exemplo

1. Converta `10110₂` para decimal, mostrando as posições.
2. Represente treze em binário com quatro bits.
3. Um arquivo tem 2 000 000 bytes. Quantos MB decimais são? Quantos MiB aproximados?
4. Por que `01000001` não é “a letra A” em toda situação?

<details>
<summary>Gabarito</summary>

1. `16 + 4 + 2 = 22`.
2. `1101`, pois `8 + 4 + 1 = 13`.
3. `2 MB`; em MiB, `2 000 000 ÷ 1 048 576 ≈ 1,91 MiB`.
4. Porque a sequência só vira texto quando uma codificação a interpreta; como número sem sinal, ela vale 65.

</details>

## Recupere de memória

Explique com um exemplo por que bit, byte, caractere e unidade de arquivo são conceitos relacionados, mas diferentes.

**Critério de domínio:** você consegue converter uma sequência curta e explicar sua interpretação sem chamar os símbolos de significado universal.

## Próxima lição

Na [lição 03](03-regras-viram-circuitos.html), vamos combinar entradas com regras lógicas e acompanhar um circuito que soma dois bits.

## Fontes

- NIST, [prefixos binários](https://physics.nist.gov/cuu/Units/binary.html). Acesso em 2026-12-07.
- Unicode, [UTF-8, UTF-16, UTF-32 e BOM](https://unicode.org/faq/utf_bom.html). Acesso em 2026-12-07.
