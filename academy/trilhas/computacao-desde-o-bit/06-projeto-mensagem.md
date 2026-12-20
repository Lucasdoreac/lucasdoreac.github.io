---
titulo: "Projeto: siga uma mensagem"
numero: "06"
slug: "06-projeto-mensagem"
objetivo: "Aplicar as ideias das cinco lições anteriores para explicar como um texto pode ser representado, processado e salvo."
pre_requisitos:
  - "Lições 01 a 05 de Computação desde o bit"
rf:
  - "Rastrear um caractere da convenção de texto até bytes e bits."
  - "Explicar onde entram instruções, CPU, processo, sistema operacional e armazenamento."
  - "Identificar ao menos dois lugares em que uma convenção ou camada muda a interpretação."
  - "Avaliar a própria explicação com critérios observáveis."
rnf:
  - "Pode ser feito com papel, sem conta, instalação ou programação."
  - "A resposta-modelo mostra uma cadeia possível sem afirmar um único caminho físico universal."
demonstracao: "Rastreamento de A e ã desde o ponto de código até os bytes UTF-8, a escrita de arquivo e a leitura posterior."
exercicio: "Escreva como o texto ã pode passar de um ponto de código para bytes, bits e um arquivo que depois é lido por um processo."
resposta_exercicio: "ã é U+00E3; em UTF-8 é C3 A3, ou 11000011 10100011. Um processo solicita a escrita ao sistema operacional, que verifica acesso e encaminha dados pelo sistema de arquivos e dispositivo. A implementação física varia."
verificacao: "A pessoa consegue mostrar as transformações e indicar quais partes são regras, abstrações e implementações."
o_que_testar: "Use a rubrica de quatro critérios: representação, cálculo, camadas e limites. Cada etapa deve ser explicada com os próprios termos."
fontes:
  - url: "https://unicode.org/faq/utf_bom.html"
    titulo: "Unicode · UTF-8, UTF-16, UTF-32 e BOM"
    data_acesso: "2026-12-07"
    lida: "sim"
  - url: "https://physics.nist.gov/cuu/Units/binary.html"
    titulo: "NIST · prefixos binários"
    data_acesso: "2026-12-07"
    lida: "sim"
  - url: "https://classic.csunplugged.org/activities/binary-numbers/"
    titulo: "CS Unplugged · Binary Numbers"
    data_acesso: "2026-12-07"
    lida: "sim"
---

# Lição 06 · Projeto: siga uma mensagem

**Objetivo:** contar uma história técnica completa sem pular as convenções entre texto, bits, programa e armazenamento.

## Desafio

Explique como um processo poderia gravar a mensagem `Aã` em um arquivo e como outro processo poderia lê-la depois. Use papel e siga a ordem. Você pode consultar as lições anteriores, mas tente completar cada etapa antes de olhar a solução.

Inclua no seu desenho:

1. o caractere e seu ponto de código;
2. a codificação escolhida e os bytes resultantes;
3. os bits de cada byte;
4. um programa e uma instrução que façam parte do trabalho;
5. CPU, registrador e RAM em uma etapa de execução;
6. processo, sistema operacional, permissão, arquivo e dispositivo;
7. como os bytes voltam a aparecer como texto.

Você não precisa fingir que sabe qual circuito ou endereço físico específico um computador real usará. Marque essas partes como “depende da implementação”.

## Comece pela codificação

Usaremos UTF-8, uma codificação definida pelo padrão Unicode:

| Símbolo | Ponto de código | UTF-8 (hex) | Bits |
|---|---|---|---|
| `A` | U+0041 | `41` | `01000001` |
| `ã` | U+00E3 | `C3 A3` | `11000011 10100011` |

O ponto importante: texto, ponto de código, byte e bit são níveis relacionados, mas diferentes. `A` é representado por um byte nessa codificação; `ã` por dois. A representação depende da codificação combinada entre quem grava e quem lê.

## Trace a escrita

Uma resposta possível:

