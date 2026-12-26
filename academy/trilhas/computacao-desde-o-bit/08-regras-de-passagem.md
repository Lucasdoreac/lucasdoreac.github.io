# Lição 08 · Regras de passagem

![Três passagens com cancela e duas alavancas cada. Com a mesma alavanca baixada, uma abre e outra continua fechada, porque as regras são diferentes.](img/08.webp)

Um portão tem duas alavancas. Quando ele abre? Depende da regra que alguém construiu.

## Quatro regras

Vamos combinar: `1` é alavanca baixada ou portão aberto; `0` é alavanca levantada ou portão fechado.

- **E**: abre só quando as duas alavancas estão baixadas.
- **OU**: abre quando pelo menos uma está baixada.
- **OU exclusivo**: abre quando exatamente uma está baixada. Com as duas, fecha.
- **NÃO**: tem uma alavanca só e faz o contrário. Baixou, fecha; levantou, abre.

Em inglês, e nos manuais, elas aparecem como AND, OR, XOR e NOT.

## Todos os casos em uma tabela

Com duas alavancas há só quatro situações. Dá para listar todas:

| Alavanca 1 | Alavanca 2 | E | OU | OU exclusivo |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 0 | 1 | 1 |
| 1 | 0 | 0 | 1 | 1 |
| 1 | 1 | 1 | 1 | 0 |

Uma lista completa como essa chama-se **tabela-verdade**. Ela responde a qualquer dúvida sobre a regra sem precisar de interpretação.

## No computador

Uma **porta lógica** é um pequeno circuito que aplica uma dessas regras a sinais elétricos. Ligando a saída de uma na entrada de outra, formam-se circuitos que comparam, escolhem e somam.

> **Onde a comparação para:** o portão mostra a regra. Ele não mostra que o circuito leva um tempo para responder nem que pode haver ruído no sinal.

## Onde você encontra isso

Regras de acesso usam a mesma lógica. "Entra com senha **e** código do celular" é mais difícil de burlar do que "entra com senha **ou** código do celular". Uma palavra trocada na regra muda quem passa.

## Experimente

1. Uma luz de escada tem um interruptor embaixo e outro em cima. Mexer em qualquer um deles muda a luz. Com qual regra isso se parece?
2. "Pode entrar quem tem convite ou está na lista." Ana tem as duas coisas. Ela entra?

<details>
<summary>Ver resposta</summary>

1. OU exclusivo: se os dois interruptores estiverem em posições diferentes, a luz acende; se estiverem iguais, apaga. A instalação também pode ser feita ao contrário.
2. Sim. No OU comum, basta uma condição, e ter as duas também vale.

</details>

## Guarde isto

Uma porta lógica transforma entradas em saída por uma regra fixa. A tabela-verdade mostra todos os casos.

## Próxima lição

[Lição 09 · Um mais um passa adiante](09-um-mais-um-passa-adiante.html)

## Fontes

- [Nand2Tetris, Projeto 1: portas lógicas](https://www.nand2tetris.org/project01). Acesso em 07/12/2026.

## Verificação na prática

Uma inscrição só pode ser confirmada quando há vaga e o cadastro foi conferido. Monte as quatro combinações possíveis e marque a decisão. Apenas uma deve permitir a confirmação. Refaça a tabela se bastar uma das condições.
