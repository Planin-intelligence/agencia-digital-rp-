import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Inicializar Banco
// Nodes   : 2  |  Connections: 1
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// CriarTabelas                       postgres                   [creds]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → CriarTabelas
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'KTHqRl1nP6IjlvvD',
    name: '[RP] Setup - Inicializar Banco',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupInicializarBancoWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '366fe9fc-4528-4575-b512-3cf667ccac68',
        webhookId: '94ccfb02-a60c-49f1-88f3-120f3fcd2b2d',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'setup/banco',
        options: {},
    };

    @node({
        id: '40b4980f-b992-40b2-be98-c0b286a2dfe3',
        name: 'Criar Tabelas',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    CriarTabelas = {
        operation: 'executeQuery',
        query: `
CREATE TABLE IF NOT EXISTS clipping (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT NOT NULL,
    cliente_nome TEXT,
    titulo TEXT,
    link TEXT UNIQUE,
    fonte TEXT,
    publicado_em TIMESTAMP,
    descricao TEXT,
    sentimento TEXT,
    relevancia INTEGER DEFAULT 1,
    impacto TEXT,
    categoria TEXT,
    resumo_ia TEXT,
    acao TEXT,
    tags TEXT,
    coletado_em TIMESTAMP DEFAULT NOW(),
    analisado_em TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clipping_cliente ON clipping(cliente_id);
CREATE INDEX IF NOT EXISTS idx_clipping_data ON clipping(coletado_em);
CREATE INDEX IF NOT EXISTS idx_clipping_sentimento ON clipping(sentimento);

CREATE TABLE IF NOT EXISTS monitoramento (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT,
    cliente_nome TEXT,
    url_alvo TEXT,
    curtidas INTEGER DEFAULT 0,
    comentarios INTEGER DEFAULT 0,
    reposts INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    risco_score INTEGER DEFAULT 1,
    analise_ia TEXT,
    recomendacao TEXT,
    coletado_em TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoramento_cliente ON monitoramento(cliente_id);
CREATE INDEX IF NOT EXISTS idx_monitoramento_data ON monitoramento(coletado_em);

CREATE TABLE IF NOT EXISTS releases (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT NOT NULL,
    cliente_nome TEXT,
    titulo TEXT,
    conteudo TEXT,
    segmento TEXT DEFAULT 'geral',
    contatos_enviados INTEGER DEFAULT 0,
    enviado_em TIMESTAMP DEFAULT NOW(),
    status TEXT DEFAULT 'enviado'
);

CREATE INDEX IF NOT EXISTS idx_releases_cliente ON releases(cliente_id);

CREATE TABLE IF NOT EXISTS clientes_rp (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT UNIQUE NOT NULL,
    cliente_nome TEXT NOT NULL,
    email TEXT,
    keywords TEXT,
    fontes TEXT,
    telegram_chat_id TEXT,
    config JSONB DEFAULT '{}',
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP DEFAULT NOW(),
    atualizado_em TIMESTAMP DEFAULT NOW()
);

INSERT INTO clientes_rp (cliente_id, cliente_nome, email, keywords)
VALUES ('cliente_padrao', 'Cliente Padrao', 'cliente@email.com', 'empresa,marca,CEO')
ON CONFLICT (cliente_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS editorial_demands (
    id SERIAL PRIMARY KEY,
    demanda_id TEXT UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    cliente_nome TEXT NOT NULL,
    segmento TEXT DEFAULT 'geral',
    tom TEXT DEFAULT 'formal',
    topicos TEXT,
    fontes TEXT,
    urgencia TEXT DEFAULT 'normal',
    status TEXT DEFAULT 'recebida',
    contexto_extra JSONB DEFAULT '{}',
    criado_em TIMESTAMP DEFAULT NOW(),
    atualizado_em TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_editorial_demands_status ON editorial_demands(status);
CREATE INDEX IF NOT EXISTS idx_editorial_demands_cliente ON editorial_demands(cliente_nome);

CREATE TABLE IF NOT EXISTS editorial_briefings (
    id SERIAL PRIMARY KEY,
    demanda_id TEXT UNIQUE NOT NULL REFERENCES editorial_demands(demanda_id),
    resumo_executivo TEXT,
    objetivo TEXT,
    publico_alvo TEXT,
    mensagens_chave TEXT,
    fontes_pesquisadas TEXT,
    tom_editorial TEXT,
    palavras_chave_seo TEXT,
    criterios_sucesso TEXT,
    raw_briefing JSONB DEFAULT '{}',
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS editorial_articles (
    id SERIAL PRIMARY KEY,
    demanda_id TEXT UNIQUE NOT NULL REFERENCES editorial_demands(demanda_id),
    titulo TEXT,
    subtitulo TEXT,
    corpo JSONB DEFAULT '[]',
    sobre TEXT,
    contato TEXT,
    hashtags JSONB DEFAULT '[]',
    versao TEXT DEFAULT 'rascunho',
    status TEXT DEFAULT 'em_producao',
    aprovado_humano BOOLEAN DEFAULT false,
    aprovado_em TIMESTAMP,
    publicado_em TIMESTAMP,
    raw_article JSONB DEFAULT '{}',
    criado_em TIMESTAMP DEFAULT NOW(),
    atualizado_em TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_editorial_articles_status ON editorial_articles(status);

CREATE TABLE IF NOT EXISTS editorial_audit_log (
    id SERIAL PRIMARY KEY,
    demanda_id TEXT NOT NULL REFERENCES editorial_demands(demanda_id),
    agente TEXT NOT NULL,
    acao TEXT NOT NULL,
    status TEXT DEFAULT 'ok',
    detalhes JSONB DEFAULT '{}',
    observacao TEXT,
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_demanda ON editorial_audit_log(demanda_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_agente ON editorial_audit_log(agente);

SELECT 'Banco inicializado com sucesso!' AS resultado;
`,
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.CriarTabelas.in(0));
    }
}
