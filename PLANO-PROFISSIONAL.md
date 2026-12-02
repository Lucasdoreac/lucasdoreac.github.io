# Plano: do perfil de estudante ao profissional generalista (2026-12-01)

Pedido do dono: o portfólio e o README devem mostrar o que importa para a passagem de estudante para o mercado amplo,
como conhecedor geral. Termos dele são pista, não especificação: o plano abaixo é a decisão do planejador, com fonte.

## O que o mercado olha em 2026 (pesquisa de 2026-12-01; fontes são guias e blogs, não pesquisa com recrutadores)
- Coisa entregue e funcionando vale mais que diploma e anos de experiência; recrutador pede link primeiro.
- Sinal de produção: como você lida com falha, liga sistemas e coloca software no ar. Notebook solto é fraco.
- Verificação é o sinal número 1 para quem trabalha com IA: a pergunta mudou de "você construiu?" para "você verificou?".
  Isso conversa com três textos da Anthropic deste ano ("verificação é o novo gargalo").
- Profundidade em 3 ou 4 estudos de caso vale mais que dez projetos rasos.
- Estudo de caso bom mostra decisões, não telas: problema, restrições, decisão e alternativa, resultado medido, e o que
  você mudaria hoje. Resultado aparece cedo.
Fontes: GreatFrontEnd (2026), DEV Community ("showing screens instead of decisions"), Fueler (set/2026), LearnUI;
Anthropic "Migrating our Messages API to Rust" (25/11/2026) e "Working with AI" (23/11/2026).

## Posicionamento decidido
**Engenheiro generalista de sistemas com agentes de IA, com foco em verificação.** Profundidade (o T): fazer agentes
entregarem trabalho confiável (gate, revisão cruzada entre modelos, revert-check, posse de missão, isolamento). Largura:
backend Python, infraestrutura num Mac (serviços, memória, disco), CI e entrega, frontend acessível, pesquisa com
fonte, e tecnologia social. O fio ético continua: automatizar o repetitivo, nunca a experiência humana.

## README (vitrine de 30 segundos)
1. Nome, posicionamento em uma linha e cabeçalho animado (já existe).
2. "O que eu faço", em três frases com verbo e resultado.
3. Três estudos de caso com um número cada (link para a página de cada um no site).
4. Capacidades por área (não lista de logos): agentes e verificação; backend e dados; infraestrutura e entrega; frontend
   e acessibilidade; pesquisa e escrita.
5. Acervo social como "impacto", resumido, com link para o site.
6. LUDOC Academy e contato.

## Site
- **/** vitrine: frase de abertura, os três estudos de caso com cor própria, acervo, Academy.
- **/trabalho/harness/** estudo de caso 1: agentes que não fazem merge de código ruim. Números reais de 2026-12-01: o
  revisor de outro modelo barrou defeitos reais na mesma PR várias vezes (permissão de arquivo alargada, guarda
  textual vendida como segurança, cliente liberado sem guarda); rodadas do coordenador sem efeito caíram após três
  correções. Demo: o gate rodando (página já construída).
- **/trabalho/sober/** estudo de caso 2: assistente que pede antes de agir. Demo: as três situações (página já
  construída). Número: serviços medidos (barra 46 MB, API 280 MB) e a decisão de manter a barra em Swift.
- **/trabalho/academy/** estudo de caso 3: pesquisa que se alimenta sozinha (vigia de fontes, caderno que acumula sem
  duplicar, edição diária). Número: fontes acompanhadas e edições publicadas.
- **/cv/** currículo de uma página, imprimível (CSS de impressão), gerado do mesmo conteúdo.
- **/agora/** o que estou estudando e construindo neste mês (atualizado pela Academy).
Cada estudo de caso segue: problema, restrições, decisões e alternativas, resultado medido, o que eu mudaria.

## Ordem
1. Reescrever o README (rascunho para o dono revisar).
2. Transformar as páginas SOBER e harness em estudos de caso (texto de decisões e números) e criar a da Academy.
3. Vitrine e CV.
4. Publicar tudo junto, com o "publica" do dono.

## Decisões que são do dono
- Quais tipos de trabalho buscar primeiro (emprego CLT, freelance, pesquisa, bolsa): muda o tom do contato.
- Se o nome "LUDOC" aparece como marca pessoal ou só como nome da Academy.
