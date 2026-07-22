# Agência Digital RP - Agentes Especializados

## Context Root
`C:\Empresas\agencia-digital-rp`

## n8n-as-code
- Primary: `npx --yes n8nac@next`
- Manager: `npx --yes @n8n-as-code/n8n-manager@next`
- Config: `n8nac-config.json` → VPS `72.60.60.179:5678`

## Workflows Sincronizados

| ID | Nome | Status | Serviço |
|----|------|--------|---------|
| `ORxRgSQHnRIRmISJ` | [RP] Setup - Clientes e Auth | ✅ Inativo (Setup) | Infra |
| `i97kRgTVN5Smp8rm` | [RP] Auth - Login | ✅ Ativo | Auth |
| `qH75TMJ2HPuc7kJt` | [RP] Clientes - Gerenciar | ✅ Ativo | Clientes |
| `Ju75B17BJxyQc1OC` | [RP] Clipping - Monitoramento de Midia | ✅ Ativo | Clipping |
| `Yr6MQDyug9mVnZbB` | [RP] Heartbeat - Monitoramento | ✅ Inativo | Monitoria |
| `LZn1VKzTZGRoZBgr` | [RP] Relatorio - Executivo Mensal | ✅ Inativo | Relatórios |
| `ka6wehTZ1YgxC4JZ` | [RP] Relatorios - Mensal por Cliente | ✅ Inativo | Relatórios |
| `rEpcifFMWMZCvviS` | [RP] Release - Distribuicao Segmentada | ✅ Inativo | Release |
| `Dz0MehYRxCQk4gq5` | [RP] Release Generator - Template | ✅ Inativo (Webhook) | Release |
| `IEMsgSY3DUQlyzCo` | [RP] Reputacao - Coleta CSV | ✅ Inativo | Reputação |
| `ftMbeeQkgcAFbKPQ` | [RP] Reputacao - David Feffer (Postgres) | ✅ Ativo | Reputação |
| `TLAWS2RLhUDNDE2Z` | [RP] Reputacao - Template Generico | ✅ Inativo (Multicliente) | Reputação |
| `KTHqRl1nP6IjlvvD` | [RP] Setup - Inicializar Banco | ✅ Inativo (Setup) | Infra |
| `RmPUAt6SH8RV3oCF` | [RP] Videos UGC - Template | ✅ Inativo | Conteúdo |
| `Q0kCldw8i8TJR9fo` | [RP] Editorial - Pipeline | ✅ Ativo | Editorial |
| `Wu560O20pVjHGn2d` | [RP] Editorial - Publicar | ✅ Ativo | Editorial |
| `noULumvHNsfV74nz` | [RP] Editorial - Pendentes | ✅ Ativo | Editorial |
| `fZgZCWjjbPS74nEQ` | [RP] Editorial - Historico | ✅ Ativo | Editorial |
| `f07SGBNZmFLC5xVF` | [RP] Setup - Criar Tabelas Editoriais | ✅ Inativo (Setup) | Infra |
| `EPtLYfWCXewkUMgB` | [RP] Test - OpenRouter Model | ✅ Ativo | Teste |

## Credenciais

| Nome | Tipo | ID |
|------|------|----|
| Postgres account | Postgres (Supabase) | `NcLMy8juAOJiXoH6` |
| OpenRouter account | OpenRouter API | `42X7UVxIsZLNG6lT` |
| OpenRouter account 2 | OpenRouter API | `FBVVa6lP3trFcLgj` |
| OpenRouter free | OpenRouter API | `MUrdWM0NTaEFJaQf` |
| Gmail SMTP RP | SMTP (rocha.livio@gmail.com) | `A7XXbP1lIslUSJxI` |
| Telegram account | Telegram Bot | `K5a77048tXtdb7rq` |
| Vmktplace Bot | Telegram Bot | `68zvIUNQSsu4ZRHM` |

## API Key para Webhooks

Todos os webhooks protegem com `x-api-key`:
```
K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5
```

## Endpoints

| Método | Path | Workflow | Descrição |
|--------|------|----------|-----------|
| POST | `/webhook/release/enviar` | Release - Distribuicao | Enviar release segmentada |
| POST | `/webhook/reputacao/configurar` | Reputacao - Template | Configurar cliente |
| POST | `/webhook/release-generator` | Release Generator | Gerar release com IA |
| GET | `/webhook/relatorios/mensal` | Relatorios Mensal | Relatório mensal CSV |
| GET | `/webhook/relatorio/executivo` | Relatorio Executivo | Relatório executivo HTML |
| POST | `/webhook/editorial/pipeline` | Editorial - Pipeline | Gerar artigo editorial com IA + persistir no banco |
| POST | `/webhook/editorial/publicar` | Editorial - Publicar | Aprovar e publicar artigo |
| GET | `/webhook/editorial/pendentes` | Editorial - Pendentes | Listar artigos pendentes de revisão |
| GET | `/webhook/editorial/historico` | Editorial - Historico | Listar histórico de demandas |
| POST | `/webhook/auth/login` | Auth - Login | Login de cliente (email + senha, bcrypt) |
| POST | `/webhook/clientes/gerenciar` | Clientes - Gerenciar | CRUD de clientes + keywords (action: listar/criar/registrar/atualizar/excluir) |
| POST | `/webhook/clipping/coletar` | Clipping - Monitoramento | Coletar notícias (Google News + IA) + briefing por email (body: cliente_id) |
| GET | `/webhook/clipping/listar` | Clipping - Listar | Listar clippings (query: cliente_id para filtrar) |
| POST | `/webhook/test/openrouter-model` | Test - OpenRouter Model | Testar modelo OpenRouter (validação) |

