STATUS: OK

# Relatório K6 — Catálogo inicial de setups

**Data:** 2026-12-02  
**Branch:** feat/k6-catalogo-20261202  
**Commit:** eaf5515

---

## O que foi entregue

| Arquivo | Descrição |
|---|---|
| `catalogo/setups.json` | 19 entradas, 7 provedores |
| `catalogo/index.html` | Tabela filtrável, JS puro, reutiliza site.css |
| `catalogo/cotacoes/2026-12-02-exemplo-sober.md` | Cotação API Python 300 MB + MongoDB pequeno |
| `catalogo/capturas/catalogo-1280-claro.png` | 1280×900, tema claro |
| `catalogo/capturas/catalogo-1280-escuro.png` | 1280×900, tema escuro |
| `catalogo/capturas/catalogo-600-claro.png` | 600×900, tema claro |
| `catalogo/capturas/catalogo-600-escuro.png` | 600×900, tema escuro |

---

## Preços lidos em página pública (sem login)

| Provedor | SKU | Preço | URL |
|---|---|---|---|
| AWS | t3.small | $0.0208/h | https://cloudprice.net/aws |
| AWS | t3.medium | $0.0416/h | https://cloudprice.net/aws |
| AWS | t3.large | $0.0832/h | https://cloudprice.net/aws |
| Google Cloud | e2-small | $0.0168/h | https://cloudprice.net/gcp |
| Google Cloud | e2-standard-2 | $0.0670/h | https://cloudprice.net/gcp |
| Google Cloud | e2-standard-4 | $0.1340/h | https://cloudprice.net/gcp |
| Azure | Standard_B2s | $0.0416/h | https://prices.azure.com/api/retail/prices (API pública) |
| Azure | Standard_B2ms | $0.0832/h | https://prices.azure.com/api/retail/prices (API pública) |
| Azure | Standard_B4ms | $0.166/h | https://prices.azure.com/api/retail/prices (API pública) |
| DigitalOcean | s-2vcpu-4gb | $24.00/mês | https://www.digitalocean.com/pricing/droplets |
| DigitalOcean | s-4vcpu-8gb | $48.00/mês | https://www.digitalocean.com/pricing/droplets |
| Fly.io | shared-cpu-2x-2gb | $13.39/mês | https://docs.fly.io/about/pricing |
| Fly.io | performance-2x-4gb | $66.00/mês | https://docs.fly.io/about/pricing |
| OVH | RISE-1 (32 GB RAM) | $64.00/mês | https://eco.ovhcloud.com/en/rise/ |
| OVH | RISE-1 (64 GB RAM) | $67.00/mês | https://eco.ovhcloud.com/en/rise/ |

---

## Itens com preço não lido (entram em `setups.json` mas sem valor)

| Provedor | SKU | Motivo |
|---|---|---|
| Hetzner | CX22 | Página hetzner.com/cloud usa JS para renderizar tabela de preços; nenhum valor no HTML estático |
| Hetzner | CX32 | Idem |
| On-premise (Mac do dono) | mac-mini-m2-8gb | Apple Store usa JS; preço não exibido no HTML. Referência pública conhecida: Mac mini M2 8GB foi vendido por US$599 em 2023, mas valor não foi lido nesta sessão |
| On-premise (mini PC) | beelink-s12-pro-n100-8gb | Amazon não exibe preços na listagem (renderização JS). Faixa observada na busca: US$150–US$180, mas nenhum valor confirmado na página |

---

## Verificações executadas

- `node scripts/links-privados.mjs` → **0 links privados encontrados**
- Capturas Chrome headless em 1280×900 e 600×900, claro e escuro — dimensões conferidas
- Filtros e badges funcionam (confirmado nas capturas)
- Tema escuro correto (prefers-color-scheme via force-dark-mode)

---

## Restrições cumpridas

- Nenhum push realizado
- Nenhum deploy
- Nenhuma conta criada
- Nenhuma API paga utilizada
- Nenhum comando de escrita em provedor
- Sem `Co-authored-by` ou assinatura de IA no commit
- Sem `--no-verify` ou `--force`
- `git add` somente nos arquivos criados (nunca `git add -A` na raiz)
- `.sober/` não tocado
