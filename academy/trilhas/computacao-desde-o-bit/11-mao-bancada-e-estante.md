# Lição 11 · Mão, bancada e estante

![Uma pessoa em uma oficina com duas peças na mão, material em uso na bancada e uma estante grande com caixas guardadas ao fundo.](img/11.webp)

Em uma oficina, o que você usa agora está na mão. O que vai usar em seguida está na bancada. O resto fica guardado na estante. O computador também separa lugares por distância e tamanho.

| Na oficina | No computador | Quanto cabe | Ao desligar |
|---|---|---|---|
| mão | **registradores**, dentro do processador | muito pouco | perde |
| bancada | **memória RAM** | bastante | perde |
| estante | **armazenamento**, como o SSD | muito mais | mantém |

Quanto mais perto do processador, mais rápido o acesso e menos espaço. Para trabalhar com um arquivo, o computador traz partes dele da estante para a bancada.

## O que acontece quando a bancada enche

Com muitos programas abertos, a RAM pode ficar cheia. O sistema então comprime dados ou leva para o armazenamento parte do que não está em uso. Quando você volta a esse programa, é preciso trazer tudo de novo. É um dos motivos de um computador ficar lento com muitas abas abertas.

## E o GHz?

GHz conta o ritmo do processador: 3 GHz são três bilhões de batidas por segundo. Isso não diz quanto trabalho é feito em cada batida nem quanto tempo se espera pelos dados. Dois processadores com o mesmo GHz podem terminar a mesma tarefa em tempos diferentes.

> **Onde a comparação para:** entre a mão e a bancada existem outras memórias, chamadas *cache*, que guardam cópias do que foi usado há pouco.

## Onde você encontra isso

Um modelo de inteligência artificial precisa caber na memória para responder depressa. Por isso tantas notícias falam de falta de memória, de chips com mais memória e de modelos "compactados" para ocupar menos espaço.

## Experimente

1. Você digita um texto, não salva, e a energia acaba. Onde estava o texto?
2. Um amigo diz que o computador dele é mais rápido porque tem mais espaço de SSD. O que você responde?

<details>
<summary>Ver resposta</summary>

1. Na RAM, que perde os dados sem energia. Alguns programas salvam cópias sozinhos no armazenamento.
2. Mais espaço na estante não deixa, por si só, o trabalho mais rápido. Contam o processador, a RAM, a velocidade do SSD e a tarefa.

</details>

## Guarde isto

Registrador é a mão, RAM é a bancada e armazenamento é a estante. Só a estante mantém o conteúdo sem energia.

## Próxima lição

[Lição 12 · Receita e panelas no fogo](12-receita-e-panelas-no-fogo.html)

## Fontes

- [Nand2Tetris, visão do curso](https://www.nand2tetris.org/copy-of-cool-stuff). Acesso em 07/12/2026.
- [Intel, manuais de arquitetura](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html). Acesso em 07/12/2026.

## Verificação na prática

Crie a pasta treino e salve notas-v1.txt com a palavra inicial. Faça uma cópia chamada notas-v2.txt e acrescente revisado. Guarde a primeira versão em outra pasta e restaure-a como restaurado.txt. Abra os três arquivos: somente v2 deve conter revisado. Isso testa restauração local. Numa pasta sincronizada, o serviço replica alterações entre locais, inclusive exclusões; para avaliar um backup, uma cópia destinada à recuperação, verifique também se ela continua acessível quando a origem está indisponível.
