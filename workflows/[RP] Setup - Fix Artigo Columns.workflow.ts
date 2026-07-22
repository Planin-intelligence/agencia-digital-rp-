import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Add Abertura & Fix Columns
// Nodes   : 5  |  Connections: 4
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// AddAbertura                        postgres                   [creds]
// CorpoToText                        postgres                   [creds]
// HashtagsToText                     postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → AddAbertura
//      → CorpoToText
//        → HashtagsToText
//          → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'kBFSslD0d5zXF3Ep',
    name: '[RP] Setup - Add Abertura & Fix Columns',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupAddAberturaFixColumnsWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'w001',
        webhookId: '34e52865-5c72-4ed1-8fd9-4003c7eb18bf',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'setup/fix-artigo-columns',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: 'p001',
        name: 'Add Abertura',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [400, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    AddAbertura = {
        operation: 'executeQuery',
        query: 'ALTER TABLE editorial_articles ADD COLUMN IF NOT EXISTS abertura TEXT',
        options: {},
    };

    @node({
        id: 'p002',
        name: 'Corpo to TEXT',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [550, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    CorpoToText = {
        operation: 'executeQuery',
        query: 'ALTER TABLE editorial_articles ALTER COLUMN corpo TYPE TEXT USING corpo::text',
        options: {},
    };

    @node({
        id: 'p003',
        name: 'Hashtags to TEXT',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [700, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    HashtagsToText = {
        operation: 'executeQuery',
        query: 'ALTER TABLE editorial_articles ALTER COLUMN hashtags TYPE TEXT USING hashtags::text',
        options: {},
    };

    @node({
        id: 'r001',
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
        this.Webhook.out(0).to(this.AddAbertura.in(0));
        this.AddAbertura.out(0).to(this.CorpoToText.in(0));
        this.CorpoToText.out(0).to(this.HashtagsToText.in(0));
        this.HashtagsToText.out(0).to(this.Responder.in(0));
    }
}
