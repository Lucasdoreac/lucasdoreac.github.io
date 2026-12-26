# Lição 13 · O balcão

![Uma pessoa pede uma pasta em um balcão. A atendente confere o crachá antes de buscar a pasta no arquivo atrás dela.](img/13.webp)

Em um arquivo público, você não entra na sala das pastas. Você vai ao balcão, diz o que quer e mostra um documento. Alguém confere se você pode ver aquilo e traz a pasta.

Os programas comuns também não mexem direto no disco. Eles pedem ao sistema operacional.

## Abrindo `anotacoes.txt`

1. Você clica no arquivo.
2. O programa pede ao sistema: "abra `documentos/anotacoes.txt` para leitura".
3. O sistema confere a permissão.
4. Se puder, o sistema localiza os dados no armazenamento.
5. Os bytes são entregues ao programa.
6. O programa transforma os bytes em letras e mostra na tela.

`documentos/anotacoes.txt` é o **caminho** do arquivo: o nome que diz onde ele está na organização das pastas. Ele não é um endereço físico dentro da peça do disco.

## Permissão é a regra do balcão

**Permissões** dizem quem pode ler, alterar ou executar cada arquivo. Um programa normalmente age com as permissões da pessoa que o abriu. Se você pode apagar um arquivo, o programa que você abriu talvez também possa.

Por isso vale a regra do menor acesso: dê só o que a tarefa exige. Um programa que precisa ler uma pasta não precisa poder apagar o resto.

> **Onde a comparação para:** a atendente pode desconfiar de um pedido estranho. O sistema só aplica as regras que recebeu.

## Onde você encontra isso

Muitas falhas noticiadas são de permissão: alguém consegue ler ou mudar o que não deveria. Com agentes de inteligência artificial o cuidado é o mesmo. Se o agente pode ler seus e-mails e também enviar mensagens, um texto malicioso em um e-mail pode tentar usar os dois poderes juntos.

## Experimente

1. Um aplicativo de lanterna pede acesso aos seus contatos. Que pergunta você faz?
2. Em que passo da lista um arquivo protegido é recusado?

<details>
<summary>Ver resposta</summary>

1. "Para que uma lanterna precisa dos meus contatos?" Se não houver motivo claro, recuse.
2. No passo 3, antes de os dados serem entregues.

</details>

## Guarde isto

O programa pede, o sistema confere a permissão e só depois entrega os bytes.

## Próxima lição

[Lição 14 · Dois jeitos de pedir](14-dois-jeitos-de-pedir.html)

## Fontes

- [Microsoft, gerenciador de memória do Windows](https://learn.microsoft.com/en-us/windows-hardware/drivers/kernel/windows-kernel-mode-memory-manager). Acesso em 07/12/2026.
- [Microsoft, espaços virtuais de endereço](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/virtual-address-spaces). Acesso em 07/12/2026.

## Verificação na prática

Crie uma pasta de teste e tente abrir nela um arquivo fictício que ainda não existe. Registre a mensagem, crie o arquivo e repita. O segundo acesso deve funcionar. Explique por que o primeiro resultado, por si só, não demonstra falta de permissão.
