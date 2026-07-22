import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Test - PG Artigo Insert
// Nodes   : 7  |  Connections: 6
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// CreateData                         code
// Preparar                           code
// PgInsert                           postgres                   [creds]
// PgVerify                           postgres                   [creds]
// Result                             code
// Respond                            respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → CreateData
//      → Preparar
//        → PgInsert
//          → PgVerify
//            → Result
//              → Respond
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: '9ikMAxQDe4rOsoXO',
    name: '[RP] Test - PG Artigo Insert',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpTestPgArtigoInsertWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'w001',
        webhookId: '77f60f8f-ce3b-48da-8268-d659d2dc86d0',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST,GET',
        path: 'test-pg-artigo-insert',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'c001',
        name: 'Create Data',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [400, 300],
    })
    CreateData = {
        jsCode: `return [{ json: {
  demanda_id: 'test_' + Date.now().toString(36),
  titulo: 'Teste PG Artigo Insert',
  subtitulo: 'Subtitulo de teste',
  corpo: ['Paragrafo um.', 'Paragrafo dois.', 'Paragrafo tres.'],
  sobre: 'Empresa tal',
  contato: 'contato@teste.com',
  hashtags: ['#teste', '#tecnologia'],
  status: 'para_revisao_humana'
} }];`,
    };

    @node({
        id: 'c002',
        name: 'Preparar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [550, 300],
    })
    Preparar = {
        jsCode: `const d = $node['Create Data'].json;
d.corpo_json = JSON.stringify(d.corpo);
d.hashtags_json = JSON.stringify(d.hashtags);
return [{ json: d }];`,
    };

    @node({
        id: 'p001',
        name: 'PG Insert',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [700, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgInsert = {
        operation: 'executeQuery',
        query: "INSERT INTO editorial_articles (demanda_id, titulo, subtitulo, corpo, sobre, contato, hashtags, status) VALUES ('{{ $json.demanda_id }}', '{{ $json.titulo }}', '{{ $json.subtitulo }}', '{{ $json.corpo_json }}'::jsonb, '{{ $json.sobre }}', '{{ $json.contato }}', '{{ $json.hashtags_json }}'::jsonb, '{{ $json.status }}') ON CONFLICT (demanda_id) DO UPDATE SET corpo='{{ $json.corpo_json }}'::jsonb, hashtags='{{ $json.hashtags_json }}'::jsonb, atualizado_em=NOW()",
        options: {},
    };

    @node({
        id: 'p002',
        name: 'PG Verify',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [850, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgVerify = {
        operation: 'executeQuery',
        query: "SELECT demanda_id, titulo, corpo::text, hashtags::text FROM editorial_articles WHERE demanda_id = '{{ $json.demanda_id }}'",
        options: {},
    };

    @node({
        id: 'c003',
        name: 'Result',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1000, 300],
    })
    Result = {
        jsCode: `const rows = $json.rows || [];
return [{ json: { success: true, inserted: rows.length > 0, artigo: rows } }];`,
    };

    @node({
        id: 'r001',
        name: 'Respond',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [1150, 300],
    })
    Respond = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.CreateData.in(0));
        this.CreateData.out(0).to(this.Preparar.in(0));
        this.Preparar.out(0).to(this.PgInsert.in(0));
        this.PgInsert.out(0).to(this.PgVerify.in(0));
        this.PgVerify.out(0).to(this.Result.in(0));
        this.Result.out(0).to(this.Respond.in(0));
    }
}