## Agentes

### ReputationManager
Monitoramento de reputação online. Workflows: `ftMbeeQkgcAFbKPQ` (Postgres), `IEMsgSY3DUQlyzCo` (CSV), `TLAWS2RLhUDNDE2Z` (Template multicliente).

### ContentCreator
Geração de conteúdo com IA. Workflow: `RmPUAt6SH8RV3oCF` (Vídeos UGC).

### ReportGenerator
Relatórios de performance. Workflows: `ka6wehTZ1YgxC4JZ` (mensal CSV), `LZn1VKzTZGRoZBgr` (executivo HTML).

## Frontend (Portal)
- URL: `http://localhost:3456`
- Rotas: `/dashboard`, `/clipping`, `/releases`, `/editorial`, `/relatorios`
- Login com API Key: `K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5`
- Proxy automático: `/api/webhook/*` → `http://72.60.60.179:5678/webhook/*` (já inclui x-api-key)

## Banco de Dados (Postgres no Supabase)

Tabelas principais (criadas por `[RP] Setup - Inicializar Banco`):
- `clipping` — monitoramento de mídia
- `monitoramento` — redes sociais
- `releases` — histórico de envios
- `clientes_rp` — configuração de clientes (com `senha_hash` bcrypt, `is_admin`, `keywords` para clipping)

Tabelas editoriais (criadas por `[RP] Setup - Criar Tabelas Editoriais`):
- `editorial_demands` — demandas de conteúdo
- `editorial_articles` — artigos gerados
- `editorial_audit_log` — log de auditoria
- `editorial_briefings` — briefings dos artigos

## Como Usar os Endpoints

```bash
# Enviar release
curl -X POST http://72.60.60.179:5678/webhook/release/enviar \
  -H "Content-Type: application/json" \
  -H "x-api-key: K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5" \
  -d '{"cliente_id":"cliente1","titulo":"Release","conteudo":"...","segmento":"geral"}'

# Relatório mensal
curl "http://72.60.60.179:5678/webhook/relatorios/mensal?cliente_id=cliente1&sendTo=email@cliente.com" \
  -H "x-api-key: K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5"
```

## Fluxo de Trabalho
1. `npx --yes n8nac@next list` — ver status
2. `npx --yes n8nac@next pull <id>` — baixar do VPS
3. Editar `.workflow.ts` local
4. `npx --yes n8nac@next push <path> --verify` — enviar ao VPS
5. `npx --yes n8nac@next workflow activate <id>` — ativar

## Pipeline Editorial — Arquitetura (Atualizada)

### Fluxo (10 nós)
```
Webhook → BIA CEO → Agente [AI] → Parse
  → Preparar PG Artigo (escapa SQL) → PG Demanda (INSERT demands)
    → Restaurar Artigo (restaura dados do Parse)
      → PG Artigo (INSERT articles) → Restaurar Dados (restaura Parse)
        → Responder
```

### Nodes
| Nó | Tipo | Função |
|----|------|--------|
| Webhook | webhook | POST `/webhook/editorial/pipeline` |
| BIA CEO | code | Gera `demanda_id`, extrai `cliente_nome`, `titulo`, monta prompt |
| Agente | agent | Chama OpenRouter (nvidia/nemotron-3-super-120b-a12b:free) |
| Parse | code | Extrai JSON da resposta da IA (`output`), mescla com dados BIA CEO |
| Preparar PG Artigo | code | Escapa SQL (`''`), stringifica arrays `corpo`/`hashtags`, adiciona `_esc` fields |
| PG Demanda | postgres v2.6 | INSERT em `editorial_demands` (usa `$json.titulo_esc`, `$json.cliente_nome_esc`) |
| Restaurar Artigo | code | Restaura `$node['Preparar PG Artigo'].json` (PG Demanda sobrescreve `$json`) |
| PG Artigo | postgres v2.6 | INSERT em `editorial_articles` (usa `$json.*_esc`) |
| Restaurar Dados | code | Restaura `$node['Parse'].json` para a resposta |
| Responder | respondToWebhook | Responde com os dados do Parse |

### Pendentes — Arquitetura (Atualizada)
```
Webhook (GET) → Buscar Pendentes (Postgres v2.6) → Parse Artigos (Code) → Responder
```