1. A aplicação mantém o texto em sua representação de memória.
2. O programa codifica os caracteres como bytes UTF-8: `41 C3 A3`.
3. A CPU executa instruções do programa. O modelo da lição 04 ajuda a entender operações, mas uma CPU real pode executá-las com otimizações e paralelismo.
4. O processo solicita ao sistema operacional que escreva os bytes em um arquivo.
5. O sistema verifica identidade e permissão e encaminha a escrita pelo sistema de arquivos.
6. O dispositivo armazena os dados conforme sua tecnologia. O caminho e os blocos físicos não são a mesma coisa.

## Trace a leitura

1. Outro processo pede ao sistema que abra o arquivo.
2. O sistema verifica o acesso e recupera os bytes.
3. A aplicação interpreta os bytes como UTF-8.
4. Os bytes `41 C3 A3` são decodificados para U+0041 e U+00E3.
5. A interface mostra `Aã`.

Se a leitura usar uma codificação diferente, o resultado pode ficar incorreto ou falhar. O arquivo continua contendo bytes; é a interpretação que mudou.

## Sua entrega

Faça um diagrama ou escreva uma explicação de 8 a 12 passos. Para cada passo, marque uma destas categorias:

- **regra:** especificação como UTF-8 ou uma operação lógica;
- **abstração:** processo, arquivo ou endereço visto pela aplicação;
- **implementação:** componente físico ou decisão específica de uma máquina;
- **observação:** resultado que você poderia verificar na tela ou no arquivo.

Depois, escolha uma afirmação de sua explicação e escreva como poderia verificá-la. Exemplo: “o arquivo tem três bytes em UTF-8” pode ser verificado lendo os bytes; “o programa está seguro” precisa de evidências diferentes e não decorre apenas da leitura bem-sucedida.

<details>
<summary>Ver uma solução possível</summary>

1. A pessoa digita `Aã` na aplicação.
2. A aplicação codifica o texto em UTF-8: `41 C3 A3`.
3. Os bytes correspondem aos bits `01000001 11000011 10100011`.
4. O processo solicita ao sistema operacional a escrita em `mensagem.txt`.
5. O sistema confere a permissão do processo.
6. A CPU executa instruções; registradores mantêm valores imediatos, e a RAM participa do trabalho em andamento.
7. O sistema de arquivos coordena a escrita para o dispositivo. A organização física varia por sistema e dispositivo.
8. Mais tarde, um processo lê os mesmos bytes.
9. A aplicação decodifica com UTF-8 e obtém os pontos de código U+0041 e U+00E3.
10. A interface apresenta `Aã`.

</details>

## Rubrica de domínio

Marque cada critério como **consegui explicar**, **preciso revisar** ou **ainda não sei**:

| Critério | Evidência na sua explicação |
|---|---|
| Representação | Distingui ponto de código, codificação, byte e bit. |
| Cálculo | Converti pelo menos um byte de hexadecimal para binário. |
| Camadas | Localizei processo, sistema operacional, CPU, memória e armazenamento. |
| Limites | Marquei pelo menos uma parte que depende da arquitetura ou implementação. |

Se marcou “preciso revisar” em representação ou cálculo, volte à [lição 02](02-bits-numeros-e-texto.html). Para lógica, retome a [lição 03](03-regras-viram-circuitos.html); para CPU e sistema operacional, retome as [lições 04](04-instrucao-cpu-memoria.html) e [05](05-sistema-operacional.html).

## Próximo caminho

Você concluiu uma introdução à representação e às camadas de um computador. Próximas trilhas podem avançar para programação, redes, segurança, engenharia de software e construção de um sistema completo. Cada uma deve declarar o que já espera que você saiba; o objetivo não é correr para ferramentas antes de entender os conceitos que elas escondem.

## Fontes

- Unicode, [UTF-8, UTF-16, UTF-32 e BOM](https://unicode.org/faq/utf_bom.html). Acesso em 2026-12-07.
- NIST, [prefixos binários](https://physics.nist.gov/cuu/Units/binary.html). Acesso em 2026-12-07.
- CS Unplugged, [Binary Numbers](https://classic.csunplugged.org/activities/binary-numbers/). Acesso em 2026-12-07.
