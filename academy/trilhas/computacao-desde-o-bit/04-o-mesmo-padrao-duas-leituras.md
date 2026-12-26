# Lição 04 · O mesmo padrão, duas leituras

![Uma fila de oito lâmpadas, com a segunda e a oitava acesas, leva a uma calculadora que mostra 65 e a uma página que mostra a letra A.](img/04.webp)

Alguém lhe entrega esta fila de oito bits: `01000001`. É um número? Uma letra? Um pedaço de foto?

Só pela fila, não dá para saber.

## Leia de dois jeitos

**Como número.** Com oito posições, os pesos são 128, 64, 32, 16, 8, 4, 2 e 1. Há `1` no 64 e no 1. A soma é 65.

**Como letra.** Existe uma tabela, usada no mundo todo, que liga números a letras. Nela, o 65 é o `A` maiúsculo.

A fila não mudou. Mudou a pergunta que o programa fez a ela.

## O grupo de oito tem nome

Oito bits juntos formam um **byte** (lê-se "baite"). Com oito posições existem 256 padrões, de `00000000` a `11111111`.

O byte é a medida mais comum de arquivos e memória. Bit e byte têm nomes parecidos, mas um byte são oito bits.

## Como o programa sabe qual leitura usar?

Alguém avisa. O aviso pode estar no final do nome do arquivo, como `.txt` ou `.jpg`, em um trecho no começo do arquivo ou no próprio programa, que foi feito para abrir só um tipo. Se o aviso estiver errado, o programa lê letras onde havia foto e mostra símbolos sem sentido.

## Onde você encontra isso

A internet costuma ser vendida em mega**bits** por segundo, e os arquivos são medidos em mega**bytes**. Uma conexão de 100 megabits por segundo traz, no máximo, 12,5 megabytes por segundo, porque 100 ÷ 8 = 12,5.

Em segurança, há ataques que fazem um programa tratar um texto recebido como se fosse uma ordem. A raiz é parecida: dados lidos com a regra errada.

## Experimente

1. `01000010` é o próximo padrão depois do `A`. Que número ele vale? Que letra você espera?
2. Quantos bits há em 4 bytes?

<details>
<summary>Ver resposta</summary>

1. 64 + 2 = 66, a letra `B`.
2. 32, porque 4 × 8 = 32.

</details>

## Guarde isto

Um byte são oito bits. O mesmo byte pode ser número, letra ou parte de uma imagem, conforme a regra de leitura.

## Próxima lição

[Lição 05 · Letras viram bytes](05-letras-viram-bytes.html)

## Fontes

- [Unicode, perguntas sobre UTF-8, UTF-16 e UTF-32](https://unicode.org/faq/utf_bom.html). Acesso em 07/12/2026.

## Verificação na prática

Leia 01000001 como um número binário: o resultado é 65. ASCII é um padrão de codificação de texto, ou seja, uma regra que associa números a caracteres. Nesse padrão, 65 corresponde à letra A. Rotule duas colunas, “número” e “texto ASCII”, e registre a leitura do mesmo byte em cada uma. Explique por que os bits sozinhos não informam qual coluna usar.
