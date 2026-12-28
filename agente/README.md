# Guia do CAO

## Busto 2.5D (28/12/2026; direção e arte canônica aprovadas pelo Hako)
Pedido do Hako: sem botão de texto, só o busto ativo, com a arte 3D→2D do caderno; o 3D detalhado segue em `/cao/`.
- O lançador e o painel usam `busto/busto.js`: arte aprovada em camadas (`busto/ORIGEM.txt`), canvas 2D redesenhado só quando o estado muda, balanço por CSS e olhar para o cursor por transformação. Com movimento reduzido, não balança, não pisca, não segue o cursor e não vira.
- O lançador é um botão sem texto, com nome "Abrir o guia do CAO". Painel, voz, câmera, microfone e IA continuam só depois do clique.
- Farol: os seis pictogramas aprovados do caderno (conversa, pensando, áudio, certo, erro, lendo) na lente redonda, com a mesma regra do motor: o estado nunca troca a expressão, e a tela só aparece quando o olho direito é a lente (neutro, pensando, surpreso, cético). Boca segue voz e câmera; piscada e cabeça, a câmera. No lançador o farol fica apagado (pupila aprovada) e o cursor à esquerda mostra o quadro de três quartos, baixado só nesse momento.
- O que a home deixa de ter: o rosto 3D e o botão "Inspecionar peças", que ficam em `/cao/` (o motor segue em `motor/`, hoje sem uso na home). Custos medidos na CI 52283531264 (antes das lentes): publicado 1.287.773 bytes depois do clique e ~99% de CPU em repouso; busto 123.687 bytes e ~1%.
- Desfazer: reverter o merge do PR 45 (`fb3f8e2`); `motor/` não foi apagado.
- Publicado em 28/12: SHA revisado `a20cd59`, parecer PASS do Copilot (o Gemini ficou sem cota), CI 52285631690 e 52285631622, Pages 52286363028. Medido publicado antes → busto: 1.287.773 → 135.062 bytes depois do clique; CPU em repouso ~99,8% → ~1%.
- Conferido na home pública em 1280 e 390: lançador sem texto (112x96 e 88x76), nenhum pedido ao motor 3D, painel com voz, câmera e fechar. Capturas (SHA-256, início): entrada `2c0d3b1d5fed2337` e `4991d64a32a67c83`; painel `e912c6046bb3cbb3` e `86be6fd73d4020cb`.
- Pendências: a saudação usa o quadro feliz (letra nos dois olhos), então o balão do Farol só aparece quando a expressão volta a neutro, como no motor; falha de `tres-quartos.webp` não tem prova; câmera e microfone foram provados com fontes de teste, não com aparelho físico.

Navegação por texto com regras fixas, só para endereços do índice (`dados/mapa-paginas.json`). O espelho facial é opt-in: três canais geométricos locais (boca, piscada, cabeça), sem reconhecimento ou armazenamento de identidade. O sensor é desligado ao cancelar, fechar, esconder ou sair. A caixa opt-in de IA envia somente a pergunta ao Worker /api/support/avatar, que executa buscas públicas e retorna fontes; nenhuma ação remota de navegação. O visitante escolhe abrir uma fonte. O modo local nunca depende do Worker. O chat de suporte da home continua acessível.

Prova: `node --test testes/*.test.mjs` e `testes/guia.e2e.mjs` (CI `guia-prova.yml`). O candidato com voz e câmera segue no ramo `agente-cao-candidato-20261227`.


## Origem e privacidade do espelho
- MediaPipe Tasks Vision npm 0.10.35, Apache-2.0: https://github.com/google-ai-edge/mediapipe (versão fixada; bundle JS local, downloads de WASM só após clique). A versão 1.5.0 foi reprovada pela CI: POST de métricas de uso do SDK em odml.pa.googleapis.com. A 0.10.35 oficial não contém o uploader no bundle (SHA-256 55d7ab624fbb70dcc5adc4ae6d7ea9cfcb569139d3dbfbf2b1deafcb966bc0fe), e a prova de rede permanece obrigatória e sem exceção de POST. Justificativa e histórico: https://github.com/google-ai-edge/mediapipe/issues/6407 .
- Face Landmarker FP16 v1, Apache-2.0: https://huggingface.co/litert-community/MediaPipe-FaceLandmarker . O SHA-256 do binário oficial, verificado em 27/12/2026, é 64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff; o navegador verifica os bytes antes de carregar.
- A prova de CI usa exclusivamente a foto pública de exemplo 'business-person.png' dos exemplos oficiais do Google, em um stream de canvas de teste. A foto não é distribuída pelo site e nenhuma webcam física é acessada. A prova não equivale a validação em todos os dispositivos.

