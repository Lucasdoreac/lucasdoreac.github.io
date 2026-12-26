# Lição 05 · Letras viram bytes

![As letras A e ã recortadas em papel. Abaixo do A há um bloco; abaixo do ã há dois.](img/05.webp)

Você já abriu um texto e viu `Ã£` no lugar de `ã`? O texto não foi destruído. Ele foi lido com a regra errada. Para entender, siga dois passos.

## Passo 1: cada letra ganha um número

Uma lista mundial chamada **Unicode** dá um número a cada letra, sinal e emoji. Esse número chama-se **ponto de código**.

- `A` é o número 65.
- `ã` é o número 227.

## Passo 2: o número vira bytes

Falta decidir como guardar esse número em bytes. A regra mais usada hoje chama-se **UTF-8**. Ela gasta de 1 a 4 bytes por ponto de código:

| Letra | Quantos bytes em UTF-8 | Os bytes |
|---|---:|---|
| `A` | 1 | `01000001` |
| `ã` | 2 | `11000011` `10100011` |

As letras sem acento do inglês usam 1 byte. As letras acentuadas do português usam 2. Muitos emojis usam 4 ou mais, porque alguns são montados com vários pontos de código.

## Por que o inglês ocupa menos?

Não é porque a língua seja mais simples. A tabela que deu origem a essas regras foi criada nos Estados Unidos, nos anos 1960, com as letras do inglês. O UTF-8 manteve essas letras em 1 byte para continuar abrindo os arquivos antigos. Português, árabe, hindi e chinês entraram depois e usam 2 ou 3 bytes na maioria das suas letras próprias. Uma escolha técnica também guarda a história de quem a fez.

## De onde vem o `Ã£`

Os dois bytes do `ã` são uma coisa só em UTF-8. Um programa que usa uma regra antiga, de um byte por letra, lê dois símbolos separados: `Ã` e `£`. Os bytes estão intactos. Basta abrir com a regra certa.

## Onde você encontra isso

Modelos de linguagem, como os que respondem em um bate-papo, não leem letras como nós. O texto é cortado em pedaços chamados *tokens*, e cada pedaço vira um número. Os cortes dependem do modelo. Um estudo de 2023 mediu o efeito: a mesma mensagem, traduzida para outras línguas, pode precisar de muito mais *tokens*; no pior caso medido, a diferença chegou a 15 vezes. Como alguns serviços cobram por *token*, a língua muda o preço.

## Experimente

1. Quantos bytes a palavra `pão` ocupa em UTF-8?
2. Um campo aceita até 10 bytes. Dez letras sempre cabem?

<details>
<summary>Ver resposta</summary>

1. 4 bytes: `p` usa 1, `ã` usa 2 e `o` usa 1.
2. Não. Se houver letras acentuadas, algumas usam 2 bytes e o limite acaba antes.

</details>

## Guarde isto

O Unicode dá um número a cada letra. O UTF-8 transforma esse número em bytes. Quem lê precisa usar a mesma regra de quem gravou.

## Próxima lição

[Lição 06 · Um apelido para quatro bits](06-um-apelido-para-quatro.html)

## Fontes

- [RFC 3629, definição do UTF-8](https://www.rfc-editor.org/rfc/rfc3629). Acesso em 20/12/2026.
- [Petrov e outros, estudo sobre *tokens* e desigualdade entre línguas](https://arxiv.org/abs/2305.15425). Acesso em 20/12/2026.
- [Unicode, perguntas sobre UTF-8, UTF-16 e UTF-32](https://unicode.org/faq/utf_bom.html). Acesso em 07/12/2026.

## Verificação na prática

Em um editor de texto simples, salve um arquivo com a letra A e outro com á, ambos em UTF-8, sem quebra final. Compare o tamanho em bytes. Se não encontrar 1 e 2, procure uma quebra de linha ou bytes extras que alguns editores inserem no início do arquivo para indicar a codificação.
