# Lição 09 · Um mais um passa adiante

![Três quadros de um ábaco: duas fichas na casa da direita viram uma ficha, que passa para a casa da esquerda.](img/09.webp)

Some 7 + 5 no papel. Você escreve 2 e "vai um" para a casa das dezenas. O computador faz o mesmo, só que o "vai um" aparece mais cedo, porque cada casa só aceita `0` ou `1`.

## Some dois bits

| Primeiro | Segundo | Fica nesta casa | Vai para a próxima |
|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

A última linha é a que interessa. Um mais um dá dois, e dois não cabe em uma casa. Então fica `0` aqui e vai `1` para a casa da esquerda. O resultado é `10`, que em binário vale dois.

## Compare com as regras da lição anterior

Olhe a coluna "fica nesta casa": ela vale `1` quando as entradas são diferentes. É o **OU exclusivo**.

Olhe a coluna "vai para a próxima": ela vale `1` só quando as duas entradas valem `1`. É o **E**.

Duas portas lógicas, lado a lado, somam dois bits. Esse circuito chama-se **meio-somador**.

## Por que "meio"?

Porque ele não recebe o "vai um" que vem da casa anterior. Para somar números maiores, usa-se o **somador completo**, que aceita três entradas: os dois bits e o que veio da casa ao lado. Enfileirando somadores completos, soma-se um número de muitos bits.

## Onde você encontra isso

Placas usadas em inteligência artificial fazem enorme quantidade de multiplicações e somas ao mesmo tempo. A conta de cada uma é simples. O que pesa é a quantidade, a energia gasta e o tempo para levar os números de um lado a outro.

## Experimente

1. Some `01` + `01`, casa por casa, da direita para a esquerda.
2. Por que o meio-somador precisa de duas saídas?

<details>
<summary>Ver resposta</summary>

1. Na casa da direita, 1 + 1 deixa `0` e vai `1`. Na da esquerda, 0 + 0 mais o `1` que veio dá `1`. Resultado: `10`, que é dois.
2. Uma diz o que fica na casa; a outra diz o que passa para a próxima.

</details>

## Guarde isto

Somar bits usa duas regras: OU exclusivo para o que fica e E para o que vai adiante.

## Próxima lição

[Lição 10 · Uma instrução por vez](10-uma-instrucao-por-vez.html)

## Fontes

- [Nand2Tetris, Projeto 1: portas lógicas](https://www.nand2tetris.org/project01). Acesso em 07/12/2026.

## Verificação na prática

Some duas colunas de um bit para os quatro pares possíveis. Registre o resultado e o transporte, isto é, o valor que passa para a próxima coluna separadamente. Confira que 1 mais 1 produz 10 em binário e explique qual coluna recebe o 1.
