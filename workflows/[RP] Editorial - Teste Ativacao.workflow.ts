import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Teste Ativacao
// Nodes   : 3  |  Connections: 2
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// Teste                              code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → Teste
//      → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'u14i7N3KxSghGyn2',
    name: '[RP] Editorial - Teste Ativacao',
    active: false,
    isArchived: false,
    projectId: 'CMX7CzJnTIWNB4ei',
    settings: { executionOrder: 'v1' },
})
export class RpEditorialTesteAtivacaoWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'a2c96d1d-8e08-47ee-b421-b1fc262c692a',
        webhookId: 'test-ativacao-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'editorial/teste-ativacao',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'b053978a-9234-4546-952a-4fa0d65a99d4',
        name: 'Teste',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [400, 300],
    })
    Teste = {
        jsCode: "return [{ json: { ok: true, message: 'Workflow ativo e funcionando' } }];",
    };

    @node({
        id: '166bf9b1-527c-4eab-b7a2-cf89bb86a290',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [550, 300],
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
        this.Webhook.out(0).to(this.Teste.in(0));
        this.Teste.out(0).to(this.Responder.in(0));
    }
}
