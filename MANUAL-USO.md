# Manual de Uso — Agência Digital RP

## Sumário
1. [Acesso ao Portal](#acesso-ao-portal)
2. [Clientes e Autenticação](#clientes-e-autenticação)
3. [Editorial — Gerar Artigo](#editorial--gerar-artigo)
4. [Editorial — Revisar e Publicar](#editorial--revisar-e-publicar)
5. [Releases — Gerar e Distribuir](#releases--gerar-e-distribuir)
6. [Clipping — Coletar e Analisar](#clipping--coletar-e-analisar-notícias)
7. [API — Endpoints Diretos](#api--endpoints-diretos)
8. [Status dos Módulos](#status-dos-módulos)

---

## Acesso ao Portal

1. Abra **http://localhost:3456** no navegador
2. Escolha o tipo de login:
   - **Sou Cliente**: digite email + senha cadastrados
   - **Sou Admin**: digite a API Key `K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5`
3. Clique em **Entrar**

Você verá o Dashboard com links para os módulos disponíveis conforme seu perfil.

### Clientes de Teste (fictícios)
| Cliente | Email | Senha |
|---------|-------|-------|
| Tech Solutions Brasil | contato@techsolutions.com.br | tech123 |
| EcoVerde Sustentável | contato@ecoverde.com.br | eco123 |
| Saúde Plena Clínica | contato@saudeplena.com.br | saude123 |
| Administrador RP | admin@agenciarp.com | admin123 |

---

## Clientes e Autenticação

### Perfis de Usuário
- **Admin**: login via API Key. Vê todos os clientes, editorial, relatórios e pode gerenciar clientes em `/admin/clientes`.
- **Cliente**: login via email + senha. Vê apenas seus próprios clippings e releases. Não acessa editorial nem relatórios.

### Gerenciar Clientes (Admin)
1. Acesse **http://localhost:3456/admin/clientes** (requer login admin)
2. **Criar cliente**: clique em **+ Novo Cliente**, preencha:
   - Nome da Empresa
   - Identificador (slug, ex: `tech_solutions`)
   - Email
   - Senha
   - Assuntos do Clipping (keywords separadas por vírgula)
3. **Editar**: clique em **Editar** para alterar nome, email, keywords ou senha
4. **Excluir**: clique em **Excluir** (não é possível excluir o admin)

### Auto-Registro de Cliente
1. Na página de login, clique em **Cadastre-se**
2. Preencha os dados (nome, slug, email, senha, keywords)
3. O cliente é criado como inativo por padrão (admin pode ativar)
4. Após cadastro, faça login normalmente

### Assuntos do Clipping
- Cada cliente tem um campo **keywords** (separadas por vírgula)
- Essas keywords são usadas na busca do Google News quando o cliente (ou admin) clica em "Coletar Agora"
- O admin pode editar as keywords de qualquer cliente a qualquer momento em `/admin/clientes`

---

## Editorial — Gerar Artigo

### Pelo Portal
1. Acesse **http://localhost:3456/editorial**
2. No formulário **"Nova Demanda Editorial"**:
   - **Cliente**: nome do cliente (ex: Tech Solutions Brasil)
   - **Título do Artigo**: título do artigo desejado
   - **Segmento**: Tecnologia, Negócios, Saúde, etc.
3. Clique em **Gerar Artigo com IA**
4. Aguarde ~30 segundos (a IA gera o artigo)
5. O artigo aparece na tela com:
   - Título, subtítulo, abertura
   - Corpo (parágrafos)
   - Sobre e contato
   - Hashtags
6. O artigo é salvo automaticamente no banco como **"para_revisao_humana"**

### Pela API
```bash
curl -X POST http://localhost:3456/api/webhook/editorial/pipeline \
  -H "Content-Type: application/json" \
  -d '{"cliente_nome":"Tech Solutions","titulo":"IA no marketing","segmento":"tecnologia"}'
```

**Resposta**: JSON com `{ titulo, subtitulo, abertura, corpo[], sobre, contato, hashtags[], status }`

---

## Editorial — Revisar e Publicar

### Revisar
1. Na página **Editorial**, seção **"Artigos para Revisão"** (lado direito)
2. Clique em **Ver** para expandir o artigo completo
3. Leia o conteúdo gerado pela IA

### Publicar
1. Após revisar, clique em **Publicar**
2. Confirme no dialog
3. O sistema:
   - ✅ Muda o status para `publicado` no banco
   - ✅ Envia o artigo completo por **email** para `rocha.livio@gmail.com`
4. Você recebe um alerta de confirmação
5. O artigo sai da lista de pendentes e aparece no histórico como publicado

### Histórico
- A tabela **"Histórico"** (parte inferior) mostra todas as demandas
- Status: `pronto` (gerado) → `para_revisao_humana` (aguardando) → `publicado` (finalizado)

---

## Releases — Gerar e Distribuir

### Gerar Release
1. Acesse **http://localhost:3456/releases**
2. Preencha:
   - **Cliente**: nome da empresa
   - **Título do Release**: título do press release
   - **Tópicos**: separados por vírgula (ex: `IA, inovação, tecnologia`)
   - **Tom**: Formal, Entusiástico, Técnico ou Criativo
   - **Segmento**: Tecnologia, Negócios, Entretenimento ou Geral
3. Clique em **Gerar Release com IA**
4. Aguarde ~30 segundos
5. O release aparece formatado no painel direito com:
   - Título e subtítulo
   - Abertura e corpo
   - Sobre e contato
   - Hashtags

### Copiar
- Clique em **Copiar** para copiar o texto plano para a área de transferência

### Distribuir
- Clique em **Distribuir** para enviar por email
- Digite o email de destino (padrão: `rocha.livio@gmail.com`)
- O release é enviado formatado em HTML

### Pela API
```bash
curl -X POST http://localhost:3456/api/webhook/release-generator \
  -H "Content-Type: application/json" \
  -d '{"cliente_nome":"Empresa Modelo","titulo":"Empresa anuncia IA","topicos":["IA","inovação"],"tom":"formal","segmento":"geral"}'
```

**Resposta**: JSON com `{ titulo, subtitulo, abertura, corpo[], sobre, contato, hashtags[], release_html, release_texto }`

---

## Clipping — Coletar e Analisar Notícias

### Pelo Portal
1. Acesse **http://localhost:3456/clipping**
2. (Admin) Use o seletor **"Visualizar como"** para filtrar por cliente, ou deixe em "Todos os clientes"
3. (Cliente) Você verá apenas seus próprios clippings automaticamente
4. Clique em **🔍 Coletar Agora** (card "Coleta de Notícias")
5. Aguarde ~30 segundos (busca no Google News usando as keywords do cliente + análise de IA)
6. O sistema:
   - ✅ Coleta notícias do Google News (3 mais recentes)
   - ✅ Analisa sentimento, relevância, impacto e categoria com IA
   - ✅ Salva no banco (tabela `clipping`, vinculado ao `cliente_id`)
   - ✅ Envia briefing HTML por **email** para o email do cliente
   - ✅ Retorna métricas (total, positivas, negativas, alto impacto)
7. A tabela de clippings é atualizada automaticamente
8. Use os filtros (sentimento, fonte, impacto) para refinar a visualização

### Pela API
```bash
# Coletar para um cliente específico
curl -X POST http://localhost:3456/api/webhook/clipping/coletar \
  -H "Content-Type: application/json" \
  -d '{"cliente_id":"tech_solutions"}'

# Listar clippings de um cliente
curl "http://localhost:3456/api/webhook/clipping/listar?cliente_id=tech_solutions"

# Listar todos (admin)
curl http://localhost:3456/api/webhook/clipping/listar
```

**Resposta**: JSON com `{ cliente, total_noticias, positivas, negativas, alto_impacto, periodo, noticias[] }`

### Listar Clippings
```bash
curl http://localhost:3456/api/webhook/clipping/listar
```

Retorna até 100 clippings salvos no banco, ordenados por data de coleta.

---

## API — Endpoints Diretos

Todos os endpoints aceitam `x-api-key: K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5`

### Editorial
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/webhook/editorial/pipeline` | Gerar artigo com IA |
| POST | `/webhook/editorial/publicar` | Publicar artigo (envia email) |
| GET | `/webhook/editorial/pendentes` | Listar artigos pendentes (10) |
| GET | `/webhook/editorial/historico` | Listar histórico de demandas (50) |

### Releases
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/webhook/release-generator` | Gerar release com IA |
| POST | `/webhook/release/enviar` | Distribuir release por email |

### Clipping
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/webhook/clipping/coletar` | Coletar notícias + analisar com IA + briefing por email (body: `cliente_id`) |
| GET | `/webhook/clipping/listar` | Listar clippings (query: `cliente_id` para filtrar) |

### Auth e Clientes
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/webhook/auth/login` | Login de cliente (body: `email`, `senha`) |
| POST | `/webhook/clientes/gerenciar` | CRUD de clientes (body: `action`, ver abaixo) |

#### Ações do `/webhook/clientes/gerenciar`
- `{"action":"listar"}` — listar todos os clientes
- `{"action":"listar","cliente_id":"X"}` — listar um cliente específico
- `{"action":"criar","cliente_id":"X","cliente_nome":"X","email":"X","senha":"X","keywords":"X"}` — criar cliente (admin)
- `{"action":"registrar",...}` — auto-registro de cliente (sem is_admin)
- `{"action":"atualizar","cliente_id":"X",...}` — atualizar cliente
- `{"action":"excluir","cliente_id":"X"}` — excluir cliente (não-admin)

### Base URL
- **Direto n8n**: `http://72.60.60.179:5678`
- **Via Portal (proxy)**: `http://localhost:3456/api`

### Exemplos

**Listar pendentes:**
```bash
curl http://localhost:3456/api/webhook/editorial/pendentes
```

**Publicar artigo:**
```bash
curl -X POST http://localhost:3456/api/webhook/editorial/publicar \
  -H "Content-Type: application/json" \
  -d '{"demanda_id":"dem_abc123"}'
```

---

## Status dos Módulos

### Funcionando
| Módulo | Status | Observação |
|--------|--------|------------|
| **Editorial — Pipeline** | ✅ Funcionando | Gera artigo com IA (OpenRouter free) |
| **Editorial — Pendentes** | ✅ Funcionando | Lista 10 artigos pendentes |
| **Editorial — Historico** | ✅ Funcionando | Lista 50 demandas com status |
| **Editorial — Publicar** | ✅ Funcionando | Publica + envia email para rocha.livio@gmail.com |
| **Releases — Generator** | ✅ Funcionando | Gera release com IA |
| **Releases — Distribuir** | ✅ Funcionando | Envia email segmentado |
| **Portal (login dual)** | ✅ Funcionando | Admin (API Key) + Cliente (email/senha) em localhost:3456 |

### Não implementado / Inativo
| Módulo | Status | Observação |
|--------|--------|------------|
| **Clipping** | ✅ Funcionando | Coleta Google News + IA + briefing por email (multi-cliente) |
| **Auth — Login** | ✅ Funcionando | Login de cliente via email + senha (bcrypt no Postgres) |
| **Clientes — CRUD** | ✅ Funcionando | Admin gerencia clientes + keywords; auto-registro disponível |
| **Relatórios** | ❌ Não implementado | Workflows inativos |
| **Reputação** | ⚠️ Parcial | Apenas David Feffer ativo |
| **Vídeos UGC** | ❌ Não implementado | Template inativo |

---

## Fluxo Completo de Trabalho

```
1. Cliente solicita artigo
   ↓
2. Portal → Editorial → Gerar Artigo com IA
   ↓ (30 segundos)
3. IA gera artigo (título, corpo, hashtags)
   ↓ (salvo no banco como "para_revisao_humana")
4. Humano revisa → clica "Ver"
   ↓
5. Humano aprova → clica "Publicar"
   ↓
6. Sistema publica no banco + envia email
   ↓
7. Artigo aparece no histórico como "publicado"
```

### Para Releases
```
1. Definir cliente, título, tópicos e tom
   ↓
2. Portal → Releases → Gerar Release com IA
   ↓ (30 segundos)
3. IA gera release formatado
   ↓
4. Humano revisa → Copiar ou Distribuir
   ↓
5. Email enviado para o destinatário
```

---

## Solução de Problemas

### "Erro: Unexpected end of JSON input"
- **Causa**: IA free tier pode ter rate limit
- **Solução**: Aguarde 1 minuto e tente novamente. O sistema tem fallback que gera conteúdo básico mesmo se a IA falhar.

### Artigo não aparece nos pendentes
- O pendentes lista apenas 10 mais recentes
- Verifique no histórico se foi gerado

### Email não chega
- Verifique a caixa de spam
- O email é enviado de `rocha.livio@gmail.com` para `rocha.livio@gmail.com`
- Pode demorar até 30 segundos

### Portal não abre
- Verifique se o servidor está rodando: `cd frontend && npm start`
- Porta 3456 deve estar livre

---

## Arquitetura Técnica (resumo)

- **n8n**: VPS `72.60.60.179:5678` — orquestra workflows
- **IA**: OpenRouter free tier — modelo `nvidia/nemotron-3-super-120b-a12b:free`
- **Banco**: Supabase Postgres — tabelas `editorial_demands`, `editorial_articles`, `editorial_audit_log`
- **Email**: Gmail SMTP (`rocha.livio@gmail.com`)
- **Portal**: Express.js na porta 3456 — proxy para n8n com sessão autenticada
- **Workflows como código**: TypeScript em `workflows/*.workflow.ts`, sincronizados via `n8nac`

---

*Última atualização: 19/06/2026*
