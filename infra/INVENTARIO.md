# Inventário de Infraestrutura — lucasdoreac.github.io

**Gerado em:** 2026-12-02  
**Missão:** K5 — Fase A, somente leitura  
**Responsável pela Fase B (remoção):** exclusivamente o dono, por recurso  

> **Regra de dependência (EGM B5):** a Academy não pode depender de recurso marcado para remoção. O GitHub Pages só entra na Fase B depois que o dono decidir onde a Academy será hospedada.

---

## Glossário rápido

| Termo | Significado |
|-------|-------------|
| Atlas | MongoDB Atlas — banco de dados em nuvem da MongoDB |
| Render | Plataforma de hospedagem de aplicações (render.com) |
| MCP | Model Context Protocol — servidor que expõe ferramentas do SOBER para agentes externos |
| SOBER | Control plane local do dono (FastAPI + Postgres + Qdrant, rodando no Mac via launchd) |
| gh-pages | Branch do repositório que alimenta o GitHub Pages |
| launchd | Sistema de serviços do macOS (equivalente ao systemd no Linux) |

---

## 1. GitHub Pages

| Campo | Valor |
|-------|-------|
| **Recurso** | GitHub Pages — site público |
| **Provedor** | GitHub |
| **ID / URL** | Repositório `Lucasdoreac/lucasdoreac.github.io` (ID `930027527`); URL pública `https://lucasdoreac.github.io/` |
| **Branch servida** | `gh-pages` (HEAD `f3293ebe`, "Completa guia Mercado Pago MCP", 2026-11-29) |
| **Tipo de build** | Legacy (commit direto na branch, via GitHub Action `deploy.yml`) |
| **HTTPS** | Forçado; sem CNAME customizado (domínio padrão `lucasdoreac.github.io`) |
| **Dados que contém** | Site estático: portfólio pessoal, guias, páginas de demonstração, `CNAME` com valor `lucasdoreac.github.io`; sem dados de usuário nem segredos |
| **Tamanho** | 165 KB (campo `size` da API GitHub — mede o git tree comprimido, não o HTML descomprimido) |
| **Custo** | R$ 0 — Free tier do GitHub Pages para conta pessoal pública (fonte: `gh api repos/Lucasdoreac/lucasdoreac.github.io/pages`, 2026-12-02) |
| **O que depende dele** | `redesenho-20261201` (branch de desenvolvimento); workflows `deploy.yml` e `nextjs.yml` fazem push para `gh-pages` ao mesclar em `main` |
| **Exportado** | Não — conteúdo está integralmente no repositório Git; qualquer `git clone` recupera tudo |
| **Comando de listagem** | `gh api repos/Lucasdoreac/lucasdoreac.github.io/pages` |
| **Comando de remoção** | **NÃO EXECUTAR** — `gh api -X DELETE repos/Lucasdoreac/lucasdoreac.github.io/pages` (desabilita o Pages, mas não apaga o repositório nem a branch `gh-pages`) |
| **Prova de que sumiu** | `gh api repos/Lucasdoreac/lucasdoreac.github.io/pages` retorna `{"message":"Not Found","status":"404"}` e `curl -s -o /dev/null -w "%{http_code}" https://lucasdoreac.github.io/` retorna `404` |
| **Reversível?** | Sim — reabilitar com `gh api -X POST repos/Lucasdoreac/lucasdoreac.github.io/pages -f source[branch]=gh-pages -f source[path]=/` |
| **On-premise (Mac/servidor próprio)** | Caddy ou nginx servindo o diretório `out/` gerado por `npm run build`; launchd (Mac) ou systemd (servidor) como daemon; sem dependência de GitHub |

---

## 2. MongoDB Atlas — Cluster `reservas` (Projeto principal)

