import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Releases - Rejeitar
// Nodes   : 3  |  Connections: 2
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// RejeitarRelease                    postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → RejeitarRelease
//      → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'AYePQm4uLSRAYGfA',
    name: '[RP] Releases - Rejeitar',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleasesRejeitarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'rel-rejeitar-webhook-001',
        webhookId: 'releases-rejeitar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'releases/rejeitar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'rel-rejeitar-pg-001',
        name: 'Rejeitar Release',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    RejeitarRelease = {
        operation: 'executeQuery',
        query: `DELETE FROM releases
WHERE id = {{ ($("Webhook").first().json.body.id || 0) }}::int
  AND status IN ('gerado', 'revisao')
RETURNING id;`,
        options: {},
    };

    @node({
        id: 'rel-rejeitar-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [700, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify({ ok: true, mensagem: "Release rejeitado e excluido." }) }}',
        options: {
            responseHeaders: {
                entries: [
                    {
                        name: 'Content-Type',
                        value: 'application/json',
                    },
                ],
            },
        },
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.RejeitarRelease.in(0));
        this.RejeitarRelease.out(0).to(this.Responder.in(0));
    }
}
