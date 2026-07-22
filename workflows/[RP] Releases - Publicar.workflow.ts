import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Releases - Publicar
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PublicarRelease                    postgres                   [creds]
// Formatar                           code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PublicarRelease
//      → Formatar
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: '4qSf9PuI0y7x3EcV',
    name: '[RP] Releases - Publicar',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleasesPublicarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'rel-pub-webhook-001',
        webhookId: 'releases-publicar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'releases/publicar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'rel-pub-pg-001',
        name: 'Publicar Release',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PublicarRelease = {
        operation: 'executeQuery',
        query: `ALTER TABLE releases ADD COLUMN IF NOT EXISTS publicado_em TIMESTAMP;

UPDATE releases
SET status = 'publicado', publicado_em = NOW()
WHERE id = {{ ($("Webhook").first().json.body.id || 0) }}::int
  AND status = 'aprovado'
RETURNING id, cliente_nome, titulo, status, publicado_em::text;`,
        options: {},
    };

    @node({
        id: 'rel-pub-code-001',
        name: 'Formatar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Formatar = {
        jsCode: `const items = $input.all();
if (items.length === 0) {
  return [{ json: { ok: false, error: 'Release nao encontrado ou nao esta aprovado' } }];
}
const r = items[0].json;
return [{
  json: {
    ok: true,
    id: r.id,
    cliente_nome: r.cliente_nome,
    titulo: r.titulo,
    status: r.status,
    publicado_em: r.publicado_em,
    url_publica: '/r/' + r.id,
    mensagem: 'Release publicado. URL publica: /r/' + r.id
  }
}];`,
    };

    @node({
        id: 'rel-pub-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [940, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($json) }}',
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
        this.Webhook.out(0).to(this.PublicarRelease.in(0));
        this.PublicarRelease.out(0).to(this.Formatar.in(0));
        this.Formatar.out(0).to(this.Responder.in(0));
    }
}
