# Lição 10 · Uma instrução por vez

![Uma pessoa segue uma receita de quatro linhas. Um marcador aponta a segunda linha enquanto dois potes são despejados em um terceiro.](img/10.webp)

Siga uma receita marcando a linha com o dedo. Você lê a linha, entende o que ela pede, faz e passa o dedo para a próxima. O **processador**, também chamado de CPU, trabalha de modo parecido.

## Uma instrução pequena

Imagine um processador com três potes numerados. Cada pote guarda um número. O nome verdadeiro desses potes é **registrador**.

```text
Pote 1 = 6
Pote 2 = 7
Pote 3 = 0
```

A instrução diz: "some o pote 1 com o pote 2 e guarde no pote 3". Em uma notação comum entre programadores, ela fica assim:

```text
ADD R3, R1, R2
```

Depois dela, o pote 3 vale 13.

## Quatro passos

1. **Buscar:** pegar a instrução que o marcador aponta.
2. **Entender:** descobrir a operação e quais potes ela usa.
3. **Fazer:** somar e guardar o resultado.
4. **Avançar:** mover o marcador para a próxima instrução.

O marcador chama-se **contador de programa**. Algumas instruções mudam o marcador de lugar. É assim que um programa repete um trecho ou escolhe entre dois caminhos.

> **Onde a comparação para:** processadores atuais adiantam instruções, fazem várias ao mesmo tempo e tentam prever o próximo passo. Para o programa, o resultado precisa ser o mesmo que seguir a ordem combinada.

## Onde você encontra isso

Cada família de processadores entende o seu próprio conjunto de instruções. Por isso uma notícia pode dizer que um programa "agora roda em chips ARM": ele foi preparado para outro conjunto.

## Experimente

Os potes começam com 1 = 9, 2 = 4 e 3 = 0. Siga estas duas instruções:

```text
ADD R3, R1, R2
ADD R1, R3, R2
```

Quanto vale cada pote no final?

<details>
<summary>Ver resposta</summary>

Depois da primeira, o pote 3 vale 13. Depois da segunda, o pote 1 vale 13 + 4 = 17. No final: pote 1 = 17, pote 2 = 4 e pote 3 = 13.

</details>

## Guarde isto

O processador busca, entende, faz e avança. Um programa é uma sequência de instruções desse tipo.

## Próxima lição

[Lição 11 · Mão, bancada e estante](11-mao-bancada-e-estante.html)

## Fontes

- [Nand2Tetris, visão do curso](https://www.nand2tetris.org/copy-of-cool-stuff). Acesso em 07/12/2026.
- [Intel, manuais de arquitetura](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html). Acesso em 07/12/2026.

## Verificação na prática

Registre o valor inicial 2 e as instruções somar 3 e dobrar. Anote cada resultado intermediário. Confira o resultado 10 e repita em ordem inversa: a diferença deve aparecer já na primeira instrução.
