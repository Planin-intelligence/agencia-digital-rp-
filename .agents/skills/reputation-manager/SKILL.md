---
name: reputation-manager
description: Use when managing online reputation monitoring workflows - Instagram scraping, sentiment analysis, crisis alerts, brand mentions tracking.
---

# Reputation Manager

Gerencia workflows de monitoramento de reputação online.

## Workflows Existentes
- `SISTEMA REPUTACAO PRO - CSV (CORRIGIDO)` - Coleta horária de Instagram + CSV
- `SISTEMA REPUTAÇÃO PRO - David Feffer (Postgres)` - Coleta + análise IA + Postgres

## Comandos
```bash
npx --yes n8nac@next list
npx --yes n8nac@next pull <workflowId>
npx --yes n8nac@next push workflows/monitoramento/<workflow>.workflow.ts --verify
```

## Fluxo Recomendado
1. Pull workflow existente do VPS
2. Adaptar para novo cliente (trocar URL alvo, configurar DB)
3. Push com --verify
4. Ativar workflow
5. Testar execution
