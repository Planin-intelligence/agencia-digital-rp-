import { workflow, node, links } from '@n8n-as-code/transformer';

@workflow({
    id: 'diag-sql-001',
    name: '[DIAG] SQL Query',
    active: false,
    isArchived: false,
    settings: {},
})
export class DiagSqlWorkflow {
    @node({
        id: 'diag-webhook-001',
        webhookId: 'diag-sql-webhook',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'diag/sql',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: 'diag-pg-001',
        name: 'PG',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [500, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    Pg = {
        operation: 'executeQuery',
        query: "SELECT ea.demanda_id, ea.titulo, ea.status as artigo_status, ed.cliente_nome, ed.status as demanda_status, ea.criado_em FROM editorial_articles ea LEFT JOIN editorial_demands ed ON ea.demanda_id = ed.demanda_id WHERE ed.cliente_nome LIKE 'Estresse-%' ORDER BY ea.criado_em DESC",
        options: {},
    };

    @node({
        id: 'diag-resp-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [700, 300],
    })
    Responder = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.Pg.in(0));
        this.Pg.out(0).to(this.Responder.in(0));
    }
}
