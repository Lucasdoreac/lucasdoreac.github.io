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

## Falta (portões antes de publicar)
1. Entrada estável do motor no `cao` para o site importar, com camada de tela cheia sobre a página (sem iframe) e modo limpo para OBS.
2. Voz própria PT-BR: amostras audíveis para o Hako escolher; latência medida.
3. Escuta com interrupção; 2 ou mais turnos; chamada de ferramenta pelo modelo (depende do backend).
4. Webcam opcional com consentimento, botão de parar, nada enviado nem guardado; teste com câmera sintética.
5. Três tarefas navegando páginas reais, continuidade entre repositórios Pages, autoplay só após gesto (não prometer áudio depois de recarregar).
6. Desktop e celular, com e sem câmera, em UI real.
Sem transmissão no YouTube e sem ampliar OAuth.
