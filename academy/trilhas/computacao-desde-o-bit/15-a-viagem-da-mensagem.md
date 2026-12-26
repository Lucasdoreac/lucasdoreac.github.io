# Lição 15 · Projeto: a viagem da mensagem

![Um papel com as letras Aã, três blocos iguais, uma caixa de arquivo que guarda os blocos e uma tela que mostra Aã outra vez.](img/15.webp)

Você digita `Aã`, salva, desliga o computador e abre o arquivo no dia seguinte. As duas letras estão lá. O que aconteceu no caminho?

Pegue uma folha. Tente escrever a viagem em oito passos antes de continuar.

## A ida: da tecla ao arquivo

1. Cada letra tem um número no Unicode: `A` é 65 e `ã` é 227. ([Lição 05](05-letras-viram-bytes.html))
2. O UTF-8 transforma esses números em três bytes: `41`, `C3` e `A3`, em hexadecimal. ([Lição 06](06-um-apelido-para-quatro.html))
3. Cada byte são oito bits. Os três juntos: `01000001 11000011 10100011`. ([Lição 04](04-o-mesmo-padrao-duas-leituras.html))
4. O processador executa as instruções do editor, com os dados na memória RAM. ([Lição 11](11-mao-bancada-e-estante.html))
5. O processo do editor pede ao sistema operacional para gravar. O sistema confere a permissão. ([Lição 13](13-o-balcao.html))
6. Os três bytes vão para o armazenamento, que os mantém sem energia.

## A volta: do arquivo à tela

7. No dia seguinte, um novo processo pede o arquivo. O sistema confere a permissão e entrega os mesmos três bytes.
8. O programa lê os bytes com a regra UTF-8 e mostra `Aã`.

Se no passo 8 o programa usar outra regra, aparecerá `AÃ£`. O arquivo está certo; a leitura, não. Voltamos à primeira lição: quem grava e quem lê precisam do mesmo acordo.

## Sua vez

Faça a mesma viagem com a palavra `pé`. O `é` ocupa dois bytes em UTF-8: `C3 A9`. O `p` ocupa um: `70`.

Escreva:

1. quantos bytes o arquivo terá, se contiver só essa palavra;
2. os bits do byte `70`;
3. em que passo o sistema poderia recusar a gravação;
4. uma parte que você não sabe como acontece dentro da máquina.

<details>
<summary>Ver resposta possível</summary>

1. Três bytes: `70 C3 A9`. Alguns editores acrescentam uma quebra de linha no fim, o que soma mais um.
2. `7` é `0111` e `0` é `0000`: `01110000`.
3. Quando confere a permissão, no passo 5.
4. Um exemplo: em que ponto físico do SSD os bytes ficaram. Isso depende da peça e do sistema. Reconhecer o que falta saber faz parte da resposta.

</details>

## Confira o que você aprendeu

| Eu consigo… | Se ainda não, volte para |
|---|---|
| explicar por que `0` e `1` não têm significado sozinhos | [Lição 01](01-um-acordo.html) |
| ler um número pequeno em binário | [Lição 03](03-cartoes-que-somam.html) |
| dizer por que `ã` ocupa dois bytes | [Lição 05](05-letras-viram-bytes.html) |
| diferenciar programa e processo | [Lição 12](12-receita-e-panelas-no-fogo.html) |
| dizer quem confere a permissão | [Lição 13](13-o-balcao.html) |

## Onde você encontra isso

Agora abra uma das [edições diárias](../../edicoes/). Escolha uma notícia e procure nela um destes pontos: um acordo entre sistemas, um limite de memória ou uma permissão. A maior parte das notícias de tecnologia passa por pelo menos um deles.

## Guarde isto

Uma mensagem é guardada como bits, mas só volta a ser mensagem porque cada etapa segue uma regra conhecida.

## Fontes

- [Unicode, perguntas sobre UTF-8, UTF-16 e UTF-32](https://unicode.org/faq/utf_bom.html). Acesso em 07/12/2026.
- [CS Unplugged, atividade "Binary Numbers"](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 07/12/2026.

## Verificação na prática

Escreva uma mensagem fictícia curta, salve, feche e reabra o arquivo. Registre a codificação usada e compare o texto lido com o original. Troque uma letra por outra acentuada e repita: distinga mudança de conteúdo de mudança no número de bytes.
