# Guia 3D do CAO

Botão "Guia 3D do CAO" nas páginas que incluem `agente/entrada.js`. Rosto original (motor em `motor/`, ver `motor/ORIGEM.txt`) e navegação por texto com regras fixas, só para endereços do índice (`dados/mapa-paginas.json`). Não fala nem usa câmera. A caixa opt-in de IA envia somente a pergunta ao Worker /api/support/avatar, que executa buscas públicas e retorna fontes; nenhuma ação remota de navegação. O visitante escolhe abrir uma fonte. O modo local nunca depende do Worker. O chat de suporte da home continua acessível.

Prova: `node --test testes/agente.test.mjs` e `testes/guia.e2e.mjs` (CI `guia-prova.yml`). O candidato com voz e câmera segue no ramo `agente-cao-candidato-20261227`.
