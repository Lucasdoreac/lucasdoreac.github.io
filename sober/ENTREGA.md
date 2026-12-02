# Entrega: página 2, SOBER (`/sober/`)

Status: pronta para revisão local. Não foi commitada nem enviada (`git push`). Branch: `redesenho-20261201`.

## O que foi feito

Arquivos desta pasta:

- `index.html`: página, com `<title>`, `description`, Open Graph (imagem 1200×630), `twitter:card`, favicon SVG e `canonical`.
- `sober.css`: tokens com `light-dark()` e reserva por `prefers-color-scheme` para navegadores sem `light-dark()`; container query na demonstração; diálogo nativo; movimento só dentro de `prefers-reduced-motion: no-preference`; `@view-transition { navigation: auto; }` com `none` para quem pede movimento reduzido.
- `sober.js`: demonstração roteirizada, sem rede, com três situações.
- `favicon.svg`: marca própria (dois traços âmbar, a "pausa", sobre azul de controle).
- `og.svg` (fonte) e `og.png` (1200×630, gerado com o Chrome headless a partir do SVG).

Conteúdo da página, do plano:

1. **Demonstração ampliada com três situações**: remarcar reunião (aprovação de envio de e-mail), pagar boleto (aprovação com valor, ou recusa) e apagar arquivos (prévia em `<dialog>` nativo, "Apagar 38 arquivos" ou "Manter todos", e "Desfazer" depois).
2. **Painel "Por dentro, passo a passo"** ao lado do celular, com seis passos: pedido recebido, plano montado, risco avaliado, espera sua aprovação, executa, registro na trilha. Cada passo muda de estado com texto e cor, não só cor.
3. **Trilha de auditoria** com hora de cada ação. O "Desfazer" funciona na demo para a ação de apagar; ações de enviar e pagar mostram "Não dá para desfazer". Ao desfazer, o texto original da ação fica e só ganha a marca "Desfeito às HH:MM".
4. **Seletor "Quem responde"** (Claude, Codex, Gemini, modelo local). Troca o nome no cabeçalho do celular e nas respostas. A página diz que a demo usa roteiro fixo e que o modelo só muda o rótulo.
5. **Estado honesto**: uso diário por uma pessoa, ainda não aberto a outros, com link para escrever numa issue.
6. Seção curta "O que ele faz sozinho e o que espera você", que traduz a regra de aprovação em duas colunas.

Decisões de design, em uma linha cada:

- Identidade: azul de controle, o âmbar só como sinal de "espere, eu pergunto", o verde só para "aprovado". Fundo pálido no claro e azul-marinho no escuro, sem creme com terracota nem preto com verde-ácido.
- Tipografia: Unbounded (títulos) e Atkinson Hyperlegible (texto e interface), o fio comum pedido no plano.
- Sem rótulos em caixa alta, sem "→", sem "·" separando metadados, sem cards iguais.
- A demo começa já no pedido de aprovação, sem animação automática. Assim a pessoa toca logo e não há movimento de mais de 5 s sem controle.

## Verificado

- Light e dark, 1280 px, com o tema forçado por iframe (ver nota abaixo).
- 600 px: a grade vira coluna única pela container query. Confirmado em captura alta.
- Estado com prévia aberta (`<dialog>`): foco inicial em "Manter todos", que é a ação segura.
- Estado após o "Desfazer": trilha mostra a ação original e a marca de desfeito.
- Bug corrigido na rodada: `repetir.focus()` rolava a página até o fim (scrollY 886). Trocado por `focus({ preventScroll: true })`.
- Contraste corrigido: texto sobre vermelho era branco sobre salmão no escuro. Agora usa `--sobre-vermelho`.
- Bug corrigido: "Desfazer" sobrescrevia o texto da ação na trilha. Agora preserva o original.
- `node --check sober.js` passa. XML do SVG validado.

## Ficou de fora ou com limite

- **Captura do estado "digitando…"** não saiu confiável. O tempo virtual do Chrome headless não sincroniza com o clique de teste. A prova de meio de demonstração é a prévia aberta e o "Desfazer" usado. A captura do digitando foi apagada para não ser apresentada como prova.
- **Scroll-driven animations**: não usei. Nenhum conteúdo desta página fica mais claro com animação ligada ao scroll; a regra do plano é só onde explica algo.
- **Speculation Rules** e a ponte de `@view-transition` na página `/`: são do site inteiro, fora de `sober/`. Para a transição entre `/` e `/sober/` funcionar, a página `/` também precisa do `@view-transition` (fora deste escopo).
- **Trilha não é persistida**: recarregar a página zera o registro (de propósito, é demo).
- **Modo escuro**: não há botão de alternância; segue o sistema, como recomenda o guia.
- **Fontes** carregam do Google Fonts. Sem rede, cai para `system-ui`/`sans-serif`, e a página continua usável.
- **Não testado**: Safari, Firefox e leitores de tela reais. O teste de teclado foi só por leitura do código (botões nativos, `<dialog>`, `aria-live` no `role="log"` e `#anuncio`). Vale um passe real antes de publicar.
- **Issue da lista de espera**: o link aponta para `Lucasdoreac/Lucasdoreac/issues/new`, que veio do rascunho anterior. Confirmar se é o repositório certo.

## Capturas

Pasta `capturas/` (Chrome headless, `--virtual-time-budget`):

- `desk-1280-claro.png`: 1280 px, tema claro.
- `desk-1280-escuro.png`: 1280 px, tema escuro.
- `mob-600-claro.png`: 600 px, tema claro, topo.
- `mob-600-alto.png`: 600 px, altura 2100, tema do sistema (escuro nesta máquina), mostra a coluna única, os passos e a trilha vazia.
- `meio-previa.png`: meio da demonstração, situação "apagar", prévia em `<dialog>` aberta.
- `meio-desfazer-alto.png`: 1280 px, altura 1900, após apagar e desfazer, mostra o celular, os passos, a trilha com "Desfeito às HH:MM" e a seção seguinte.

Imagem Open Graph: `og.png` (1200×630), fonte em `og.svg`.

Nota sobre o tema forçado: a flag `--blink-settings=preferredColorScheme` não teve efeito neste Chrome. Para o claro e o escuro forçados, usei um invólucro em `/tmp/sober-harness/` (fora do repositório) com `<iframe style="color-scheme: …">`. Ele não faz parte da entrega.

## Guia usado

Consultei `modern-web-guidance` para dialog, dark mode, motion, cross-document-transitions e consistent-cross-document-transitions. Aplicados:

- **`dialog`**: `<dialog>` sem `role` nem `aria-modal`, `command="show-modal"`, foco inicial no botão seguro e `overscroll-behavior: contain` no `dialog:modal`. Pitfall evitado: `overflow: hidden` no `body` para travar o scroll.
- **`dark-mode`**: `color-scheme` em `:root`, tokens com `light-dark()`, reserva por `prefers-color-scheme`. Pitfall evitado: `color-scheme` só no `body`.
- **`motion`**: animação só dentro de `prefers-reduced-motion: no-preference`; nada pisca. Pitfall evitado: `animation-duration: 0.01ms` global.
- **`cross-document-transitions`**: `@view-transition { navigation: auto; }`, com `none` para movimento reduzido.
