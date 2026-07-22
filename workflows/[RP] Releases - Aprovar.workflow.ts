import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Releases - Aprovar
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// AprovarRelease                     postgres                   [creds]
// Formatar                           code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → AprovarRelease
//      → Formatar
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'xSmI8JsnJk7aO9i2',
    name: '[RP] Releases - Aprovar',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleasesAprovarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'rel-aprovar-webhook-001',
        webhookId: 'releases-aprovar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'releases/aprovar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'rel-aprovar-pg-001',
        name: 'Aprovar Release',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    AprovarRelease = {
        operation: 'executeQuery',
        query: `UPDATE releases
SET status = CASE
  WHEN '{{ ($("Webhook").first().json.body.acao || "aprovar") }}' = 'reativar' THEN 'gerado'
  ELSE 'aprovado'
END
WHERE id = {{ ($("Webhook").first().json.body.id || 0) }}::int
  AND status IN ('gerado', 'revisao', 'aprovado')
RETURNING id, cliente_id, cliente_nome, titulo, subtitulo, abertura, corpo, sobre, contato, hashtags, segmento, tom, portavoz, release_texto, release_html, status, criado_em::text;`,
        options: {},
    };

    @node({
        id: 'rel-aprovar-code-001',
        name: 'Formatar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Formatar = {
        jsCode: `const items = $input.all();
if (items.length === 0) {
  return [{ json: { ok: false, error: 'Release nao encontrado ou status invalido' } }];
}
const r = items[0].json;
const acao = $('Webhook').first().json.body.acao || 'aprovar';
let corpo = [];
try {
  corpo = typeof r.corpo === 'string' ? JSON.parse(r.corpo || '[]') : (Array.isArray(r.corpo) ? r.corpo : []);
} catch(e) { corpo = []; }
let hashtags = [];
try {
  hashtags = typeof r.hashtags === 'string' ? JSON.parse(r.hashtags || '[]') : (Array.isArray(r.hashtags) ? r.hashtags : []);
} catch(e) { hashtags = []; }

const mensagem = acao === 'reativar'
  ? 'Release voltou para revisao. Pode aprovar novamente quando quiser.'
  : 'Release aprovado. Agora pode distribuir por email.';

return [{
  json: {
    ok: true,
    id: r.id,
    cliente_id: r.cliente_id,
    cliente_nome: r.cliente_nome,
    titulo: r.titulo,
    subtitulo: r.subtitulo || '',
    abertura: r.abertura || '',
    corpo: corpo,
    sobre: r.sobre || '',
    contato: r.contato || '',
    hashtags: hashtags,
    segmento: r.segmento || 'geral',
    tom: r.tom || 'formal',
    portavoz: r.portavoz || '',
    release_texto: r.release_texto || '',
    release_html: r.release_html || '',
    status: r.status,
    criado_em: r.criado_em,
    mensagem: mensagem
  }
}];`,
    };

    @node({
        id: 'rel-aprovar-responder-001',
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
        this.Webhook.out(0).to(this.AprovarRelease.in(0));
        this.AprovarRelease.out(0).to(this.Formatar.in(0));
        this.Formatar.out(0).to(this.Responder.in(0));
    }
}