| Campo | Valor |
|-------|-------|
| **Recurso** | MongoDB Atlas Cluster `reservas` |
| **Provedor** | MongoDB Atlas (cloud.mongodb.com) |
| **IDs** | Org: `6ab7a088d023f99cba2ae518`; Projeto: `6ab7a089d023f99cba2ae5a0`; Cluster: `reservas` |
| **Perfil Atlas CLI** | `mcp` (auth_type: `user_account`) — lido de `/Users/lucascardoso/Library/Application Support/atlascli/config.toml` |
| **Dados que contém** | Banco `rooms-reservation-app`: salas (148 documentos com `NR_SALA` e `CAMPUS`), campus, cursos, docentes, períodos — dados acadêmicos do LabTech (reserva de salas UDF). Sem dados financeiros nem pessoais identificados. Medição de 2026-09-29 (arquivo `atlas-reference-map.private.json`): mapa de campus, salas, períodos e docentes por ID |
| **Tamanho** | Não medido — requer chave de leitura da Admin API do Atlas que o dono ainda não forneceu |
| **Custo** | Não medido — sem credencial de Admin API válida. Free tier M0 do Atlas é gratuito; clusters pagos dependem do plano. Verificar em `https://cloud.mongodb.com/v2/{org_id}#/billing` |
| **O que depende dele** | Serviços no Render: `reservas-catalog`, `reservas-auth`, `reservas-api` (todos usam `MONGO_URI` e banco `rooms-reservation-app`, conforme `render.yaml`); script `dev-local/atlas-leitura-staging.py` (leitura local) |
| **Exportado** | Não — requer `mongodump` com URI do cluster (a URI está na variável `MONGO_URI` do Render, nunca exposta diretamente) |
| **Comando de listagem** | `atlas clusters list --projectId 6ab7a089d023f99cba2ae5a0 --profile mcp` ⚠️ — requer autenticação válida (atualmente retorna "unauthorized") |
| **Comando de remoção** | **NÃO EXECUTAR** — `atlas clusters delete reservas --projectId 6ab7a089d023f99cba2ae5a0 --profile mcp --force` |
| **Prova de que sumiu** | `atlas clusters list --projectId 6ab7a089d023f99cba2ae5a0 --profile mcp` não lista o cluster `reservas` |
| **Reversível?** | Não — exclusão de cluster Atlas é irreversível se não houver backup exportado previamente. O projeto e a conta continuam existindo, mas os dados são apagados permanentemente |
| **On-premise (Mac/servidor próprio)** | `mongod` local (Homebrew: `brew install mongodb-community`; launchctl load); dados em `/usr/local/var/mongodb`; `mongorestore` com dump exportado |
| **⚠️ Exige credencial do dono** | Sim — Auth da Admin API do Atlas (chave de leitura) está vencida ou ausente. O dono precisa criar uma chave de leitura em `cloud.mongodb.com > Access Manager > API Keys` e fornecer ao próximo Kiro |

---

## 3. MongoDB Atlas — Cluster `reservas` (Projeto Staging — `reservas-staging`)

| Campo | Valor |
|-------|-------|
| **Recurso** | MongoDB Atlas Cluster (Staging) |
| **Provedor** | MongoDB Atlas (cloud.mongodb.com) |
| **IDs** | Org: `6ab7a088d023f99cba2ae518`; Projeto: `6abbfc35fca9b28c18dda267` |
| **Perfil Atlas CLI** | `reservas-staging` (auth_type: `api_keys`) — lido de `/Users/lucascardoso/Library/Application Support/atlascli/config.toml` |
| **Dados que contém** | Banco `rooms-reservation-app` do Staging: 1.584 ofertas (todas de 2026/2), 148 salas com `NR_SALA` e `CAMPUS`, sem campos de prédio/andar/capacidade/recursos. Medição realizada em 2026-11-04 via `atlas-leitura-staging.py` (fonte: `~/.codex/handoffs/atlas-staging-resultado.md`) |
| **Tamanho** | Não medido via Admin API — credenciais vencidas |
| **Custo** | Não medido — Free tier M0 provavelmente. Verificar em `https://cloud.mongodb.com/v2/{org_id}#/billing` |
| **O que depende dele** | Serviços no Render (ambiente Staging): `reservas-catalog`, `reservas-auth`, `reservas-api` via `MONGO_URI` (variável no Render); script `dev-local/atlas-leitura-staging.py` |
| **Exportado** | Não — requer `mongodump` com URI do Staging (variável `MONGO_URI` no Render, nunca exposta diretamente) |
| **Comando de listagem** | `atlas clusters list --projectId 6abbfc35fca9b28c18dda267 --profile reservas-staging` ⚠️ — requer autenticação válida |
| **Comando de remoção** | **NÃO EXECUTAR** — `atlas clusters delete <nome_cluster> --projectId 6abbfc35fca9b28c18dda267 --profile reservas-staging --force` |
| **Prova de que sumiu** | `atlas clusters list --projectId 6abbfc35fca9b28c18dda267 --profile reservas-staging` não lista o cluster |
| **Reversível?** | Não — mesma regra do cluster principal |
| **On-premise** | Idem ao cluster principal; dados de Staging podem ser recriados a partir das planilhas fonte (ex. `Oferta Simples - 09.09.xlsx`) |
| **⚠️ Exige credencial do dono** | Sim — chave de API `reservas-staging` está configurada mas retorna "unauthorized"; o dono precisa verificar se as chaves expiram ou girar as credenciais em `cloud.mongodb.com > Project > Access Manager` |

