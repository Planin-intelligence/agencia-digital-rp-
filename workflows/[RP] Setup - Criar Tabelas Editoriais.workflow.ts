import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Criar Tabelas Editoriais
// Nodes   : 7  |  Connections: 6
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PostgresInit                       postgres                   [creds]
// PostgresArticles                   postgres                   [creds]
// PostgresAudit                      postgres                   [creds]
// PostgresBriefings                  postgres                   [creds]
// PostgresIndexes                    postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PostgresInit
//      → PostgresArticles
//        → PostgresAudit
//          → PostgresBriefings
//            → PostgresIndexes
//              → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'f07SGBNZmFLC5xVF',
    name: '[RP] Setup - Criar Tabelas Editoriais',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupCriarTabelasEditoriaisWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'bcac4668-da3c-4f00-94da-ebe8a09d2f3f',
        webhookId: 'b2cbe43c-0863-47d2-9ccc-315568a16da2',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'setup/editorial-tables',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '4694e657-645b-4570-a4e2-bcd113ae5875',
        name: 'Postgres Init',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresInit = {
        operation: 'executeQuery',
        query: "CREATE TABLE IF NOT EXISTS editorial_demands (id SERIAL PRIMARY KEY, demanda_id TEXT UNIQUE NOT NULL, titulo TEXT NOT NULL, cliente_nome TEXT NOT NULL, segmento TEXT DEFAULT 'geral', tom TEXT DEFAULT 'formal', topicos TEXT, fontes TEXT, urgencia TEXT DEFAULT 'normal', status TEXT DEFAULT 'recebida', contexto_extra JSONB DEFAULT '{}', criado_em TIMESTAMP DEFAULT NOW(), atualizado_em TIMESTAMP DEFAULT NOW())",
        options: {},
    };

    @node({
        id: 'da939953-e7ee-4fe1-834a-d7b3d8597815',
        name: 'Postgres Articles',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [700, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresArticles = {
        operation: 'executeQuery',
        query: "CREATE TABLE IF NOT EXISTS editorial_articles (id SERIAL PRIMARY KEY, demanda_id TEXT UNIQUE NOT NULL REFERENCES editorial_demands(demanda_id), titulo TEXT, subtitulo TEXT, abertura TEXT, corpo JSONB DEFAULT '[]', sobre TEXT, contato TEXT, hashtags JSONB DEFAULT '[]', versao TEXT DEFAULT 'rascunho', status TEXT DEFAULT 'em_producao', aprovado_humano BOOLEAN DEFAULT false, aprovado_em TIMESTAMP, publicado_em TIMESTAMP, raw_article JSONB DEFAULT '{}', criado_em TIMESTAMP DEFAULT NOW(), atualizado_em TIMESTAMP DEFAULT NOW())",
        options: {},
    };

    @node({
        id: '77119466-ecb3-4611-9db6-cfdde7b4fdef',
        name: 'Postgres Audit',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [880, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresAudit = {
        operation: 'executeQuery',
        query: "CREATE TABLE IF NOT EXISTS editorial_audit_log (id SERIAL PRIMARY KEY, demanda_id TEXT NOT NULL REFERENCES editorial_demands(demanda_id), agente TEXT NOT NULL, acao TEXT NOT NULL, status TEXT DEFAULT 'ok', detalhes JSONB DEFAULT '{}', observacao TEXT, criado_em TIMESTAMP DEFAULT NOW())",
        options: {},
    };

    @node({
        id: '9ec0ebb3-ad2a-4588-8a88-2f81bebe99ab',
        name: 'Postgres Briefings',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1060, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresBriefings = {
        operation: 'executeQuery',
        query: "CREATE TABLE IF NOT EXISTS editorial_briefings (id SERIAL PRIMARY KEY, demanda_id TEXT UNIQUE NOT NULL REFERENCES editorial_demands(demanda_id), resumo_executivo TEXT, objetivo TEXT, publico_alvo TEXT, mensagens_chave TEXT, fontes_pesquisadas TEXT, tom_editorial TEXT, palavras_chave_seo TEXT, criterios_sucesso TEXT, raw_briefing JSONB DEFAULT '{}', criado_em TIMESTAMP DEFAULT NOW())",
        options: {},
    };

    @node({
        id: 'df09895a-460c-4e34-b955-0c1b2cc11e3e',
        name: 'Postgres Indexes',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1240, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresIndexes = {
        operation: 'executeQuery',
        query: 'CREATE INDEX IF NOT EXISTS idx_editorial_demands_status ON editorial_demands(status); CREATE INDEX IF NOT EXISTS idx_editorial_demands_cliente ON editorial_demands(cliente_nome); CREATE INDEX IF NOT EXISTS idx_editorial_articles_status ON editorial_articles(status); CREATE INDEX IF NOT EXISTS idx_audit_log_demanda ON editorial_audit_log(demanda_id); CREATE INDEX IF NOT EXISTS idx_audit_log_agente ON editorial_audit_log(agente)',
        options: {},
    };

    @node({
        id: '4a0412f3-98f7-4505-9dde-2187590048c0',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [1400, 300],
    })
    Responder = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.PostgresInit.in(0));
        this.PostgresInit.out(0).to(this.PostgresArticles.in(0));
        this.PostgresArticles.out(0).to(this.PostgresAudit.in(0));
        this.PostgresAudit.out(0).to(this.PostgresBriefings.in(0));
        this.PostgresBriefings.out(0).to(this.PostgresIndexes.in(0));
        this.PostgresIndexes.out(0).to(this.Responder.in(0));
    }
}
