import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Teste Get
// Nodes   : 3  |  Connections: 2
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// Code                               code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → Code
//      → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'ijsJ9O6m24hj4BSg',
    name: '[RP] Editorial - Teste Get',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialTesteGetWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '90d81f1d-5d42-4407-b6a8-f99bf072d3ac',
        webhookId: '722264af-c2c8-48f5-a0f8-87308dee060a',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'editorial/teste-get',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '5bf1a290-9c8e-4dd1-a2a6-d4de9277a4c4',
        name: 'Code',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [520, 300],
    })
    Code = {
        jsCode: "return [{ json: { ok: true, message: 'teste funcionando' } }];",
    };

    @node({
        id: '7333f9dc-9cc7-47e6-8f07-aa19b60d6692',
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
        this.Webhook.out(0).to(this.Code.in(0));
        this.Code.out(0).to(this.Responder.in(0));
    }
}