---

## 4. MongoDB Atlas — Conta / Organização

| Campo | Valor |
|-------|-------|
| **Recurso** | Conta MongoDB Atlas (nível organização) |
| **Provedor** | MongoDB |
| **ID** | Org `6ab7a088d023f99cba2ae518` |
| **Dados que contém** | Configurações de projetos, usuários, chaves de API, ACL de IPs (inclui entrada `104.28.225.83/32` com comentário `warp-temp`, adicionada em 04/11/2026 pelo dono) |
| **Tamanho** | Metadados apenas — não há dado de aplicação na conta em si |
| **Custo** | Não medido — depende do plano dos clusters contidos. Sem credencial de Admin API válida |
| **O que depende dele** | Ambos os projetos (§2 e §3) e todos os clusters deles |
| **Exportado** | Não aplicável — a conta em si não tem "dados" exportáveis; os dados estão nos clusters |
| **Comando de listagem** | `atlas organizations list` ⚠️ — atualmente retorna "Unauthorized" |
| **Comando de remoção** | **NÃO EXECUTAR** — a remoção de organização Atlas é feita pelo painel web em `https://cloud.mongodb.com/v2#/org/{org_id}/settings/general` → "Delete Organization"; exige que todos os projetos e clusters estejam apagados previamente |
| **Prova de que sumiu** | `atlas organizations list` não retorna a org `6ab7a088d023f99cba2ae518` |
| **Reversível?** | Não — conta apagada não é recuperável |
| **On-premise** | Sem equivalente; o papel de "conta" é a instalação local do MongoDB (sem entidade de organização) |
| **⚠️ Exige credencial do dono** | Sim — login interativo em `cloud.mongodb.com` |

---

## 5. Render — Serviços Web (Projeto LabTech Reservas)

| Campo | Valor |
|-------|-------|
| **Recurso** | Render Web Services: `reservas-web`, `reservas-catalog`, `reservas-auth`, `reservas-api` |
| **Provedor** | Render (render.com) |
| **IDs** | Workspace: `tea-d0ushls9c44c73bsg4j0` (nome: "My Workspace") — lido de `/Users/lucascardoso/.render/cli.yaml`. IDs individuais de serviço não medidos (CLI retorna "no workspace set"; chave de API vencida) |
| **Repositórios de origem** | `reservas-web` ← `Lucasdoreac/interfaces-usuario`; `reservas-catalog` e `reservas-auth` ← `Lucasdoreac/shared-resources`; `reservas-api` ← `Lucasdoreac/python-services` (fonte: `LABTECH/dev-local/legado/render.yaml`) |
| **Dados que contém** | Variáveis de ambiente dos serviços (incluindo `MONGO_URI`, `BREVO_API_KEY`, `EMAIL_RECIPIENTS_COORDENACAO`, `EMAIL_RECIPIENTS_REITORIA`, `REDIS_URL`) — valores armazenados no Render, nunca expostos localmente. Logs de execução dos serviços. Sem banco de dados próprio no Render (banco é Atlas) |
| **Tamanho** | Não medido — requer chave de API válida do Render |
| **Custo** | Não medido — Free tier do Render para Web Services. Verificar em `https://dashboard.render.com/billing` |
| **O que depende dele** | Nada identificado no repositório `lucasdoreac.github.io`; os serviços são do projeto LabTech (repositórios separados). Os serviços dependem do Atlas para dados |
| **Exportado** | Não — variáveis de ambiente precisam ser copiadas antes da remoção (via API do Render, leitura de nomes, valores apenas em memória) |
| **Comando de listagem** | `render services --output json` ⚠️ (requer `render login`; CLI v2.28.0 instalada, chave vencida) |
| **Comando de remoção** | **NÃO EXECUTAR** — pelo painel: `https://dashboard.render.com` → selecionar serviço → Settings → Delete Service. Via API: `curl -X DELETE "https://api.render.com/v1/services/{service_id}" -H "Authorization: Bearer {RENDER_API_KEY}"` |
| **Prova de que sumiu** | `render services --output json` não lista os serviços; `curl -s -o /dev/null -w "%{http_code}" https://{slug}.onrender.com` retorna `404` |
| **Reversível?** | Parcialmente — serviços podem ser recriados com o mesmo `render.yaml`, mas o histórico de deploys e as variáveis de ambiente se perdem. Recriar exige novo deploy e reconfiguração das variáveis |
| **On-premise (Mac/servidor próprio)** | `docker compose up -d` com o `docker-compose.yml` dos repositórios individuais; Caddy como proxy reverso; launchd (Mac) ou systemd (servidor) |
| **⚠️ Exige credencial do dono** | Sim — a chave de API no `/Users/lucascardoso/.render/cli.yaml` retorna "Unauthorized" (expirada). O dono precisa rodar `render login` ou gerar nova chave em `https://dashboard.render.com/u/settings` |