## Voz visível e expressões
O botão de voz fica sempre no primeiro plano, acima da rolagem. Estados da conversa aparecem no pictograma do Farol; as letras dos olhos são a expressão (comando do visitante ou espelho da câmera).

## Navegação explícita e espelho de letras
Com IA ou sem ela, ordens positivas e diretas são roteadas no índice local e validadas pela allowlist; consultas informativas preservam os links clicáveis. O espelho seleciona formas de letras mecânicas pelos coeficientes geométricos locais e estabiliza por 240 ms (não identifica pessoa ou emoção). O CRT do farol continua um canal distinto.

## Microfone e personalidade (candidato)
Captura local MediaRecorder até 5 s, WAV PCM16 mono 16k, prévia e descarte, envio explícito por gravação ao Whisper Cloudflare, transcrição editável e confirmação de pergunta sem digitar. A prova de navegador usa áudio sintético e fixture de ASR; a inferência real ainda precisa ser comprovada na rota publicada. Comentários locais sobre a forma espelhada, selecionados em vez de inferir sentimentos; cooldown, não interrompem conversa ou gravação.

Prova real ASR 27/12: em Chrome no domínio público, voz sintética Pingo gerou “Abra o currículo.”, WAV 40044 bytes, Whisper retornou exatamente “Abra o currículo.” em 3709 ms. CI 52153911686, artefato asr-real.json. A inferência automática de teste foi removida do workflow após essa única prova; não repete por push.

## Farol CRT original (motor 3D em `motor/` e `/cao/`)
O motor incorpora o mapa de 12 pictogramas do CAO (fonte 184750de), usa seis contextos reais no guia e protege a letra mecânica O: se ela aparece, a tela fica oculta. O farol só mostra atividade observável (fala, gravação, consulta, leitura, resultado, erro), sem inferir emoção. A ausência do asset não derruba o rosto original; diagnóstico e prova de render isolados na CI.

## Conversa ao vivo
Reconhecimento nativo Web Speech (pt-BR) com resultados parciais e final, sem WAV ou POST de áudio à Cloudflare. Um gesto inicia, outro encerra; a fala final segue ao guia e a voz Pingo local, sem etapa de confirmação. Durante a resposta, a escuta suspende para evitar ouvir a própria voz e retoma ao terminar. O navegador **pode processar áudio em seu próprio serviço remoto**; essa informação permanece visível antes de iniciar. Navegadores sem suporte mantêm texto e a gravação alternativa explicitamente consentida. Não alegar teste acústico real a partir do fixture; a CI prova integração e ações reais no navegador com eventos simulados da API. A grafia CAO permanece, mas Pingo recebe “Cal”.
Pesquisa: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition ; https://developers.cloudflare.com/workers-ai/models/nova-3/ ; https://developers.cloudflare.com/workers-ai/platform/pricing/ . Streaming Nova-3 tem quota Free compartilhada (~12 min/dia sem outras inferências); não é a rota padrão. Sem novo provedor pago.

## Lente circular (motor 3D)
Fonte ba780f368: letras sem compressão geométrica e obturador do guia embutido com abertura física circular constante; a piscada reduz a intensidade sem converter a lente em fenda oval. O estudo independente conserva a abertura mecânica. Teste verifica os uniforms reais em todas as expressões, com piscada e pose de webcam, e renderiza a lente durante piscada.

## Agente v1 — ferramentas reais e conversa
`/api/support/v1/agent` usa a sessão de ferramentas limitada do Worker. O frontend valida cada passo, fonte e proposta contra o índice público vivo e mostra a trilha de ferramentas efetivamente executadas. A voz ao vivo ativa a IA mediante a informação visível antes do gesto; pode ser desativada no painel. O navegador envia somente o texto reconhecido e, quando pertinente, uma URL pública observada, sem mídia, histórico bruto ou DOM. Propostas ambíguas exigem clique, e uma ação direta permitida pelo contrato pode navegar após validação da ordem positiva. A execução local só pode abrir páginas da allowlist ou destacar cabeçalhos existentes na mesma página. O contexto de URL pública continua na aba somente com lembrança voluntária. Sem executar comandos de texto livre do modelo, sem repetir automaticamente em caso de erro/limite.
