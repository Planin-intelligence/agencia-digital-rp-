import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Test PG Insert
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PgTest                             postgres                   [creds]
// Formatar                           code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PgTest
//      → Formatar
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'qEJaK8BNHnMVz8dj',
    name: '[RP] Test PG Insert',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpTestPgInsertWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'd3715ca5-b64a-46fc-8a4f-17b5a9b4be3b',
        webhookId: '91658671-9b37-4546-b0d4-1aad1a8e778a',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'test-pg-insert',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '8bf0e5ce-05e0-47b9-bc0a-a1d1d1a3161c',
        name: 'PG Test',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgTest = {
        operation: 'executeQuery',
        query: "INSERT INTO editorial_demands (demanda_id, titulo, cliente_nome, status) VALUES ('test_' || floor(random()*999999)::text, 'Test Demand', 'Test', 'pronto') RETURNING demanda_id",
        options: {},
    };

    @node({
        id: '20832988-1cb1-49db-8774-f7ccd5d9335a',
        name: 'Formatar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Formatar = {
        jsCode: 'return [{ json: { ok: true, did: $json.demanda_id } }];',
    };

    @node({
        id: '1331a45d-920f-41ad-a253-42a0638fb95a',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [850, 300],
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
        this.Webhook.out(0).to(this.PgTest.in(0));
        this.PgTest.out(0).to(this.Formatar.in(0));
        this.Formatar.out(0).to(this.Responder.in(0));
    }
}
