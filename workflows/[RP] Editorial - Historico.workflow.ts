import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Historico
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// BuscarHistorico                    postgres                   [creds]
// Formatar                           code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → BuscarHistorico
//      → Formatar
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'fZgZCWjjbPS74nEQ',
    name: '[RP] Editorial - Historico',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialHistoricoWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '37ee7412-4266-4b27-b3d2-958cf5a2b62f',
        webhookId: '3521a4bd-a784-47c4-b179-4c1fe0ee7aa8',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'editorial/historico',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '23581f8f-8495-42be-954d-807c67ceb63e',
        name: 'Buscar Historico',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarHistorico = {
        operation: 'executeQuery',
        query: `SELECT COALESCE(
  json_agg(row_to_json(t) ORDER BY t.criado_em DESC),
  '[]'::json
) AS _result
FROM (
  SELECT ed.demanda_id, ed.cliente_nome, ed.titulo, ed.status as demanda_status,
    ea.status as artigo_status, ea.demanda_id as ea_demanda_id, ed.criado_em
  FROM editorial_demands ed
  LEFT JOIN editorial_articles ea ON ed.demanda_id = ea.demanda_id
  ORDER BY ed.criado_em DESC
  LIMIT 50
) t`,
        options: {},
    };

    @node({
        id: 'eeff1c3a-87dd-41d9-9561-08ab8ff30555',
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

const items = rows.map(r => ({
  demanda_id: r.demanda_id,
  cliente_nome: r.cliente_nome,
  titulo: r.titulo,
  status: r.artigo_status || r.demanda_status || 'desconhecido',
  artigo_status: r.artigo_status,
  demanda_status: r.demanda_status,
  ea_demanda_id: r.ea_demanda_id
}));

// Sempre retorna 1 item com o array (mesmo se vazio)
return [{ json: { items: items } }];`,
    };

    @node({
        id: '10eaa6cc-b46b-4acc-91dd-258ec1121141',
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
        this.Webhook.out(0).to(this.BuscarHistorico.in(0));
        this.BuscarHistorico.out(0).to(this.Formatar.in(0));
        this.Formatar.out(0).to(this.Responder.in(0));
    }
}
