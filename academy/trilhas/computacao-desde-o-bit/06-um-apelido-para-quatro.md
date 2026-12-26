# Lição 06 · Um apelido para quatro bits

![Oito quadradinhos separados em dois grupos de quatro. O primeiro grupo recebe a etiqueta D; o segundo, a etiqueta 2.](img/06.webp)

Copie este número à mão: `1101001011110000`. É fácil pular um algarismo. Agora copie este: `D2F0`. É a mesma informação, escrita de um jeito mais curto.

## Um símbolo para cada grupo de quatro

Quatro bits formam 16 padrões. Se tivermos 16 símbolos, cada grupo de quatro bits ganha o seu. Os algarismos de 0 a 9 dão dez. Para os outros seis, usamos as letras de A a F.

| Valor | 0 a 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|
| Símbolo | o próprio algarismo | A | B | C | D | E | F |

Essa escrita chama-se **hexadecimal**. "Hexa" é seis e "decimal" é dez: dezesseis símbolos.

## Faça a troca

Pegue `11010010` e separe em grupos de quatro, a partir da direita:

```text
1101   0010
 13      2
  D      2
```

O primeiro grupo vale 8 + 4 + 1 = 13, que é `D`. O segundo vale 2. Resultado: `D2`.

Um byte tem oito bits, então sempre cabe em dois símbolos.

## O computador guarda em hexadecimal?

Não. Ele continua guardando bits. O hexadecimal é um apelido para pessoas lerem e copiarem com menos erro.

## Onde você encontra isso

- Cores em páginas: `#BE5538` são três bytes, um para vermelho, um para verde e um para azul.
- Versões de um programa: códigos como `c774dd4` identificam uma alteração exata.
- Conferência de arquivos: uma longa sequência hexadecimal publicada pelo autor permite verificar se o arquivo que você baixou é o mesmo.

## Experimente

1. Escreva `1111 1111` em hexadecimal.
2. Que padrão de bits é `A3`?

<details>
<summary>Ver resposta</summary>

1. `FF`, porque cada grupo vale 15.
2. `A` vale 10, então `1010`; `3` é `0011`. Juntos: `10100011`.

</details>

## Guarde isto

Cada símbolo hexadecimal representa quatro bits. Dois símbolos representam um byte.

## Próxima lição

[Lição 07 · Duas réguas para medir arquivos](07-duas-reguas.html)

## Fontes

- [CS Unplugged, atividade "Binary Numbers"](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 07/12/2026.

## Verificação na prática

Uma interface usa valores hexadecimais, escritos com os símbolos 0 a 9 e A a F. Separe D2 em dois grupos de quatro bits. Confira se 1101 e 0010 recompõem a leitura; repita com 2D e observe o efeito da ordem.
