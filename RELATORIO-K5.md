STATUS: OK

## Resumo — K5: Inventário de Infraestrutura (Fase A)

**Missão:** gerar `infra/INVENTARIO.md` com um bloco por recurso, somente leitura.  
**Branch:** `feat/k5-inventario-infra-20261202`  
**Commit:** `613ed48` — "K5: inventário de infraestrutura (Fase A, somente leitura)"  
**Arquivo gerado:** `infra/INVENTARIO.md` (290 linhas, 8 recursos documentados)

---

## O que foi feito

Oito recursos inventariados:

1. **GitHub Pages** — documentado completamente: repo ID `930027527`, branch `gh-pages`, 165 KB, custo zero (Free tier), comandos de listagem, remoção (marcado NÃO EXECUTAR) e verificação. Reversível. On-premise: Caddy/launchd.

2. **Atlas Cluster `reservas` (projeto principal, ID `6ab7a089`)** — org `6ab7a088`, banco `rooms-reservation-app`, 148 salas, dados medidos em 2026-09-29. Credencial vencida: tamanho e custo marcados como "não medido". Irreversível. On-premise: `mongod` via Homebrew.

3. **Atlas Cluster Staging (projeto `6abbfc35`)** — 1.584 ofertas de 2026/2 medidas em 2026-11-04. Credencial vencida. Irreversível.

4. **Atlas Conta / Org `6ab7a088`** — metadados, ACL de IPs documentada. Remoção exige deletar clusters e projetos antes.

5. **Render Workspace `tea-d0ushls9c44c73bsg4j0`** — 4 serviços LabTech (`reservas-web`, `catalog`, `auth`, `api`), repositórios de origem documentados, variáveis de ambiente listadas por nome (sem valores). Chave de API vencida: IDs individuais e custos não medidos. Parcialmente reversível.

6. **Render Conta** — metadados. Irreversível.

7. **SOBER MCP do dono** — processo PID `25829`, endpoints `http://127.0.0.1:8000/mcp-interativo/{label}`, token `claude-mac` vence hoje, `codex` já vencido. On-premise (já é local). Mantido até o dono decidir.

8. **SOBER Postgres local** — 318 MB em `~/.local/share/sober/postgres`, backups periódicos existentes. On-premise. Não entra na Fase B.

---

## Restrições cumpridas

- Nenhum comando de escrita executado em nenhum provedor
- Nenhum segredo copiado para o inventário (URIs, tokens, senhas)
- Nenhum push
- Sem `--no-verify`, sem `--force`
- Sem `git add -A`; apenas `git add infra/INVENTARIO.md`
- Commit com autor `lucasdoreac`; sem assinatura de IA, sem Co-authored-by
- Arquivos `.sober/` não tocados

---

## Pendências para o dono (ver `PEDIDO-DONO.md`)

1. Criar chave de leitura da Admin API do Atlas (medir tamanho e custo dos clusters)
2. Reautenticar no Render CLI com `render login` (confirmar IDs dos serviços)
3. Renovar token do MCP do SOBER com `python3 ops/owner_mcp.py conectar`

Estas pendências não bloqueiam o inventário: o que foi possível medir sem credencial de escrita está documentado. As pendências completariam as colunas de tamanho e custo dos recursos externos.