- **Buscar Pendentes**: `SELECT ... FROM editorial_articles ea JOIN editorial_demands ed ... WHERE ea.status IN ('para_revisao_humana','em_producao') ... LIMIT 10`
- **Parse Artigos**: usa `$input.all()` para coletar TODOS os itens (suporta formato `{rows:[...]}` E multi-item), faz `JSON.parse` de `corpo` e `hashtags` (TEXT → array)

### Correções Realizadas
| Data | Problema | Solução |
|------|----------|---------|
| 2026-06-18 | PG Artigo não persiste (intermitente), pipeline retorna 200 com body vazio | Postgres v1 → v2.6 no Pendentes; ParseArtigos refatorado para `$input.all()` |
| 2026-06-18 | Pipeline retorna JSON vazio após reordenar nós | Adicionado `Restaurar Artigo` entre PG Demanda e PG Artigo |
| 2026-06-18 | PG Demanda vulnerável a SQL injection (single quote) | `Preparar PG Artigo` agora adiciona `cliente_nome_esc`; PG Demanda usa `$json.cliente_nome_esc` e `$json.titulo_esc` |
| 2026-06-18 | "Unexpected end of JSON input" | Eliminado — pipeline agora sempre retorna JSON válido com conteúdo |

### Diagnóstico
```bash
node diagnostic-test.js
# 11/11 testes passam
```

## Comandos Rápidos
```bash
# Status do ambiente
npx --yes n8nac@next env status --json

# Listar workflows
npx --yes n8nac@next list

# Pull workflow específico
npx --yes n8nac@next pull ftMbeeQkgcAFbKPQ

# Push com verificação
npx --yes n8nac@next push "workflows/[RP] Reputacao - David Feffer.workflow.ts" --verify

# Ativar/Desativar
npx --yes n8nac@next workflow activate ftMbeeQkgcAFbKPQ
npx --yes n8nac@next workflow deactivate ftMbeeQkgcAFbKPQ
```

<!-- n8n-as-code-start -->
<!-- n8nac-version: 2.3.1-next.151 -->

## n8n-as-code Context Root

This file is generated by `npx --yes n8nac@next update-ai`. It is bootstrap context only, not a configuration source of truth.

- Context root: `C:\Empresas\agencia-digital-rp`
- n8n version at generation time: Unknown
- n8nac command: `npx --yes n8nac@next`
- n8n-manager command: `npx --yes @n8n-as-code/n8n-manager@next`
- n8n knowledge command: `npx --yes n8nac@next skills`

Run workspace commands from this context root. Do not `cd` into the n8n-as-code source repository, n8n-manager source repository, plugin directory, or package directory to run `npx --yes n8nac@next workspace ...`, `npx --yes n8nac@next list`, `npx --yes n8nac@next pull`, `npx --yes n8nac@next push`, or `npx --yes n8nac@next update-ai`.

---

## Required Local Agent

A VS Code and GitHub Copilot-compatible agent is generated here:

- `.github/agents/n8n-architect.agent.md`

A portable skill fallback is also generated for runtimes that do not read `.github/agents`:

- `.agents/skills/n8n-architect/SKILL.md`

If your agent runtime supports workspace agents, use the `.github/agents/*.agent.md` file. If it supports skills instead, load the skill file. Otherwise, treat these files as mandatory instructions.

---

## Source Of Truth

Do not infer configuration from this file. It intentionally avoids storing the effective instance, project, sync folder, or workflow directory.

n8nac backend resolution remains the only source of effective workspace state.
- Workspace environments live in `n8nac-config.json` and are managed by `npx --yes n8nac@next env ...`.
- Managed local runtime state and secrets live in n8n-manager storage and are managed by `npx --yes @n8n-as-code/n8n-manager@next ...`.
- The effective context is resolved by the backend.

Before any n8n workflow command, run migration dry-run first, then workspace status only after migration is not required or has been applied:

```bash
cd C:\Empresas\agencia-digital-rp
npx --yes n8nac@next workspace migrate --json
npx --yes n8nac@next workspace status --json
```

Use the returned `workflowsPath` exactly as provided. It is the configured workflow directory for the active environment.
Do not reconstruct `workflowsPath` from environment name/id, instance identifier, instance user identifier, project id, project name, or legacy sync fields.

---

## Safe Commands

- Primary workspace, environment, sync, validation, push, and pull work: `npx --yes n8nac@next ...`
- Local managed runtime lifecycle and tunnels only: `npx --yes @n8n-as-code/n8n-manager@next ...`
- Workspace status and migration: `npx --yes n8nac@next workspace ...`
- Workflow sync and validation: `npx --yes n8nac@next ...`
- Node knowledge and schema lookup: `npx --yes n8nac@next skills ...`

Never write `n8nac-config.json`, `~/.n8n-manager`, or n8n-manager secret files by hand.
<!-- n8n-as-code-end -->