---

## 6. Render — Conta

| Campo | Valor |
|-------|-------|
| **Recurso** | Conta Render |
| **Provedor** | Render |
| **ID** | Workspace `tea-d0ushls9c44c73bsg4j0` (lido de `~/.render/cli.yaml`) |
| **Dados que contém** | Configurações de conta, tokens de API, histórico de pagamentos |
| **Tamanho** | Metadados apenas |
| **Custo** | Não medido — Free tier provavelmente |
| **O que depende dela** | Todos os serviços do §5 |
| **Exportado** | Não aplicável |
| **Comando de listagem** | `render whoami` ⚠️ (requer `render login`) |
| **Comando de remoção** | **NÃO EXECUTAR** — `https://dashboard.render.com/u/settings` → "Delete Account"; exige que todos os serviços e bancos estejam apagados |
| **Prova de que sumiu** | `render whoami` falha; login rejeitado |
| **Reversível?** | Não — conta apagada não é recuperável |
| **On-premise** | Sem equivalente; papel de "conta" é absorvido pela instalação local |
| **⚠️ Exige credencial do dono** | Sim |

---

## 7. SOBER — Servidor MCP do Dono

| Campo | Valor |
|-------|-------|
| **Recurso** | Servidor MCP interativo do SOBER (`/mcp-interativo/{label}`) |
| **Provedor** | On-premise (Mac do dono via launchd) |
| **IDs / Endpoints** | `http://127.0.0.1:8000/mcp-interativo/claude-mac` e `/mcp-interativo/codex`; PID ativo: `25829` (launchd label `com.lucasdoreac.sober.api`); release ativa em `~/.sober/update-vanguard-releases/bbd97412ad8a2386c23c22be-2ce0c75b277e4dedd4187ca63822d18c32a7477b` |
| **Dados que contém** | Ferramentas LOW do SOBER expostas a agentes externos (Claude Code, Codex). Token de acesso armazenado em `~/.config/sober/mcp/claude-mac.json` e `codex.json` (campo `token`, valor nunca copiado aqui; lido por `ops/owner_mcp.py`). Token `claude-mac` expira em 2026-12-02T15:07:02Z; token `codex` já venceu (expirou 2026-11-15) |
| **Tamanho** | Não aplicável — serviço em processo, sem armazenamento dedicado |
| **Custo** | R$ 0 — roda no Mac do dono; custo de energia e hardware já existentes |
| **O que depende dele** | Agentes externos que usam o MCP: Claude Code (`claude-mac`) e Codex — leitura de `~/.config/sober/mcp/*.json`; configuração em `OWNER_MCP_INTERACTIVE_ENABLED=true` no `.env` do SOBER |
| **Exportado** | Não aplicável |
| **Comando de listagem** | `python3 ops/owner_mcp.py estado` (do diretório `~/.sober/current`) |
| **Comando de remoção** | **NÃO EXECUTAR** — `python3 ops/owner_mcp.py revogar` revoga o token; `launchctl unload ~/Library/LaunchAgents/com.lucasdoreac.sober.api.plist` para o serviço |
| **Prova de que sumiu** | `curl -s http://127.0.0.1:8000/api/health` retorna erro de conexão; `python3 ops/owner_mcp.py estado` não lista slots ativos |
| **Reversível?** | Sim — `launchctl load` religa o serviço; `python3 ops/owner_mcp.py conectar` emite novo token (exige terminal interativo do dono) |
| **On-premise** | Já é on-premise — SOBER roda no Mac via launchd; replicar em outro Mac ou servidor com `python3 ops/owner_mcp.py conectar` |
| **⚠️ Token vencido** | O token do MCP do SOBER está vencido (mencionado no PLANO-ACADEMIA-E-INFRA.md §2). O dono precisa rodar `python3 ops/owner_mcp.py conectar` para renovar (leva ~1 min; exige o terminal do dono) |
| **Decisão do plano** | Mantido até o dono decidir. Não entra na Fase B sem instrução explícita |

