# Pedido ao Dono — K5 Inventário de Infra

**Status da missão:** OK com pendências — o inventário foi gerado, mas três itens precisam de ação do dono para completar as medições (tamanho, custo e nome dos clusters no Atlas e Render).

---

## Itens que precisam de você (um de cada vez, quando puder)

### 1. Chave de leitura do MongoDB Atlas
As credenciais dos perfis `mcp` e `reservas-staging` estão vencidas (a CLI retorna "unauthorized").

**O que fazer:**  
Acesse `https://cloud.mongodb.com` → Organization (`6ab7a088d023f99cba2ae518`) → Access Manager → API Keys → Create API Key.  
Papel mínimo: `Organization Read Only`.  
Informe a chave pública e privada ao próximo Kiro (ou coloque em `~/.config/sober/sober.env` com prefixo `ATLAS_PUBLIC_KEY` e `ATLAS_PRIVATE_KEY`).

**Por que importa:** sem ela, o inventário não mede tamanho do cluster, custo nem lista os clusters do projeto de staging para confirmar o nome exato antes da Fase B.

---

### 2. Reautenticação no Render
A chave de API em `~/.render/cli.yaml` retorna "Unauthorized".

**O que fazer:**  
No terminal, rode: `render login`  
Ou gere nova chave em `https://dashboard.render.com/u/settings` → API Keys.

**Por que importa:** sem ela, o inventário não confirma os IDs individuais dos serviços (`reservas-web`, `reservas-catalog`, `reservas-auth`, `reservas-api`) nem o custo atual.

---

### 3. Renovação do token do MCP do SOBER
O token `codex` já venceu (2026-11-15) e o `claude-mac` vence hoje (2026-12-02T15:07Z).

**O que fazer:**  
No terminal, rode: `python3 ops/owner_mcp.py conectar` (do diretório `~/.sober/current`)  
Leva cerca de 1 minuto; exige o terminal do dono (não pode ser feito pelo Kiro).

**Por que importa:** o MCP do SOBER fica inacessível para Claude Code e Codex quando o token vence.

---

## O que a Fase A entregou sem precisar de você

- ✅ GitHub Pages: recurso totalmente documentado (tamanho, custo zero, dependências, comandos de remoção)
- ✅ Atlas: org ID, project IDs, nomes dos bancos, dados medidos em 2026-11-04 (1.584 ofertas, 148 salas), ACL de IPs
- ✅ Render: `render.yaml` completo com todos os 4 serviços e suas variáveis de ambiente (nomes, não valores)
- ✅ SOBER MCP: estado atual do processo, tokens, endpoints
- ✅ Postgres local: tamanho, localização, estado do serviço
- ✅ Todos os comandos de remoção marcados como **NÃO EXECUTAR**
- ✅ Nenhum segredo copiado no inventário

---

*Este arquivo não bloqueia o commit — o inventário está completo com o que foi possível medir sem credencial de escrita. As pendências acima completariam as colunas de tamanho e custo dos recursos externos.*
