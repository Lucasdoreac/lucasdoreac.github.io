# Validação do suporte público CAO

- Base efetivamente publicada antes desta mudança: gh-pages 956d22a878350a4bdb3f1d620ff184e0077525ae.
- Patch Muse v2 recebido e hash conferido: cc0d9f7474e38484d3e4a66928c1805fba827a445fc238779b79d08bf0de968a.
- Identidade visual mantém avatar oficial e estilo do portfólio.
- Quatro combinações reais de viewport 390/1280 px, claro/escuro, em Chrome headless isolado. Inspeção visual desktop e mobile, sem overflow horizontal.
- Teste local com endpoint explicitamente simulado: teclado/foco, consentimento por envio, histórico alternado, cancelamento/limpeza, reenvio após 429, texto inócuo, bloqueio de links alheios, WAV sintético sem microfone, indisponibilidade sem endpoint. Não constitui prova de inferência.
- O backend, separadamente, confirmou inferência real de texto, imagem e áudio sintético pelo Workers AI Free; nenhuma informação pessoal foi utilizada.
- Para repetir: executar na raiz do checkout `node testes/suporte.e2e.mjs` com Playwright instalado; opcionalmente `PLAYWRIGHT_MODULE`, `CHROME_EXECUTABLE` e `PROVAS_DIR`.
- A publicação só deve ocorrer após comprovar endpoint público isolado e integração ponta a ponta; se o endpoint falhar, a interface informa indisponibilidade, nunca simula atendimento.
- 27/12: Worker publicado no Free, versão 19344dcf-2578-4073-81ea-ba98a5d04041. CORS 204, origem não permitida 403, sem consentimento 403, limite 429. Limites 3/IP e 12 por localidade/minuto. Interface candidata no Chrome usando a origem do portfólio e o endpoint real retornou HTTP 200, status generated, Java 25/Fabric e fonte HAKO Team; primeira tentativa devolveu 429, como esperado após teste de limite. Nenhum plano pago.
