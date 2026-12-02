# Plano do site: o máximo viável (2026-12-01)

Pedido do dono: nada genérico; cada produto com identidade própria e demonstração real; planejar o máximo viável.
Este plano vale para todos os construtores. Cada página é um produto, não uma seção de portfólio.

## Regras para todas as páginas

1. **Identidade tirada do assunto.** Cada página tem paleta, tipografia e gesto visual próprios. Proibido: creme com terracota, preto com verde-ácido, colunas de jornal, kit de cards iguais com sombra cinza, rótulos em caixa alta, "→" em link.
2. **O momento central vira experiência.** Toda página abre com uma demonstração interativa do que o produto faz, com dados fictícios realistas. A pessoa toca, escolhe e vê consequência.
3. **Dados reais onde existirem.** API pública do GitHub (commits, datas, linguagens, estrelas) buscada no navegador, com cache em `sessionStorage` e texto de reserva se a API falhar.
4. **Plataforma moderna, sem framework:** HTML, CSS e JS puros; View Transitions entre páginas (`@view-transition { navigation: auto; }`); scroll-driven animations só onde explicam algo; `light-dark()` com reserva; container queries; `<dialog>`/popover nativos; Speculation Rules para pré-carregar páginas do site.
5. **Acessibilidade como piso:** foco visível, teclado em toda demonstração, `prefers-reduced-motion` respeitado (demo sem animação continua funcionando), contraste AA, leitores de tela anunciam o que a demo faz (`aria-live`). Fonte de leitura: Atkinson Hyperlegible (fio comum entre as páginas).
6. **Cada página tem:** `<title>`, `description`, Open Graph com imagem própria (SVG convertido em PNG 1200×630 pelo construtor), favicon próprio em SVG.
7. **Prova antes de entregar:** capturas com Chrome headless em 1280 px e 600 px, claro e escuro quando houver, e uma captura no meio da demonstração. O construtor olha as capturas e corrige antes de dizer pronto.

## Páginas

### 1. Início (`/`): a vitrine
- Gesto: a frase sob tarjas de censura que se levantam (já existe) vira só a abertura; abaixo, uma **vitrine de produtos** em que cada produto aparece com a própria cor e uma miniatura viva (iframe `loading=lazy` da demo, desligado em telas pequenas e com `prefers-reduced-motion`, trocado por captura).
- Acervo social como galeria por tema, cada item com captura real do site do projeto (gerada pelo construtor com Chrome headless e salva em `/capturas`).
- Linha do tempo real de atividade: últimos commits públicos (API do GitHub), agrupados por semana.

### 2. SOBER (`/sober/`): "um assistente que pede antes de agir"
- Demonstração ampliada com **três cenários** à escolha: remarcar reunião (aprovação de e-mail), pagar um boleto (aprovação com valor e recusa), apagar arquivos (aprovação com prévia e "desfazer").
- **Painel ao lado do celular** mostrando, em tempo real, o que acontece por dentro em linguagem simples: pedido recebido → plano → nível de risco → espera aprovação → executa → registro na trilha. Cada passo acende quando ocorre.
- **Trilha de auditoria** visível no fim: a lista do que foi feito, com hora, e um botão "desfazer" que funciona na demo.
- Seção "troca de modelo": um seletor (Claude, Codex, Gemini, local) que muda o rótulo de quem responde na demo, mostrando que o produto não depende de um fornecedor.
- Estado honesto: uso diário por uma pessoa; lista de espera por issue.

### 3. Harness (`/harness/`): "agentes que não conseguem fazer merge de código ruim"
- Identidade: terminal e trilho de trem, cor de sinal ferroviário (vermelho/verde de semáforo como sinal, não decoração).
- **Demonstração principal: um gate rodando**, reproduzido de um log real anonimizado: um agente abre a PR, o revisor de outro modelo lê o diff e acha um defeito real (o arquivo de configuração ficaria legível por outros usuários), o gate barra, o agente corrige, o gate passa e mescla. A pessoa pode pausar, avançar passo a passo e escolher "mostrar o defeito".
- **Revert-check interativo:** mostra o teste passando, a correção sendo desfeita, o teste falhando pelo motivo certo ("MORDE") e um contraexemplo que falha pelo motivo errado.
- **Mapa das guardas:** cada falha real vira uma guarda, em grafo navegável (nó = classe de falha, aresta = guarda que a cobre).
- Números reais do dia (PRs, gates, revisões que barraram), escritos à mão no HTML com data.

### 4. LUDOC Academy (`/academy/`): a newsletter
- Identidade: caderno de estudo com marca-texto e anotação; cada edição é uma página com fontes clicáveis e "o que testar no SOBER".
- Lê as edições publicadas pelo site do SOBER quando ele existir; até lá, mostra a edição de 2026-12-01 embutida.
- Inscrição por RSS gerado no build (feed.xml) e um botão para seguir pelo GitHub.

### 5. Projetos sociais (`/acervo/<projeto>/`): uma página por projeto principal
- Cada um com a demo do próprio projeto embutida ou reproduzida (ex.: Mapeamento de Perspectiva com os dois polos interativos; Ninguém nasce sem palavras com o vocabulário emocional que se expande).
- Esta fase fica para depois das páginas 1 a 4.

## Ordem e paralelismo
- Em paralelo: SOBER (2), Harness (3) e Academy (4), cada um num construtor.
- Depois: Início (1), que depende das capturas e das cores das outras páginas.
- Publicação: só com o "publica" do dono, depois de ver as prévias.
