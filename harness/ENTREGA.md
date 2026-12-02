# Entrega: página 3, Harness (`/harness/`)

Branch `redesenho-20261201`. Nada foi commitado nem enviado. Só a pasta `harness/` foi criada; nenhum arquivo fora dela foi alterado (o `index.html`, `site.css`, `site.js`, `PLANO.md` e `sober/` que já aparecem no `git status` não são meus).

## Arquivos

- `index.html`: página, com `<title>`, `description`, Open Graph (imagem 1200×630), favicon SVG, `color-scheme`, Speculation Rules para `/` e `/sober/*`.
- `harness.css`: tokens com `light-dark()` e reserva por media query, container queries, `@view-transition { navigation: auto; }` só com movimento permitido, `<dialog>` com `closedby="any"`.
- `harness.js`: gate, revert-check e mapa das guardas. Sem dependência.
- `favicon.svg`, `og.svg` e `og.png` (o PNG foi gerado do SVG pelo Chrome headless, 1200×630).
- `capturas/`: as capturas listadas abaixo.

## O que foi feito

Identidade: terminal e trilho de trem. Trilhos e dormentes no topo. Cor de sinal (vermelho, âmbar, verde) só onde marca estado. O gate é sempre escuro, como terminal, nos dois temas. Texto em Atkinson Hyperlegible; o log usa fonte de sistema monoespaçada (é o assunto da página).

1. **Gate rodando.** Oito linhas de log, no formato que um gate imprimiria, com um defeito real (arquivo de configuração com permissão 0644). Controles: "Avançar um passo", "Seguir sozinho" (`aria-pressed`), "Começar de novo" e "Mostrar o defeito", que abre um `<dialog>` com o diff do defeito. O trilho de seis estações e o sinal no topo acompanham o passo.
   - Com movimento reduzido, o gate não anda sozinho; a pessoa avança com o botão. Verificado com uma cópia de teste em `/tmp`: com movimento normal, o autoplay chega a "barrado" em 8 s.
   - Os dados são fictícios e a página diz isso.
2. **Revert-check.** Três estados em botões: com a correção (passa), correção desfeita (falha na asserção, marcado MORDE) e contraexemplo (falha por `NameError`, marcado MOTIVO ERRADO). Cada estado mostra o código, a saída do teste e o veredito. O texto segue a regra do AGENTS: só MORDE conta.
3. **Mapa das guardas.** Seis classes de falha à esquerda, quatro guardas à direita, ligadas por SVG. Clicar num nó destaca as ligações e mostra o detalhe em `aria-live`. Em tela estreita (até 40 rem) as ligações somem e a lista fica em uma coluna.
4. **Números de hoje, 1 de dezembro de 2026.** Medidos no GitHub (`personal-dev-harness`, UTC): 14 PRs criadas hoje, 10 mescladas hoje (uma delas criada em 30/11), 6 abertas agora (5 de hoje e 1 de 30/11). Escritos à mão no HTML, com a data no título.

Acessibilidade: foco visível em amarelo-âmbar, todos os controles são `button`, contraste estimado pelos valores dos tokens, não medido com ferramenta (âmbar, vermelho e verde em tema claro sobre o papel ficam, pela estimativa, perto de 4,5:1 ou acima). Medir antes de publicar. Diálogo nativo: foco, Esc e fechar por fora vêm do navegador.

## O que ficou de fora, e por quê

- **Log real anonimizado.** O plano pede o gate "reproduzido de um log real anonimizado". Não li um log real: o roteiro segue o fluxo descrito no plano e usa dados fictícios. Falta anonimizar um log de gate de verdade e trocar o roteiro. Dono: Lucas, ou eu com acesso a um log que ele indique.
- **Revisões que barraram.** O plano pede esse número junto aos números do dia. Não há contagem medida; a página diz isso no texto. Para medir, é preciso um contador no ledger do harness.
- **Grafo com força.** O mapa é duas colunas com ligações, não um grafo físico com nós arrastáveis. Foi uma escolha para manter a leitura estável em 600 px.
- **Scroll-driven animation.** Não usei. Nenhuma parte da página precisa de progresso por rolagem para explicar algo; o plano manda usar só onde explica.
- **Revert-check sobre código real.** O exemplo `arquivo_seguro` é ilustrativo, não um trecho do repositório.
- **Atualização do catálogo modern-web-guidance.** Usei a versão `2026_11_10-47b4c80e`. O comando avisou que existe `2026_11_26-0b45137d`. Não atualizei o resumo em `conhecimento-externo` porque ele fica fora da pasta `harness/`.
- **Commit e push.** Não feitos, como pedido.

## Guias consultados (modern-web-guidance)

- `cross-document-transitions`: `@view-transition { navigation: auto; }` dentro de `prefers-reduced-motion: no-preference`. Usado.
- `dialog` e `light-dismiss-a-dialog`: `showModal()` e `closedby="any"` (o guia diz que `closedby` é progressive enhancement; Esc já fecha). Usado.
- `dark-mode` e `color`: `color-scheme: light dark` no `:root` e `light-dark()`, com reserva por media query. Usado.
- `motion`: animações só com movimento permitido. Usado.

Nota: `color-scheme` no `:root` (não no `body`) e a reserva com `@supports not` seguem o guia.

## Capturas (Chrome headless, `--window-size` 1280 e 600, `--virtual-time-budget=8000`)

Capturas em `capturas/`:

- `02-claro-1280-pagina-inteira.png`: página inteira em 1280 px, tema claro. Gate, revert-check (estado "desfeito"), mapa com `f4` selecionado e números.
- `03-claro-1280-dialogo-defeito.png`: diálogo do defeito aberto, tema claro. Mostra o gate no meio da demonstração.
- `04-escuro-1280-dialogo-defeito.png`: o mesmo diálogo, tema escuro.
- `05-claro-600-dobra.png`: primeira dobra em 600 px, tema claro.
- `06-escuro-600-pagina-inteira.png`: página inteira em 600 px, tema escuro.
- `07-og.png`: imagem Open Graph.

Olhei cada captura e corrigi o que apareceu: o título do OG estava vazando da margem (reduzido para 70), os números saíram com cara de "tile de estatística" (reduzidos), e o fundo escuro foi trocado de quase-preto para ardósia (`#171d26`). Não há captura do autoplay em andamento, porque o Chrome headless reporta `prefers-reduced-motion: reduce`; por isso as capturas mostram o estado parado, e o meio da demonstração aparece no 03/04, com passos feitos por clique numa cópia de teste.

## Verificação que ainda falta

- Teste de teclado de ponta a ponta e leitor de tela: não rodei.
- Navegadores além do Chrome: não testados.
- Revert-check real (`revert_check.py`) sobre código do repositório: não aplicável a esta página; o revert-check mostrado é ilustrativo.
