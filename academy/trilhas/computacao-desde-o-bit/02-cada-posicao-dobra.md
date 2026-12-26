# Lição 02 · Cada posição dobra

![Três grupos de quadradinhos: duas fileiras de um, quatro fileiras de dois e oito fileiras de três, todas diferentes entre si.](img/02.webp)

Um bit separa duas coisas: vazio ou cheio. E se você precisar separar quatro, como norte, sul, leste e oeste? Um bit só não basta. Coloque dois lado a lado.

## Conte as filas

Com **um** bit existem 2 padrões: `0` e `1`.

Com **dois** bits existem 4:

| Padrão | Direção que combinamos |
|---|---|
| `00` | norte |
| `01` | sul |
| `10` | leste |
| `11` | oeste |

Com **três** bits existem 8. Veja por quê: pegue os 4 padrões anteriores e ponha um `0` na frente de cada um. Depois pegue os mesmos 4 e ponha um `1` na frente. São 4 + 4.

Cada bit novo repete a lista inteira duas vezes. Por isso a quantidade **dobra**.

| Bits na fila | Padrões diferentes |
|---:|---:|
| 1 | 2 |
| 2 | 4 |
| 3 | 8 |
| 4 | 16 |
| 8 | 256 |
| 10 | 1.024 |

O jeito curto de escrever isso é 2ⁿ, lido "dois elevado a n". O **n** é o número de bits na fila. Então 2³ quer dizer 2 × 2 × 2, que dá 8.

## Onde você encontra isso

Em notícias de segurança aparece "chave de 128 bits". Com 128 posições, a quantidade de chaves possíveis é 2 multiplicado por si mesmo 128 vezes. É tanto que experimentar uma por uma deixa de ser um caminho prático. Isso não protege contra outros problemas, como alguém entregar a chave por engano.

## Experimente

1. Quantos bits você precisa para dar um padrão diferente a cada dia da semana?
2. Sobram padrões? Quantos?

<details>
<summary>Ver resposta</summary>

1. Três. Dois bits dão só 4 padrões; três dão 8, e a semana tem 7 dias.
2. Sobra 1, porque 8 − 7 = 1. Ele fica sem uso ou recebe outro sentido combinado.

</details>

## Guarde isto

Cada bit a mais dobra o número de padrões possíveis.

## Próxima lição

[Lição 03 · Cartões que somam](03-cartoes-que-somam.html)

## Fontes

- [CS Unplugged, atividade "Binary Numbers"](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 07/12/2026.

## Verificação na prática

Uma planilha deve distinguir cinco estados de um pedido. Liste todas as combinações de dois bits e depois de três. Confira se existem códigos distintos para os cinco estados e reserve os códigos sem uso.
