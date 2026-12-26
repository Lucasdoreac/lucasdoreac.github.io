# Lição 12 · Receita e panelas no fogo

![Uma única receita na parede e duas panelas em fogões separados, em momentos diferentes do preparo.](img/12.webp)

A receita de arroz está em um livro. O livro, fechado, não cozinha nada. Se duas pessoas usarem a mesma receita, haverá duas panelas, cada uma em um ponto do preparo.

## Programa é a receita, processo é a panela

Um **programa** é o conjunto de instruções guardado no armazenamento.

Um **processo** é o programa em execução. Ele tem o seu próprio pedaço de memória e o seu próprio andamento.

Abrir o mesmo programa duas vezes pode criar dois processos. Um pode travar enquanto o outro continua. Alguns programas, como os navegadores, criam vários processos de propósito, para que o problema de uma página não derrube as outras.

## Quem cuida da cozinha

O **sistema operacional**, como Windows, macOS, Linux ou Android, reparte os recursos entre os processos:

- decide qual processo usa o processador a cada instante, trocando tão depressa que tudo parece acontecer junto;
- entrega a cada um a sua parte da memória;
- impede, em condições normais, que um processo mexa na memória do outro.

A parte central do sistema, que tem acesso mais amplo ao computador, chama-se **núcleo** (em inglês, *kernel*).

> **Onde a comparação para:** a separação entre processos é uma proteção, não uma garantia. Uma falha no sistema ou no processador pode abrir passagem.

## Onde você encontra isso

Notícias sobre "falha no kernel" são graves porque o núcleo tem mais poder que os programas comuns. E notícias sobre "isolar" um agente de inteligência artificial falam de colocá-lo em um processo com poucos acessos.

## Experimente

1. Você abriu o editor de texto e depois o fechou. O programa deixou de existir? E o processo?
2. Por que reiniciar um programa travado costuma ajudar?

<details>
<summary>Ver resposta</summary>

1. O programa continua guardado. O processo terminou.
2. O processo com problema termina, e um novo começa do zero, com memória limpa.

</details>

## Guarde isto

Programa é a receita guardada. Processo é a receita em andamento. O sistema operacional reparte a cozinha.

## Próxima lição

[Lição 13 · O balcão](13-o-balcao.html)

## Fontes

- [Microsoft, gerenciador de memória do Windows](https://learn.microsoft.com/en-us/windows-hardware/drivers/kernel/windows-kernel-mode-memory-manager). Acesso em 07/12/2026.
- [Microsoft, espaços virtuais de endereço](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/virtual-address-spaces). Acesso em 07/12/2026.

## Verificação na prática

Abra dois documentos fictícios no mesmo editor. Consulte o monitor de processos, ferramenta do sistema que lista os programas em execução antes e depois de abrir o segundo. Registre se surgiu outro processo. Explique por que contar janelas não basta para concluir quantos processos existem.
