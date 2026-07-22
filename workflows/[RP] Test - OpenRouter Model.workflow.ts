import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Test - OpenRouter Model
// Nodes   : 5  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PrepararPrompt                     code
// Agente                             agent                      [AI]
// Responder                          respondToWebhook
// Lm                                 lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PrepararPrompt
//      → Agente
//        → Responder
//
// AI CONNECTIONS
// Agente.uses({ ai_languageModel: Lm })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'EPtLYfWCXewkUMgB',
    name: '[RP] Test - OpenRouter Model',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpTestOpenrouterModelWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'w001',
        webhookId: 'f6c51618-1f72-408e-bae3-e4d58b9a52a3',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'test/openrouter-model',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'c001',
        name: 'Preparar Prompt',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [450, 300],
    })
    PrepararPrompt = {
        jsCode: `const body = $json.body || $json;
const prompt = body.prompt || 'Responda SOMENTE: {"status":"ok","mensagem":"Modelo funcionando!"}';
return [{ json: { prompt } }];`,
    };

    @node({
        id: 'a001',
        name: 'Agente',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 2,
        position: [650, 300],
    })
    Agente = {
        promptType: 'define',
        text: '={{ $json.prompt }}',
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

    @node({
        id: 'lm01',
        name: 'LM',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [650, 500],
        credentials: { openRouterApi: { id: 'MUrdWM0NTaEFJaQf', name: 'OpenRouter free' } },
    })
    Lm = {
        model: '=nvidia/nemotron-3-super-120b-a12b:free',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.PrepararPrompt.in(0));
        this.PrepararPrompt.out(0).to(this.Agente.in(0));
        this.Agente.out(0).to(this.Responder.in(0));

        this.Agente.uses({
            ai_languageModel: this.Lm.output,
        });
    }
}
