import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Teste Agente
// Nodes   : 5  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// Agente                             agent                      [AI]
// Parse                              code
// Responder                          respondToWebhook
// Lm                                 lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → Agente
//      → Parse
//        → Responder
//
// AI CONNECTIONS
// Agente.uses({ ai_languageModel: Lm })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'qdj80Kw6sgrf7kLh',
    name: '[RP] Editorial - Teste Agente',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialTesteAgenteWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '09fc04cd-38e6-4d67-9ed2-88988af74fe3',
        webhookId: 'test-agente-002',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'editorial/teste-agente',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: '0f0cdc13-6dd3-4044-8398-5fa34263947b',
        name: 'Agente',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 2,
        position: [400, 300],
    })
    Agente = {
        promptType: 'define',
        text: '={{ $json.body.mensagem }}',
        options: {},
    };

    @node({
        id: '49927d8e-1d56-4568-a446-5b60f58aab5d',
        name: 'Parse',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [550, 300],
    })
    Parse = {
        jsCode: "return [{ json: { resposta: $json.output || 'ok' } }];",
    };

    @node({
        id: '44eedabe-84b5-46c2-8027-57b3eadc0591',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [700, 300],
    })
    Responder = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    @node({
        id: 'ca24e9ad-fbdf-44f6-9cd9-8c81f79ca247',
        name: 'LM',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [400, 500],
        credentials: { openRouterApi: { id: 'FBVVa6lP3trFcLgj', name: 'OpenRouter account 2' } },
    })
    Lm = {
        model: '=openai/gpt-4o',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.Agente.in(0));
        this.Agente.out(0).to(this.Parse.in(0));
        this.Parse.out(0).to(this.Responder.in(0));

        this.Agente.uses({
            ai_languageModel: this.Lm.output,
        });
    }
}
