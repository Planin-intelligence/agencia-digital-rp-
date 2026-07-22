import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Releases - Listar
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// BuscarReleases                     postgres                   [creds]
// Formatar                           code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → BuscarReleases
//      → Formatar
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'TTjgNPCNIzv25XC4',
    name: '[RP] Releases - Listar',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleasesListarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'rel-list-webhook-001',
        webhookId: 'releases-listar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'releases/listar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'rel-list-pg-001',
        name: 'Buscar Releases',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarReleases = {
        operation: 'executeQuery',
        query: `SELECT COALESCE(
  json_agg(row_to_json(t) ORDER BY t.criado_em DESC),
  '[]'::json
) AS _result
FROM (
  SELECT id, cliente_id, cliente_nome, titulo, subtitulo, abertura, corpo, sobre, contato, hashtags,
    segmento, tom, portavoz, texto_base, orientacoes, release_texto, release_html, status,
    contatos_enviados, criado_em::text, enviado_em::text, publicado_em::text
  FROM releases
  WHERE '{{ ($("Webhook").first().json.query.cliente_id || "").replace(/'/g, "''") }}' = ''
     OR cliente_id = '{{ ($("Webhook").first().json.query.cliente_id || "").replace(/'/g, "''") }}'
  LIMIT 100
) t`,
        options: {},
    };

    @node({
        id: 'rel-list-code-001',
        name: 'Formatar',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Formatar = {
        jsCode: `const raw = $input.first().json._result;
let rows = [];
if (typeof raw === 'string') {
  try { rows = JSON.parse(raw); } catch(e) { rows = []; }
} else if (Array.isArray(raw)) {
  rows = raw;
}
if (!Array.isArray(rows)) rows = [];

const items = rows.map(r => {
  let corpo = [];
  try {
    corpo = typeof r.corpo === 'string' ? JSON.parse(r.corpo || '[]') : (Array.isArray(r.corpo) ? r.corpo : []);
  } catch(e) { corpo = []; }
  let hashtags = [];
  try {
    hashtags = typeof r.hashtags === 'string' ? JSON.parse(r.hashtags || '[]') : (Array.isArray(r.hashtags) ? r.hashtags : []);
  } catch(e) { hashtags = []; }
  return {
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
    texto_base: r.texto_base || '',
    orientacoes: r.orientacoes || '',
    release_texto: r.release_texto || '',
    release_html: r.release_html || '',
    status: r.status || 'gerado',
    contatos_enviados: r.contatos_enviados || 0,
    criado_em: r.criado_em,
    enviado_em: r.enviado_em,
    publicado_em: r.publicado_em
  };
});

return [{ json: { items: items } }];`,
    };

    @node({
        id: 'rel-list-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [940, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($("Formatar").first().json.items) }}',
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
        this.Webhook.out(0).to(this.BuscarReleases.in(0));
        this.BuscarReleases.out(0).to(this.Formatar.in(0));
        this.Formatar.out(0).to(this.Responder.in(0));
    }
}
