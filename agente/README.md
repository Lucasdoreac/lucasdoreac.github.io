# Guia 3D do CAO

## Busto 2.5D v2 (candidato, sem aceite visual)
Corrige só os três defeitos apontados pelo Hako, mantendo estilo, cor e enquadramento. Olhos: C de metal e lente sem pupila do render original; os pictogramas do Farol aparecem dentro do aro. Boca: a oficial, que abre pela linha do meio. Emblema: retoque isolado em `busto/emblema.webp`. Fontes e hashes em `busto/ORIGEM.txt`.
- Expressões: as oito do motor, com as letras mecânicas de `/cao` (`busto/glifos.js`, cópia sem alteração de `estudio/src/expressoes.js`), na inclinação do render e em aro redondo, sem pálpebra em fenda. O C neutro é o do render; com letra à direita a tela do Farol apaga, como no motor. O acabamento em 2D dos blocos (cobre chapado com contorno) é novo e ainda não foi aceito.
- Retoque do emblema é hipótese: a forma cinza já vem no render. Para corrigir na origem, renderizar `cao-corpo-roupao-v4.blend` sem o realce em faixa (`scripts/rosto_cao_metodo.py`) em Blender na nuvem e comparar; isso envia o modelo para fora e pede ok do Hako.
- Prova: artefato `prova-guia` da CI (`folha-busto.png` compara com o candidato anterior).

## Busto 2.5D: candidato guardado, fora da produção por ora (28/12/2026)
O Hako avaliou o busto publicado pelo PR 45 como um ensaio que ainda não está perfeito (letra torta e pupila estranha), sem descartá-lo, e pediu a versão anterior na home para comparar. A home voltou à árvore de `6f55223` pela reversão dos PRs 45 e 46. O candidato é reaproveitável e está inteiro nos ramos `busto-cao-20261228` (`a20cd59`: fonte, `agente/busto/ORIGEM.txt` e provas) e `busto-cao-prova-20261228` (`ac359c9`). Volta à produção só depois que o Hako vir o rosto inteiro e aceitar.

### Retorno do Hako e origem dos três defeitos (28/12)
Aprovados: estilo, cor e busto. A corrigir, sem refazer o resto: olhos (letra torta e pupila estranha), boca errada e emblema do chapéu que parece duplicado. Nada visual novo é publicado sem prova lado a lado e aceite.

Publicado e conferido: merge `8f83f78`, árvore igual à de `6f55223` fora deste documento; `entrada.js`, `painel.js`, `painel.css`, `icones.js` e `index.html` públicos com o mesmo SHA-256. Fontes abaixo no repositório `estudos`, ramo `rosto-cao-2d3d`, pasta `cadernos/2026-12-guilty-gear-3d-2d/rosto-cao-real`.

| Detalhe | Origem observada | Situação |
|---|---|---|
| Boca | O candidato usou `olhos-padrao/1-frente-1.png` (SHA-256 `bfcc2bf4…`), com a boca do modelo 3D antigo. | Já há correção: `pacote-decisao/` (24/12, `fe58f99`), com a malha oficial, 18 quadros de frente e 3/4. O Hako ainda não revisou. |
| Olhos | Letra quadrada (com giro de −6° somado à inclinação da cabeça) e pupila em losango desenhadas por `scripts/laboratorio_olhos.py` (`dc8e8ff`). A arte oficial (`cao-1024.webp`) tem C redondo rebitado e lente em anéis. | Em aberto; `pacote-decisao/` mantém os mesmos olhos. |
| Emblema | Forma cinza deslocada sob a foice e o martelo já no render sem pintura (`expressoes-25d/fontes/bases/frente/_base_1-c_o.png`). | Hipótese: geometria antiga sob o emblema ou realce de luz. Só se confirma abrindo o modelo no Blender. |

A escolha de 19/12 (`f7c6312`) foi entre duas tramas da tela ("passo fino" e "passo duplo"), com a mesma letra e a mesma pupila nas duas. Não aprovou o rosto inteiro.

Botão "Guia 3D do CAO" nas páginas que incluem `agente/entrada.js`. Rosto original (motor em `motor/`, ver `motor/ORIGEM.txt`) e navegação por texto com regras fixas, só para endereços do índice (`dados/mapa-paginas.json`). Não fala. O espelho facial é opt-in: três canais geométricos locais (boca, piscada, cabeça), sem reconhecimento ou armazenamento de identidade. O sensor é desligado ao cancelar, fechar, esconder ou sair. A caixa opt-in de IA envia somente a pergunta ao Worker /api/support/avatar, que executa buscas públicas e retorna fontes; nenhuma ação remota de navegação. O visitante escolhe abrir uma fonte. O modo local nunca depende do Worker. O chat de suporte da home continua acessível.

Prova: `node --test testes/agente.test.mjs` e `testes/guia.e2e.mjs` (CI `guia-prova.yml`). O candidato com voz e câmera segue no ramo `agente-cao-candidato-20261227`.


