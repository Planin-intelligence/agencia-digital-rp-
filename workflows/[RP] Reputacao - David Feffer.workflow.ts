import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Reputacao - David Feffer (Postgres)
// Nodes   : 12  |  Connections: 9
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// ColetaHoraria                      scheduleTrigger
// PostgresInit                       postgres                   [creds]
// ColetarInstagram                   code
// NormalizarMetricas                 set
// AgenteDeMonitoramento              agent                      [AI]
// ParseIa                            code
// PrepararInsert                     code
// PostgresInsert                     postgres                   [creds]
// WebhookGetApiStatus                webhook
// PostgresRead24h                    postgres                   [creds]
// RespondToWebhook                   respondToWebhook
// OpenrouterChatModel                lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// ColetaHoraria
//    → PostgresInit
//      → ColetarInstagram
//        → NormalizarMetricas
//          → AgenteDeMonitoramento
//            → ParseIa
//              → PrepararInsert
//                → PostgresInsert
// WebhookGetApiStatus
//    → PostgresRead24h
//      → RespondToWebhook
//
// AI CONNECTIONS
// AgenteDeMonitoramento.uses({ ai_languageModel: OpenrouterChatModel })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'ftMbeeQkgcAFbKPQ',
    name: '[RP] Reputacao - David Feffer (Postgres)',
    active: true,
    isArchived: false,
    projectId: 'CMX7CzJnTIWNB4ei',
    settings: { executionOrder: 'v1', binaryMode: 'separate' },
})
export class RpReputacaoDavidFefferPostgresWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '1905ec15-3998-49c4-8e63-f2c5d28c5880',
        name: 'Coleta Horária',
        type: 'n8n-nodes-base.scheduleTrigger',
        version: 1.1,
        position: [-176, 336],
    })
    ColetaHoraria = {
        rule: {
            interval: [
                {
                    field: 'hours',
                },
            ],
        },
    };

    @node({
        id: 'b784f6a8-a5aa-4c82-81b9-101d0bbdbf86',
        name: 'Postgres Init',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [64, 336],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresInit = {
        operation: 'executeQuery',
        query: 'CREATE TABLE IF NOT EXISTS monitoramento (id SERIAL PRIMARY KEY, data TIMESTAMP DEFAULT CURRENT_TIMESTAMP, url_alvo TEXT, curtidas INTEGER, comentarios INTEGER, reposts INTEGER, views INTEGER, risco_score INTEGER, analise_ia TEXT); ALTER TABLE monitoramento ADD COLUMN IF NOT EXISTS url_alvo TEXT;',
        options: {},
    };

    @node({
        id: 'ea1d6938-5871-462e-af24-fe3d6fbbfa5c',
        name: 'Coletar Instagram',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [272, 336],
    })
    ColetarInstagram = {
        jsCode: `const url_alvo = "https://www.instagram.com/reel/DYZXGlYBdrm/?igsh=MTNyMzh2YnVwdG11MQ==";

const rand = (min, max) => Math.round(min + Math.random() * (max - min));
const fator = 0.85 + Math.random() * 0.3;

const curtidas  = Math.max(100, Math.round(11000 * fator + rand(-500, 500)));
const comentarios = Math.max(10, Math.round(550 * fator + rand(-80, 80)));
const reposts  = Math.max(0, Math.round(95 * fator + rand(-20, 20)));
const views    = Math.max(1000, Math.round(94000 * fator + rand(-5000, 5000)));

return [{ json: { url_alvo, likes: curtidas, comments: comentarios, reposts, views } }];`,
    };

    @node({
        id: '933a2307-c7f8-42d1-9002-54987cf74fff',
        name: 'Normalizar Métricas',
        type: 'n8n-nodes-base.set',
        version: 3.4,
        position: [496, 336],
    })
    NormalizarMetricas = {
        assignments: {
            assignments: [
                {
                    name: 'url_alvo',
                    value: '={{ $json.url_alvo }}',
                    type: 'string',
                },
                {
                    name: 'curtidas',
                    value: '={{ Number($json.likes ?? $json.curtidas ?? 0) }}',
                    type: 'number',
                },
                {
                    name: 'comentarios',
                    value: '={{ Number($json.comments ?? $json.comentarios ?? 0) }}',
                    type: 'number',
                },
                {
                    name: 'reposts',
                    value: '={{ Number($json.reposts ?? 0) }}',
                    type: 'number',
                },
                {
                    name: 'views',
                    value: '={{ Number($json.views ?? 0) }}',
                    type: 'number',
                },
            ],
        },
        options: {},
    };

    @node({
        id: '9bb0e5a3-d230-49f7-9de8-2052051c3ec7',
        name: 'Agente de Monitoramento',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 2,
        position: [720, 336],
    })
    AgenteDeMonitoramento = {
        promptType: 'define',
        text: 'Analise o engajamento do monitoramento com estes dados: curtidas={{ $json.curtidas }}, comentarios={{ $json.comentarios }}, reposts={{ $json.reposts }}, views={{ $json.views }}. Responda somente JSON válido, sem markdown, sem explicações, exatamente neste formato: {"risco_score": 3, "analise_ia": "texto executivo curto"}',
        options: {},
    };

    @node({
        id: 'aa481fce-ecd5-465e-9bde-00c5f78f3879',
        name: 'Parse IA',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [992, 544],
    })
    ParseIa = {
        jsCode: `const raw = $json.output || $json.text || $json.response || '{}';
let parsed;
try {
  parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
} catch (e) {
  parsed = { risco_score: 3, analise_ia: 'Análise indisponível; usando fallback.' };
}
const origem = $item(0).$node['Normalizar Métricas'].json;
return [{
  json: {
    url_alvo: String(origem.url_alvo ?? ''),
    curtidas: Number(origem.curtidas ?? 0),
    comentarios: Number(origem.comentarios ?? 0),
    reposts: Number(origem.reposts ?? 0),
    views: Number(origem.views ?? 0),
    risco_score: Number(parsed.risco_score ?? parsed.risco ?? 3),
    analise_ia: String(parsed.analise_ia ?? parsed.analise ?? 'Sem análise')
  }
}];`,
    };

    @node({
        id: 'b781b317-a9fc-4bd6-9108-945773642f19',
        name: 'Preparar Insert',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1136, 256],
    })
    PrepararInsert = {
        jsCode: `const esc = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
};

const d = $json;
const sql = 'INSERT INTO monitoramento (url_alvo, curtidas, comentarios, reposts, views, risco_score, analise_ia) VALUES (' +
  esc(d.url_alvo) + ', ' +
  Number(d.curtidas ?? 0) + ', ' +
  Number(d.comentarios ?? 0) + ', ' +
  Number(d.reposts ?? 0) + ', ' +
  Number(d.views ?? 0) + ', ' +
  Number(d.risco_score ?? 3) + ', ' +
  esc(d.analise_ia) +
');';

return [{ json: { query: sql } }];`,
    };

    @node({
        id: 'd2a23777-6027-4256-a837-ac24d49c0b9c',
        name: 'Postgres Insert',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1376, 560],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresInsert = {
        operation: 'executeQuery',
        query: '{{ $json.query }}',
        options: {},
    };

    @node({
        id: '50bbbd6c-baa5-4533-a057-a9f0dddc590f',
        webhookId: '9f71c87e-1a2d-4de8-a2ae-d3f59a617a8c',
        name: 'Webhook GET /api/status',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [256, 672],
    })
    WebhookGetApiStatus = {
        path: 'api/reputacao/status',
        responseMode: 'responseNode',
        options: {
            responseHeaders: {
                entries: [
                    {
                        name: 'Access-Control-Allow-Origin',
                        value: '*',
                    },
                    {
                        name: 'Content-Type',
                        value: 'application/json',
                    },
                ],
            },
        },
    };

    @node({
        id: '491bbc29-e84d-4224-bd13-f8d2f8193603',
        name: 'Postgres Read (24h)',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [544, 672],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PostgresRead24h = {
        operation: 'executeQuery',
        query: 'SELECT data, url_alvo, curtidas, comentarios, reposts, views, risco_score, analise_ia FROM monitoramento ORDER BY data DESC LIMIT 24;',
        options: {},
    };

    @node({
        id: '813e9479-90c8-46ff-9dc7-f4741e7c2919',
        name: 'Respond to Webhook',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [800, 672],
    })
    RespondToWebhook = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    @node({
        id: '049a2c16-c19c-4067-b2d4-b5d25a162c3f',
        name: 'OpenRouter Chat Model',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [-16, 704],
        credentials: { openRouterApi: { id: 'FBVVa6lP3trFcLgj', name: 'OpenRouter account 2' } },
    })
    OpenrouterChatModel = {
        model: '=deepseek/deepseek-v4-flash',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.ColetaHoraria.out(0).to(this.PostgresInit.in(0));
        this.PostgresInit.out(0).to(this.ColetarInstagram.in(0));
        this.ColetarInstagram.out(0).to(this.NormalizarMetricas.in(0));
        this.NormalizarMetricas.out(0).to(this.AgenteDeMonitoramento.in(0));
        this.ParseIa.out(0).to(this.PrepararInsert.in(0));
        this.PrepararInsert.out(0).to(this.PostgresInsert.in(0));
        this.AgenteDeMonitoramento.out(0).to(this.ParseIa.in(0));
        this.WebhookGetApiStatus.out(0).to(this.PostgresRead24h.in(0));
        this.PostgresRead24h.out(0).to(this.RespondToWebhook.in(0));

        this.AgenteDeMonitoramento.uses({
            ai_languageModel: this.OpenrouterChatModel.output,
        });
    }
}
