import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Pendentes
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// BuscarPendentes                    postgres                   [creds]
// ParseArtigos                       code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → BuscarPendentes
//      → ParseArtigos
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'noULumvHNsfV74nz',
    name: '[RP] Editorial - Pendentes',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialPendentesWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '510be62f-82f4-4079-9e13-40b1daad505b',
        webhookId: '7d206fdd-73cb-4866-989b-c488b5ccee23',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'editorial/pendentes',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '15fb2e12-20e1-4d93-9130-c4c89dd15124',
        name: 'Buscar Pendentes',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarPendentes = {
        operation: 'executeQuery',
        query: `SELECT COALESCE(
  json_agg(row_to_json(t) ORDER BY t.criado_em DESC),
  '[]'::json
) AS _result
FROM (
  SELECT ea.demanda_id, ea.titulo, ea.subtitulo, ea.abertura, ea.corpo, ea.sobre, ea.contato, ea.hashtags, ea.status, ed.cliente_nome, ea.criado_em
  FROM editorial_articles ea
  JOIN editorial_demands ed ON ea.demanda_id = ed.demanda_id
  WHERE ea.status IN ('para_revisao_humana','em_producao')
  ORDER BY ea.criado_em DESC
  LIMIT 10
) t`,
        options: {},
    };

    @node({
        id: 'parse-art-001',
        name: 'Parse Artigos',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    ParseArtigos = {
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
  } catch(e) { corpo = typeof r.corpo === 'string' ? [r.corpo] : []; }
  let hashtags = [];
  try {
    hashtags = typeof r.hashtags === 'string' ? JSON.parse(r.hashtags || '[]') : (Array.isArray(r.hashtags) ? r.hashtags : []);
  } catch(e) { hashtags = typeof r.hashtags === 'string' ? [r.hashtags] : []; }
  return {
    demanda_id: r.demanda_id,
    titulo: r.titulo,
    subtitulo: r.subtitulo || '',
    abertura: r.abertura || '',
    corpo: corpo,
    sobre: r.sobre || '',
    contato: r.contato || '',
    hashtags: hashtags,
    status: r.status,
    cliente_nome: r.cliente_nome || ''
  };
});

// Sempre retorna 1 item com o array de artigos (mesmo se vazio)
return [{ json: { items: items } }];`,
    };

    @node({
        id: '33a2ccb2-071a-4a2a-bb60-4f7d6d67633f',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [940, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($("Parse Artigos").first().json.items) }}',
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
        this.Webhook.out(0).to(this.BuscarPendentes.in(0));
        this.BuscarPendentes.out(0).to(this.ParseArtigos.in(0));
        this.ParseArtigos.out(0).to(this.Responder.in(0));
    }
}
