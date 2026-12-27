# CAO agente no site (Fase 2): candidato, não publicado

Pedido do Hako, 27/12 10h02: o chat de canto não é o produto. O produto é o avatar CAO 3D conversando em PT-BR e operando o site real. O chat atual (`components/suporte`) fica como reserva.

## Reaproveitar (não duplicar)
- Rig: `cao` `src/gl/cao.js`. Boca, pálpebra, olhos de letras, expressões e barras de voz: `cao` `estudio/src/` (`apresentador.js` e módulos).
- Leitura do site: `webmcp.js` e `dados/mapa-paginas.json`.
- Cérebro: o Worker do suporte atual (dono: frente Dot). Não criar outro backend.

## Comparação (fontes oficiais; pesquisa do Dot em 27/12, salvo o que está marcado como conferido)
| Opção | Barreira para usar como produto |
|---|---|
| ElevenAgents (https://elevenlabs.io/pricing/agents) | 15 min/mês no Free; widget próprio; uso comercial e permissões a verificar |
| Tavus / LiveAvatar | Avatar deles, não o CAO; custo |
| LiveKit Agents / Vapi | Orquestração de voz; servidor e conta novos |
| Cloudflare voice agent + Aura | TTS Aura documentado em EN/ES, sem PT-BR assumido |
| kokoro-js no navegador | **Conferido 27/12:** vozes pt-BR (pf_dora, pm_alex, pm_santa) estão comentadas em `kokoro.js/src/voices.js`; só inglês habilitado |
| Kokoro Python (`lang_code='p'`) / Qwen3-TTS / Piper pt-BR | Não medidos: amostra, licença de cada voz, latência; sem host permanente gratuito |
| MediaPipe FaceLandmarker (478 pontos, 52 blendshapes) | Escolhido para o espelho facial; roda no navegador |

## Feito e testado
- `agente/ferramentas.js`: `search_site`, `get_project_details`, `list_sections`, `highlight_section`, `open_page`; argumentos validados; navegação só para o índice; sessão só a pedido, em `sessionStorage`; chegada confirmada na página nova.
- `agente/rosto.js`: lê só `jawOpen` e `eyeBlink*`, mais a pose da cabeça; os 52 blendshapes não são aplicados.

## Rig canônico, medido em 27/12
- GLBs do corpo: 20 juntas, zero morph, zero animação, sem mandíbula. Marx1: mandíbulas em malhas separadas, sem skin.
- No estúdio (Chrome headless, `~/.cache/cao-evidencias/agente-rosto-20261227/`): boca abre (fenda 38 px), farol fecha, os dois olhos piscam por evento do roteiro, cabeça gira.
- Fala: a boca segue o volume do áudio; não há formas de fonema (visemas).
- Não há: olhar, piscada de um olho só, pálpebra contínua no olho C.
- Falta um gancho no `apresentador.js` para receber valores ao vivo (hoje só URL e roteiro).

## Provado em navegador (Chrome 159 headless, 27/12 10h26, fixture sintética)
- Estúdio (`cao` a403fe0, `estudio/ao-vivo.e2e.mjs`): boca, piscada e cabeça mudam com envio ao vivo; sem envio por 0,5 s a imagem volta idêntica ao repouso. Capturas em `~/.cache/cao-evidencias/agente-aovivo-20261227/`.
- Site (`testes/agente.e2e.mjs`, cópia local, módulos injetados pela prova): três tarefas com navegação real (estudo do escudo-mcp, currículo, mapa), destaque de seção e "parar" sem nada guardado.
- Não provado: avatar e agente juntos na mesma página, voz, webcam, celular.

## Motor montado no site (27/12 11h, provado em navegador)
- Pacote em `agente/motor/` (origem em `ORIGEM.txt`), montado em `<canvas>` na própria página, sem iframe. Coluna ao lado em 1280 px, faixa inferior em 390 px.
- Protótipo escondido: só aparece com `?agente`. Incluído em início, mapa, currículo, agora, editorial e estudo do escudo-mcp.
- `testes/painel.e2e.mjs`: três tarefas por largura, destaque, parar, fechar e apagar sessão; câmera FALSA ligou e desligou (sem rosto detectável; detecção real não provada). Rede com câmera: só a própria origem, cdn.jsdelivr.net e storage.googleapis.com (biblioteca e modelo), 0 beacons; corpo de pedidos não foi inspecionado.
- Em 390 px passou 3 de 3 num Chrome novo. Com as duas larguras no mesmo navegador a página travou em duas rodadas, depois do uso da câmera: **causa não explicada**.

## Modelo escolhendo ações: bloqueio comprovado
O endpoint atual devolve `{status, answer, sources}` (ver `components/suporte/suporte.js`), sem chamadas de ferramenta. Hoje: roteiro de teste sem modelo, e as fontes do modelo viram sugestões clicáveis. Para o modelo escolher, o Worker (frente Dot) precisa mandar `ferramentasParaModelo()` como `tools` e devolver `message` (com `tool_calls`); o site já valida esse formato (`agente/contrato.js`). Sem novo provedor.

## Falta (portões antes de publicar)
1. Voz própria PT-BR (a Piper é provisória) e escuta por voz.
2. Webcam com rosto real do Hako, com consentimento dele.
3. Páginas de outros repositórios precisam incluir `/agente/v1.js`, senão o CAO some ao navegar para elas.
4. Teclado e leitor de tela, detector e júri de design.
5. Licença e hospedagem do MediaPipe (hoje vem de CDN) e peso do motor (820 kB, 190 kB comprimido).
Sem transmissão no YouTube e sem ampliar OAuth.

## Incluir em páginas de outros repositórios (mesma origem)
`<script type="module" src="/agente/v1.js"></script>` antes de `</body>`. Só funciona depois de publicado; sem `?agente` não mostra nada.

## Rodada de 27/12, 11h40 (candidato, não publicado)
**Correção do registro anterior:** a "travada" ao reciclar o navegador depois da câmera não é do produto. Algo neste Mac manda SIGTERM a qualquer Chrome headless ~34 s após abrir; reproduzido com `about:blank`, sem CAO. Remetente não identificado. Não foi contornado; as provas rodam em menos de 30 s. A hipótese do `FaceLandmarker.close()` foi refutada.

Medido (Chrome headless, Metal, câmera falsa sem rosto; `testes/sonda-ciclos.e2e.mjs`):
- 2 ciclos na mesma sessão em 1280 e 390: liga, desliga, parar durante o carregamento, navegar com câmera ligada e voltar, fechar e reabrir. Zero trilhas de vídeo vivas depois de cada saída.
- Corrigido: botão dizia "Desligar câmera" depois de voltar pelo histórico; fechar durante o carregamento deixaria a câmera ligar depois.
- Celular: sem corte em 390×844 (rosto 204 px) e 360×640 (rosto 134 px).
- `/agente/v1.js` numa cópia temporária da página do HAKO Team: destacou uma seção e navegou ao currículo.
- `agente/contrato.js`: ferramentas no formato do Workers AI, validação, máximo de 3 chamadas, retorno `role:"tool"`; fixture com duas interações e parada (testes em Node).

Falta: o backend devolver `message.tool_calls` (dono: Side Dot; hoje só devolve texto), voz real, rosto real na câmera e prova por Hako.

## Voz (27/12, 11h55): adaptador integrado como candidato, desligado na tela
- Origem: patch v3 do Muse (SHA-256 bbcce3ef…d67af). Corrigido em `components/voz/voz.js`: cancelar volta na hora, prazos limpos, áudio retomado no gesto, boca pelo `currentTime`, erros de áudio tratados, fonte desconectada no fim, áudio validado (até 60 s).
- Prova: 10 testes em Node e `testes/voz.e2e.mjs` (Chrome real, gesto real, tom de teste). Nenhuma fala sintetizada.
- **Bloqueio:** o `kokoro-js` 1.2.1 só tem vozes `af/am/bf/bm` (inglês) e fonemiza `en-us`/`en`; `pm_alex` é recusada (conferido no `dist/kokoro.web.js` publicado). O carregador e o importmap do patch foram removidos.
- Caminho proposto: pré-renderizar as frases fixas em PT-BR (amostras do Qwen no Kaggle ou Kokoro em Python) e tocar por este adaptador. A voz Kokoro continua provisória.

## Voz PT-BR no navegador (27/12, 12h): funciona como voz provisória
- Motor: Piper pela `@diffusionstudio/vits-web` 1.0.3 (MIT) num Web Worker (`components/voz/piper.js`), voz `pt_BR-faber-medium` (cartão: dataset CC0; no espelho `diffusionstudio/piper-voices` a exportação é Piper 1.0.0). Fonemização por `piper-wasm` (espeak-ng, GPL-3: rever antes de publicar).
- `pt_BR-edresson-low` (CC BY 4.0) descartada: falha em "Abri a página do currículo…" (fonema 141 fora do modelo), run 52126503003.
- Medido na CI (Ubuntu, Chrome, run 52126765226): carga 2,5 s com rede da CI; frases de 2,9 e 3,3 s geradas em 1,4 e 1,5 s; barge-in volta em 1 ms; boca segue o áudio e zera no fim; o painel liga a voz por escolha, fala, para e fala de novo.
- Não medido: voz junto do rosto 3D (a CI não tem GPU), tempo no M1 e no celular, pronúncia de "CAO" e nomes (falta ouvir). Amostras: artefato `prova-voz` do run e `~/.cache/cao-evidencias/agente-voz-20261227/`.
- Ainda sem escuta (microfone): a conversa é por texto, com resposta falada.
