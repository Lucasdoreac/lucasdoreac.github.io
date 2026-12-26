# Lição 03 · Cartões que somam

![Quatro cartões em fila: um com oito pontos, um com quatro, um virado para baixo e um com um ponto. Os pontos visíveis somam treze.](img/03.webp)

Faça quatro cartões de papel. Desenhe 8 pontos no primeiro, 4 no segundo, 2 no terceiro e 1 no último. Deixe-os nessa ordem, da esquerda para a direita.

A regra é esta: cartão com os pontos para cima entra na soma. Cartão virado para baixo não entra.

## Mostre o número 13

| Cartão | 8 | 4 | 2 | 1 |
|---|---:|---:|---:|---:|
| Para cima? | sim | sim | não | sim |
| Escrevemos | `1` | `1` | `0` | `1` |
| Entra na soma | 8 | 4 | 0 | 1 |

8 + 4 + 1 = 13. Escrevendo `1` para cima e `0` para baixo, o 13 vira `1101`.

Esse jeito de escrever números chama-se **binário**.

## Por que 8, 4, 2 e 1?

Você já usa posições com valor. Em 352, o 3 vale trezentos, o 5 vale cinquenta e o 2 vale dois. Da direita para a esquerda, cada posição vale **dez** vezes a anterior, porque temos dez algarismos.

No binário há só dois algarismos. Cada posição vale **duas** vezes a anterior: 1, 2, 4, 8, 16 e assim por diante. O valor de uma posição é o seu **peso**.

## Cuidado com a leitura

`1101` vale treze quando combinamos ler em binário. Se alguém ler como número comum, verá mil cento e um. Os algarismos são os mesmos; mudou a regra.

## Onde você encontra isso

Limites estranhos, como 255, vêm daqui. Com oito cartões (128, 64, 32, 16, 8, 4, 2, 1), todos para cima, a soma é 255. Com oito bits lidos desse jeito, não há como escrever 256.

## Experimente

1. Com os cartões 8, 4, 2 e 1, escreva o número 6.
2. Que número é `1010`?
3. Qual é o maior número que quatro cartões mostram?

<details>
<summary>Ver resposta</summary>

1. 6 = 4 + 2, então `0110`.
2. 8 + 2 = 10.
3. 15, com todos para cima: 8 + 4 + 2 + 1.

</details>

## Guarde isto

Em binário, cada posição vale o dobro da que está à sua direita. Some os pesos onde há `1`.

## Próxima lição

[Lição 04 · O mesmo padrão, duas leituras](04-o-mesmo-padrao-duas-leituras.html)

## Fontes

- [CS Unplugged, atividade "Binary Numbers"](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 07/12/2026.

## Verificação na prática

Um equipamento indica o valor de uma leitura em quatro posições de pesos 8, 4, 2 e 1. Represente 13 e depois 6. Confira pela soma: as posições ativas devem somar exatamente a leitura.
