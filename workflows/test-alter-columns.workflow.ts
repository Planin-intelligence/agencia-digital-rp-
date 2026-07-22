import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Test - Alter Corpo/Hashtags to TEXT
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// AlterCorpo                         postgres                   [creds]
// AlterHashtags                      postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → AlterCorpo
//      → AlterHashtags
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'rW1xmHt3upbwaLVO',
    name: '[RP] Test - Alter Corpo/Hashtags to TEXT',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpTestAlterCorpoHashtagsToTextWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'w001',
        webhookId: '0529f599-3d39-4803-9443-8da3d7c49cd6',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'alter-corpo-text',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: 'p001',
        name: 'Alter Corpo',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [400, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    AlterCorpo = {
        operation: 'executeQuery',
        query: 'ALTER TABLE editorial_articles ALTER COLUMN corpo TYPE TEXT USING corpo::text',
        options: {},
    };

    @node({
        id: 'p002',
        name: 'Alter Hashtags',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [550, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    AlterHashtags = {
        operation: 'executeQuery',
        query: 'ALTER TABLE editorial_articles ALTER COLUMN hashtags TYPE TEXT USING hashtags::text',
        options: {},
    };

    @node({
        id: 'r001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [700, 300],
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
        this.Webhook.out(0).to(this.AlterCorpo.in(0));
        this.AlterCorpo.out(0).to(this.AlterHashtags.in(0));
        this.AlterHashtags.out(0).to(this.Responder.in(0));
    }
}
