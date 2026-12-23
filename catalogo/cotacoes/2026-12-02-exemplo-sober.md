# Cotação: API Python 300 MB + MongoDB pequeno

**Entrega:** exemplo-sober  
**Data:** 2026-12-02  
**Autor:** K6 (catálogo inicial)

---

## Parâmetros

| Parâmetro | Valor |
|---|---|
| Aplicação | API Python (FastAPI ou Flask), imagem Docker ~300 MB |
| Banco | MongoDB Community, uso leve (~500 MB de dados, sem replica set) |
| Tráfego esperado | Baixo — até 50 req/s nos picos, idle a maior parte do tempo |
| Memória mínima | 512 MB app + 512 MB Mongo + 256 MB SO = **~1,3 GB necessários** |
| vCPU mínimo | 1 vCPU compartilhado é suficiente para carga leve; 2 vCPU dá folga |
| SLA alvo | Sem SLA formal; disponibilidade "melhor esforço" |
| Disco | 5 GB para dados + 10 GB imagem e logs = **~15 GB** |
| Região | EUA leste (us-east) — mais barato nos provedores consultados |

---

## Setups avaliados

Fonte: [`/catalogo/setups.json`](/catalogo/setups.json) consultado em 2026-12-02.

| # | Provedor | SKU | vCPU | RAM | Custo mensal |
|---|---|---|---|---|---|
| 1 | Fly.io | shared-cpu-2x-2gb | 2 | 2 GB | $13.39 |
| 2 | AWS | t3.small | 2 | 2 GB | $15.04 |
| 3 | DigitalOcean | s-2vcpu-4gb | 2 | 4 GB | $24.00 |
| 4 | AWS | t3.medium | 2 | 4 GB | $30.37 |
| 5 | Azure | Standard_B2s | 2 | 4 GB | $30.37 |
| 6 | GCP | e2-standard-2 | 2 | 8 GB | $48.91 |

> Setups com RAM < 2 GB (e2-small, e2-micro) foram excluídos: a combinação app + Mongo
> não cabe com folga.

---

## Cálculo detalhado — opção recomendada: AWS t3.small

**Escolha:** AWS t3.small (2 vCPU, 2 GB RAM) — limite mínimo viável com swap para o Mongo.  
Para produção com mais folga, t3.medium (4 GB) é o próximo passo.

### Custo fixo de compute

```
t3.small: $0.0208/h × 730 h/mês = $15.18/mês
```

### Armazenamento (EBS gp3, 20 GB)

```
EBS gp3: $0.08/GB-mês × 20 GB = $1.60/mês
```
Fonte: https://aws.amazon.com/ebs/pricing/ (não consultado nesta rodada — valor de referência público)

### Transferência de dados (estimativa)

```
100 MB/dia × 30 dias = 3 GB/mês
Primeiros 100 GB/mês de saída: gratuito
Custo de rede: $0.00/mês
```

### Total estimado

| Item | Custo mensal |
|---|---|
| EC2 t3.small (Linux, us-east-1) | $15.18 |
| EBS gp3 20 GB | $1.60 |
| Dados de saída (< 100 GB) | $0.00 |
| **Total** | **$16.78** |

---

## Alternativas

### Fly.io shared-cpu-2x-2gb — $13.39/mês

**Vantagens:** mais barato, sem configurar VPC, deploy com `flyctl`.  
**Desvantagens:** CPU compartilhada (burst); Mongo precisaria rodar no mesmo container
ou num volume separado ($0.15/GB/mês). Com 15 GB de volume: +$2.25/mês.  
**Total estimado:** $13.39 + $2.25 = **$15.64/mês**

### DigitalOcean s-2vcpu-4gb — $24.00/mês

**Vantagens:** 4 GB RAM (folga maior para Mongo), 80 GB de disco inclusos, transferência
4 TB inclusa.  
**Total estimado:** **$24.00/mês** (disco e rede já inclusos no plano).

### On-premise (Mac do dono, 8 GB)

**Viável para desenvolvimento e testes.** O hardware já existe (custo de compra sunk).
Custo corrente é só energia elétrica.

Hipótese de consumo:
```
~40 W carga média × 24 h × 30 dias = 28,8 kWh/mês
28,8 kWh × R$0.75/kWh (tarifa residencial SP) ≈ R$21,60/mês ≈ $4.30/mês
```
> Hipótese: consumo e tarifa estimados. Nenhum preço de hardware foi lido nesta rodada
> (ver lista de não lidos no catálogo).

---

## Decisão sugerida

Para um **MVP em produção com tráfego baixo**:

- **Menor custo imediato:** Fly.io shared-cpu-2x + volume (~$15.64/mês)
- **Mais simples de operar:** DigitalOcean Basic 2vCPU/4GB ($24.00/mês, tudo incluso)
- **On-premise (dev/teste):** Mac do dono, custo de energia ~$4/mês

Contato com o comercial do provedor para descontos (Reserved Instances, Savings Plans)
é efeito externo e depende do dono.

---

## Fontes

| Provedor | URL consultada | Data |
|---|---|---|
| AWS (preços) | https://cloudprice.net/aws | 2026-12-02 |
| GCP (preços) | https://cloudprice.net/gcp | 2026-12-02 |
| Azure (API de preços) | https://prices.azure.com/api/retail/prices | 2026-12-02 |
| DigitalOcean | https://www.digitalocean.com/pricing/droplets | 2026-12-02 |
| Fly.io | https://docs.fly.io/about/pricing | 2026-12-02 |

---

*Validade desta cotação: 7 dias a partir de 2026-12-02.*
