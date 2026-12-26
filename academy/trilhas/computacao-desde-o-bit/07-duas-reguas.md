# Lição 07 · Duas réguas para medir arquivos

![A mesma pilha de papéis é medida por duas réguas com marcas um pouco diferentes.](img/07.webp)

Você compra um disco de 512 GB. Em alguns computadores, ele aparece com cerca de 477. Faltou alguma coisa?

Provavelmente não. O fabricante e o sistema usaram réguas diferentes.

## Uma régua conta de mil em mil

É a mesma ideia de quilo e quilômetro:

- 1 kB (quilobyte) = 1.000 bytes
- 1 MB (megabyte) = 1.000 kB
- 1 GB (gigabyte) = 1.000 MB

## A outra conta de 1.024 em 1.024

O número 1.024 é o resultado de dobrar dez vezes a partir do 1. Ele combina com a forma como a memória é organizada:

- 1 KiB (kibibyte) = 1.024 bytes
- 1 MiB (mebibyte) = 1.024 KiB
- 1 GiB (gibibyte) = 1.024 MiB

O **i** no meio da sigla avisa que é a segunda régua.

## Faça a conta do disco

512 GB são 512.000.000.000 bytes. Um GiB tem 1.073.741.824 bytes. Dividindo, dá cerca de 476,8 GiB. A quantidade de bytes é a mesma.

A confusão aumenta porque alguns sistemas fazem a conta em GiB e escrevem "GB" na tela. Segundo a Apple, os iPhones faziam assim até o iOS 10; depois passaram a usar a régua do fabricante.

## Onde você encontra isso

Notícias sobre placas e centros de dados citam memória em GB, TB e PB. Cada degrau multiplica por mil. Antes de comparar dois produtos, veja se a unidade é a mesma e se o número fala de memória, de armazenamento ou de velocidade de transferência.

## Experimente

1. Um arquivo tem 3.000.000 de bytes. Quantos MB são?
2. O que é maior: 1 MB ou 1 MiB?

<details>
<summary>Ver resposta</summary>

1. 3 MB.
2. 1 MiB. Ele tem 1.048.576 bytes; 1 MB tem 1.000.000.

</details>

## Guarde isto

kB, MB e GB contam de mil em mil. KiB, MiB e GiB contam de 1.024 em 1.024. Confira a unidade antes de comparar.

## Próxima lição

[Lição 08 · Regras de passagem](08-regras-de-passagem.html)

## Fontes

- [Apple, como a capacidade de armazenamento é medida](https://support.apple.com/en-us/102119). Acesso em 20/12/2026.
- [NIST, prefixos para múltiplos binários](https://physics.nist.gov/cuu/Units/binary.html). Acesso em 07/12/2026.

## Verificação na prática

Um relatório informa 1024 bytes. Escreva a mesma quantidade em kB e KiB, indicando a unidade. Confira: 1,024 kB e 1 KiB. Repita com 2048 bytes antes de comparar dois relatórios de espaço.
