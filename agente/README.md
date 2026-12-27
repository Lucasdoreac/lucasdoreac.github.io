# Guia 3D do CAO

Botão "Guia 3D do CAO" nas páginas que incluem `agente/entrada.js`. Rosto original (motor em `motor/`, ver `motor/ORIGEM.txt`) e navegação por texto com regras fixas, só para endereços do índice (`dados/mapa-paginas.json`). Não fala, não usa câmera nem modelo. O chat de suporte da home continua acessível.

Prova: `node --test testes/agente.test.mjs` e `testes/guia.e2e.mjs` (CI `guia-prova.yml`). O candidato com voz e câmera segue no ramo `agente-cao-candidato-20261227`.
