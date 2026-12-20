# Lição 04 · Da instrução à CPU

**Objetivo:** seguir uma operação pequena e localizar onde dados e instruções podem ficar enquanto o computador trabalha.

## Programa é uma lista de instruções interpretáveis

Um programa pode ser descrito como dados e instruções codificadas conforme uma arquitetura. Para aprender, vamos imaginar uma CPU minúscula com registradores chamados `R1`, `R2` e `R3` e uma instrução de soma:

```text
ADD R3, R1, R2
```

Leia: some os valores de `R1` e `R2` e escreva o resultado em `R3`. Se `R1=6` e `R2=7`, então `R3` passa a valer 13.

O texto `ADD R3, R1, R2` é uma notação que nós lemos. Uma CPU real recebe uma codificação de instrução definida por sua arquitetura. A documentação Intel descreve uma arquitetura real x86; ela é um exemplo, não a descrição de todas as CPUs.

## Um modelo de busca e execução

Um modelo introdutório costuma separar o trabalho em buscar uma instrução, decodificá-la e executá-la:

1. **Buscar:** obter a próxima instrução indicada pelo contador de programa.
2. **Decodificar:** descobrir qual operação e quais operandos a codificação descreve.
3. **Executar:** realizar a operação e atualizar registradores ou outros destinos.
4. **Avançar:** atualizar o contador para que a próxima instrução possa ser localizada.

No exemplo, a execução lê `R1=6` e `R2=7`, calcula `6+7` e escreve `13` em `R3`.

Esse ciclo é um modelo para aprender. CPUs modernas podem buscar e executar várias instruções em paralelo ou fora de ordem, prever caminhos, usar cache e reorganizar o trabalho preservando o comportamento definido pela arquitetura. Por isso, “um ciclo de clock por instrução” não é uma regra geral.

## Três lugares com papéis diferentes

- **Registradores** são locais pequenos de trabalho dentro do processador, usados por instruções de forma direta. O conjunto e o papel deles dependem da arquitetura.
- **RAM** guarda temporariamente instruções e dados que programas estão usando. Ela é memória volátil: normalmente, seu conteúdo não é preservado quando a energia é desligada.
- **Armazenamento** mantém dados para uso posterior, como arquivos e programas. SSD e HDD são tecnologias diferentes; velocidade, consumo, preço e durabilidade variam por modelo e tarefa.

Um programa precisa ser carregado e coordenado pelo sistema operacional. A CPU não faz uma busca universal e direta no “armário” de arquivos a cada soma. Há camadas de memória, sistemas operacionais e mecanismos de armazenamento entre a aplicação e o dispositivo físico.

## O que significa GHz

Hertz conta ciclos por segundo; GHz significa bilhões de ciclos de clock por segundo. Isso não conta diretamente instruções concluídas nem trabalho útil. Duas CPUs com frequências diferentes podem ter arquiteturas, número de núcleos, memória e limites térmicos distintos. Compare dispositivos usando a tarefa que importa e medições adequadas.

## Prática guiada

Estado inicial:

```text
R1 = 6
R2 = 7
R3 = 0
PC = 100
```

Execute `ADD R3, R1, R2` no modelo didático:

1. A instrução diz para ler quais registradores?
2. Qual resultado deve ser gravado?
3. O que o contador de programa ajuda a localizar?

<details>
<summary>Ver resposta e raciocínio</summary>

1. `R1` e `R2`.
2. `6 + 7 = 13`, então `R3=13`.
3. A posição da próxima instrução no fluxo de execução do modelo.

</details>

## Agora tente sem o exemplo

Com `R1=9`, `R2=4` e `R3=0`, siga `ADD R3, R1, R2`. Depois, explique por que o valor de GHz não basta para dizer se esta máquina é mais rápida que outra.

<details>
<summary>Gabarito</summary>

`R3=13`. GHz conta ciclos de clock; não informa sozinho quantas instruções ou quanto trabalho útil cada ciclo produz, nem a contribuição da memória, dos núcleos ou do software.

</details>

## Recupere de memória

Desenhe três caixas — registrador, RAM e armazenamento — e mova o valor 13 entre elas em uma situação inventada. Escreva o que cada local está fazendo.

**Critério de domínio:** você identifica o papel de cada camada e consegue explicar que o modelo de ciclo ajuda a raciocinar, mas simplifica a execução física.

## Próxima lição

Na [lição 05](05-sistema-operacional.html), vamos ver como o sistema operacional organiza processos, arquivos, memória e acesso.

## Fontes

- Nand2Tetris, [sobre o curso](https://www.nand2tetris.org/copy-of-cool-stuff). Acesso em 2026-12-07.
- Intel, [manuais de arquitetura](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html). Acesso em 2026-12-07.