## Origem e privacidade do espelho
- MediaPipe Tasks Vision npm 0.10.35, Apache-2.0: https://github.com/google-ai-edge/mediapipe (versão fixada; bundle JS local, downloads de WASM só após clique). A versão 1.5.0 foi reprovada pela CI: POST de métricas de uso do SDK em odml.pa.googleapis.com. A 0.10.35 oficial não contém o uploader no bundle (SHA-256 55d7ab624fbb70dcc5adc4ae6d7ea9cfcb569139d3dbfbf2b1deafcb966bc0fe), e a prova de rede permanece obrigatória e sem exceção de POST. Justificativa e histórico: https://github.com/google-ai-edge/mediapipe/issues/6407 .
- Face Landmarker FP16 v1, Apache-2.0: https://huggingface.co/litert-community/MediaPipe-FaceLandmarker . O SHA-256 do binário oficial, verificado em 27/12/2026, é 64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff; o navegador verifica os bytes antes de carregar.
- A prova de CI usa exclusivamente a foto pública de exemplo 'business-person.png' dos exemplos oficiais do Google, em um stream de canvas de teste. A foto não é distribuída pelo site e nenhuma webcam física é acessada. A prova não equivale a validação em todos os dispositivos.

## Voz visível e expressões
O botão de voz fica sempre no primeiro plano, acima da rolagem. Estados da conversa usam as letras mecânicas do motor original: feliz (saudação/resultado), pensando (consulta), cético (erro), neutro (repouso). O pictograma CRT do Farol ainda deve ser integrado pela fonte canônica, não confundido com essas letras.

## Navegação explícita e espelho de letras
Com IA ou sem ela, ordens positivas e diretas são roteadas no índice local e validadas pela allowlist; consultas informativas preservam os links clicáveis. O espelho seleciona formas de letras mecânicas pelos coeficientes geométricos locais e estabiliza por 240 ms (não identifica pessoa ou emoção). O CRT do farol continua um canal distinto.

## Microfone e personalidade (candidato)
Captura local MediaRecorder até 5 s, WAV PCM16 mono 16k, prévia e descarte, envio explícito por gravação ao Whisper Cloudflare, transcrição editável e confirmação de pergunta sem digitar. A prova de navegador usa áudio sintético e fixture de ASR; a inferência real ainda precisa ser comprovada na rota publicada. Comentários locais sobre a forma espelhada, selecionados em vez de inferir sentimentos; cooldown, não interrompem conversa ou gravação.

Prova real ASR 27/12: em Chrome no domínio público, voz sintética Pingo gerou “Abra o currículo.”, WAV 40044 bytes, Whisper retornou exatamente “Abra o currículo.” em 3709 ms. CI 52153911686, artefato asr-real.json. A inferência automática de teste foi removida do workflow após essa única prova; não repete por push.

## Farol CRT original
O motor incorpora o mapa de 12 pictogramas do CAO (fonte 184750de), usa seis contextos reais no guia e protege a letra mecânica O: se ela aparece, a tela fica oculta. O farol só mostra atividade observável (fala, gravação, consulta, leitura, resultado, erro), sem inferir emoção. A ausência do asset não derruba o rosto original; diagnóstico e prova de render isolados na CI.

## Conversa ao vivo
Reconhecimento nativo Web Speech (pt-BR) com resultados parciais e final, sem WAV ou POST de áudio à Cloudflare. Um gesto inicia, outro encerra; a fala final segue ao guia e a voz Pingo local, sem etapa de confirmação. Durante a resposta, a escuta suspende para evitar ouvir a própria voz e retoma ao terminar. O navegador **pode processar áudio em seu próprio serviço remoto**; essa informação permanece visível antes de iniciar. Navegadores sem suporte mantêm texto e a gravação alternativa explicitamente consentida. Não alegar teste acústico real a partir do fixture; a CI prova integração e ações reais no navegador com eventos simulados da API. A grafia CAO permanece, mas Pingo recebe “Cal”.
Pesquisa: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition ; https://developers.cloudflare.com/workers-ai/models/nova-3/ ; https://developers.cloudflare.com/workers-ai/platform/pricing/ . Streaming Nova-3 tem quota Free compartilhada (~12 min/dia sem outras inferências); não é a rota padrão. Sem novo provedor pago.

## Lente circular
Fonte ba780f368: letras sem compressão geométrica e obturador do guia embutido com abertura física circular constante; a piscada reduz a intensidade sem converter a lente em fenda oval. O estudo independente conserva a abertura mecânica. Teste verifica os uniforms reais em todas as expressões, com piscada e pose de webcam, e renderiza a lente durante piscada.

## Agente v1 — ferramentas reais e conversa
`/api/support/v1/agent` usa a sessão de ferramentas limitada do Worker. O frontend valida cada passo, fonte e proposta contra o índice público vivo e mostra a trilha de ferramentas efetivamente executadas. A voz ao vivo ativa a IA mediante a informação visível antes do gesto; pode ser desativada no painel. O navegador envia somente o texto reconhecido e, quando pertinente, uma URL pública observada, sem mídia, histórico bruto ou DOM. Propostas ambíguas exigem clique, e uma ação direta permitida pelo contrato pode navegar após validação da ordem positiva. A execução local só pode abrir páginas da allowlist ou destacar cabeçalhos existentes na mesma página. O contexto de URL pública continua na aba somente com lembrança voluntária. Sem executar comandos de texto livre do modelo, sem repetir automaticamente em caso de erro/limite.
