import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Teste PG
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
    id: '0b80YruPA4owldaY',
    name: '[RP] Editorial - Teste PG',
    active: true,
    isArchived: false,
    projectId: 'CMX7CzJnTIWNB4ei',
    settings: { executionOrder: 'v1' },
})
export class RpEditorialTestePgWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'd944a391-8004-4e04-8acb-17952c2ab4ad',
        webhookId: '1f2abb07-5341-4951-952a-8574955df4f6',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'editorial/teste-pg',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '6c2376ca-ef79-4f21-827f-3dc9c9540cae',
        name: 'PG Test',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgTest = {
        operation: 'executeQuery',
        query: 'SELECT 1 as ok, NOW() as hora',
        options: {},
    };

    @node({
        id: '29bb73e2-a1bc-446c-b909-94f796cd683b',
        name: 'Formatar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Formatar = {
        jsCode: 'return [{ json: { pg_ok: true, ok: $json.ok, hora: $json.hora } }];',
    };

    @node({
        id: 'd34b6020-5059-4637-a664-526f67d2c952',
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
