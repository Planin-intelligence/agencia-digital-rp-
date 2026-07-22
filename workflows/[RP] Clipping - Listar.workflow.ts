import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Clipping - Listar
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// CriarTabela                        postgres                   [creds]
// BuscarClipping                     postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → CriarTabela
//      → BuscarClipping
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'xgCCU2Q7iOimihaq',
    name: '[RP] Clipping - Listar',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpClippingListarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'cl-webhook-001',
        webhookId: 'a1b2c3d4-e5f6-7890-abcd-clipping00001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'clipping/listar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'cl-create-001',
        name: 'Criar Tabela',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [450, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    CriarTabela = {
        operation: 'executeQuery',
        query: `CREATE TABLE IF NOT EXISTS clipping (
  id SERIAL PRIMARY KEY,
  cliente_id TEXT,
  cliente_nome TEXT,
  titulo TEXT,
  link TEXT UNIQUE,
  fonte TEXT,
  publicado_em TIMESTAMP,
  descricao TEXT,
  sentimento TEXT,
  relevancia INTEGER,
  impacto TEXT,
  categoria TEXT,
  resumo_ia TEXT,
  acao TEXT,
  tags TEXT,
  coletado_em TIMESTAMP DEFAULT NOW(),
  analisado_em TIMESTAMP DEFAULT NOW()
)`,
        options: {},
    };

    @node({
        id: 'cl-pg-001',
        name: 'Buscar Clipping',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [650, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarClipping = {
        operation: 'executeQuery',
        query: `SELECT COALESCE(
  json_agg(c ORDER BY c.coletado_em DESC),
  '[]'::json
) AS _result
FROM (
  SELECT id, cliente_id, cliente_nome, titulo, link, fonte,
    publicado_em::text, descricao, sentimento, relevancia,
    impacto, categoria, resumo_ia, acao, tags,
    coletado_em::text, analisado_em::text
  FROM clipping
  WHERE '{{ ($("Webhook").first().json.query.cliente_id || "").replace(/'/g, "''") }}' = ''
     OR cliente_id = '{{ ($("Webhook").first().json.query.cliente_id || "").replace(/'/g, "''") }}'
  LIMIT 100
) c`,
        options: {},
    };

    @node({
        id: 'cl-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [850, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($json._result) }}',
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
        this.Webhook.out(0).to(this.CriarTabela.in(0));
        this.CriarTabela.out(0).to(this.BuscarClipping.in(0));
        this.BuscarClipping.out(0).to(this.Responder.in(0));
    }
}