---

## 8. SOBER — Postgres Local

| Campo | Valor |
|-------|-------|
| **Recurso** | PostgreSQL 16 local (banco de dados do SOBER) |
| **Provedor** | On-premise (Mac via launchd e Homebrew) |
| **ID / Localização** | Dados em `/Users/lucascardoso/.local/share/sober/postgres`; PID `822` (launchd label `com.lucasdoreac.sober.postgres`); binário `/opt/homebrew/opt/postgresql@16/bin/postgres`; ouve em `127.0.0.1:5432` |
| **Dados que contém** | Banco `sober`: fila de jobs (`waha_job_queue`), mensagens WhatsApp, projetos de clientes, features flags, runs de agentes, deploys, egress events, threads, tenants, e demais tabelas do SOBER (migração 099+ conforme `CONVERGENCIA.md`) |
| **Tamanho** | 318 MB em `/Users/lucascardoso/.local/share/sober/postgres` (medido 2026-12-02 com `du -sh`) |
| **Custo** | R$ 0 — on-premise |
| **O que depende dele** | SOBER API (`/api/health` confirma `SELECT 1 ok`); Qdrant local (indiretamente via workers); todos os agentes que persistem estado |
| **Exportado** | Backups periódicos em `/Users/lucascardoso/.local/share/sober/backups` (serviço launchd `com.lucasdoreac.sober.backup`; retido por 14 dias conforme `.env.example`) |
| **Comando de listagem** | `psql -h 127.0.0.1 -U sober -d sober -c "\l"` (credenciais em `~/.config/sober/sober.env`: `POSTGRES_USER`, `POSTGRES_PASSWORD`) |
| **Comando de remoção** | **NÃO EXECUTAR** — `launchctl unload <plist_postgres>` para o serviço; `rm -rf /Users/lucascardoso/.local/share/sober/postgres` apaga os dados |
| **Prova de que sumiu** | `pg_isready -h 127.0.0.1 -p 5432` retorna "no response" |
| **Reversível?** | Sim, se houver backup — `pg_restore` ou `psql` com dump. Sem backup, dados são perdidos |
| **On-premise** | Já é on-premise |

---

## Resumo de dependências e estado das credenciais

| Recurso | Credencial disponível | Medição completa | Decisão necessária |
|---------|----------------------|------------------|--------------------|
| GitHub Pages | ✅ `gh` autenticado | ✅ Completa | Fase B só após decisão do host da Academy |
| Atlas Cluster (projeto principal) | ❌ Vencida | ⚠️ Parcial | Dono deve criar chave de leitura da Admin API |
| Atlas Cluster (staging) | ❌ Vencida | ⚠️ Parcial | Dono deve girar as chaves `reservas-staging` |
| Atlas Conta / Org | ❌ Login interativo | ⚠️ Parcial | Fase B somente após remoção de todos os clusters |
| Render Serviços | ❌ Chave vencida | ⚠️ Parcial | Dono deve rodar `render login` |
| Render Conta | ❌ Login interativo | ⚠️ Parcial | Fase B somente após remoção de todos os serviços |
| SOBER MCP | ⚠️ Token vencido | ✅ Completa (launchd/processo) | Dono deve rodar `python3 ops/owner_mcp.py conectar` |
| SOBER Postgres | ✅ On-premise | ✅ Completa | Não entra na Fase B (é infraestrutura local do SOBER) |

---

## Ordem recomendada para a Fase B (somente o dono)

