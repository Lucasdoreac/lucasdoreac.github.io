# Checklist antes de publicar

Checagem a rodar em todo repositório de site ou página antes de ir para o ar
(merge na `main` com GitHub Pages). Baseado nos erros encontrados em
dezembro de 2026 nos sites da conta Lucasdoreac.

## 1. Dado pessoal de terceiros

- [ ] Não há e-mail, telefone, CPF, RGM ou nome completo de terceiro
      publicado sem autorização (ficha de autoavaliação de grupo, créditos,
      tabelas de integrantes etc.).
- [ ] Se houver tabela de participantes, remover os contatos privados das
      linhas dos colegas — manter apenas o contato próprio.

## 2. Contato de exemplo esquecido

- [ ] Não restou placeholder de contato no ar: `seu@email.com`,
      `exemplo@...`, `wa.me/5561999999999`, `instagram.com/seuperfil`,
      `github.com/seu-repo`, `55DDDNUMERO` etc.
- [ ] Botões de contato (WhatsApp, e-mail) apontam para o canal real — ou
      foram removidos ou substituídos por aviso, sem inventar número.
- [ ] Falta de canal real ficou registrada em nota no repositório.

## 3. Peso da página

- [ ] Nenhum HTML acima de ~100 KB. Se passar, separar CSS, JS ou imagens
      embutidas em arquivos externos (assets/) sem mudar o conteúdo.
- [ ] Imagens embutidas em base64 dentro do HTML foram extraídas para
      arquivos quando faça sentido.

## 4. Chave exposta

- [ ] Nenhum token, chave de API, senha ou credencial no código ou no
      histórico (rodar varredura de segredos, ex. gitleaks).
- [ ] Arquivos `.env` estão no `.gitignore`.

## Script de checagem

Roda os quatro itens acima em uma cópia local do repositório:

```bash
python3 scripts/checar_antes_publicar.py CAMINHO_DO_REPO
```

O script lista arquivo, linha e tipo de achado, mas nunca imprime o valor
de e-mails, telefones ou chaves. Ele procura padrões conhecidos; não prova
que o repositório esteja livre de dados pessoais ou segredos. Confira cada
achado e faça a revisão manual acima antes da publicação. E-mails pessoais
que pertencem ao próprio autor também pedem essa confirmação contextual.