1. Exportar dados do Atlas (Staging) → `mongodump`
2. Exportar dados do Atlas (Principal) → `mongodump`
3. Apagar clusters Atlas → Staging primeiro, depois principal
4. Apagar projetos Atlas → Staging (`6abbfc35`), depois principal (`6ab7a089`)
5. Apagar conta Atlas → `org 6ab7a088`
6. Apagar serviços Render → `reservas-web`, `reservas-catalog`, `reservas-auth`, `reservas-api`
7. Apagar conta Render
8. GitHub Pages → somente após definir host da Academy

---

## Comandos executados nesta missão (todos de leitura)

```
# Exploração da worktree e do plano
ls /Users/lucascardoso/dev/worktrees/lucasdoreac.github.io-feat-k5-inventario-infra-20261202/
cat PLANO-ACADEMIA-E-INFRA.md

# GitHub Pages
gh api repos/Lucasdoreac/lucasdoreac.github.io/pages
gh api repos/Lucasdoreac/lucasdoreac.github.io/branches --paginate
gh api repos/Lucasdoreac/lucasdoreac.github.io
gh api repos/Lucasdoreac/lucasdoreac.github.io/deployments
gh api repos/Lucasdoreac/lucasdoreac.github.io/git/refs/heads/gh-pages
gh api repos/Lucasdoreac/lucasdoreac.github.io/commits/gh-pages
gh api repos/Lucasdoreac/lucasdoreac.github.io/git/trees/gh-pages
gh api repos/Lucasdoreac/lucasdoreac.github.io/contents/.github/workflows
gh api repos/Lucasdoreac/lucasdoreac.github.io/contents/.github/workflows/deploy.yml
gh repo list Lucasdoreac --limit 20

# Leitura de arquivos locais (sem escrita)
find /Users/lucascardoso/dev -maxdepth 4 -name "render.yaml" (...)
cat /Users/lucascardoso/dev/sober/.env.example
cat /Users/lucascardoso/dev/sober/docker-compose.yml
cat /Users/lucascardoso/LABTECH/dev-local/legado/render.yaml
cat /Users/lucascardoso/dev/LFA-final/saida/entrega-ao-desktop.md
cat /Users/lucascardoso/.contas/kiro-2/.codex/handoffs/atlas-staging-resultado.md
cat "/Users/lucascardoso/Library/Application Support/atlascli/config.toml"
cat "/Users/lucascardoso/Library/Application Support/LabTech/source-data/staging/atlas-reference-map.private.json"
cat /Users/lucascardoso/LABTECH/dev-local/CLAUDE.md
cat /Users/lucascardoso/dev/sober/docs/CONVERGENCIA.md
grep -r "[Rr]ender\|[Mm]ongo\|Atlas" (vários arquivos locais)

# SOBER — verificação de estado (sem autenticação de escrita)
curl -s http://127.0.0.1:8000/api/health
curl -s http://127.0.0.1:8000/api/ready
launchctl list com.lucasdoreac.sober.api
launchctl list com.lucasdoreac.sober.postgres
pg_isready -h 127.0.0.1 -p 5432
du -sh /Users/lucascardoso/.local/share/sober/postgres
du -sh /Users/lucascardoso/.local/share/sober/qdrant
du -sh /Users/lucascardoso/.local/share/sober/artifacts
cat /Users/lucascardoso/.local/share/sober/bin/sober-api.sh
cat /Users/lucascardoso/.local/share/sober/bin/sober-env.sh

# MCP do SOBER — leitura de configuração (sem tokens)
cat ~/.config/sober/mcp/claude-mac.json (valores omitidos)
cat ~/.config/sober/mcp/codex.json (valores omitidos)
grep -v "^#" ~/.config/sober/sober.env | grep "=" | sed 's/=.*/=<VALOR_OMITIDO>/'

# Render CLI — apenas tentativas de leitura (autenticação vencida)
render --version
render --help
which render
# Resultado: CLI v2.28.0 instalada, chave de API vencida; API retorna "Unauthorized"

# Atlas CLI — apenas tentativas de leitura (autenticação vencida)
atlas --version
atlas config list
atlas clusters list (retornou "required flag projectId not set" / "unauthorized")
atlas organizations list (retornou "Unauthorized")
# Resultado: CLI v1.59.3, perfis mcp e reservas-staging configurados, credenciais vencidas
```

---

*Nenhum comando de escrita foi executado. Nenhum segredo foi copiado para este arquivo.*
