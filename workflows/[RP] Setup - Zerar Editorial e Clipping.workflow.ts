import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Zerar Editorial e Clipping
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// ExecutarTruncate                   postgres                   [creds]
// FormatarResultado                  code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → ExecutarTruncate
//      → FormatarResultado
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'dbpQgkZ1SzVcqliE',
    name: '[RP] Setup - Zerar Editorial e Clipping',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupZerarEditorialEClippingWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'setup-zerar-webhook-001',
        webhookId: 'setup-zerar-editorial-clipping-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'setup/zerar-editorial-clipping',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'setup-zerar-pg-001',
        name: 'Executar Truncate',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    ExecutarTruncate = {
        operation: 'executeQuery',
        query: `TRUNCATE TABLE editorial_audit_log, editorial_articles, editorial_briefings, editorial_demands RESTART IDENTITY CASCADE;
TRUNCATE TABLE clipping RESTART IDENTITY;

SELECT
  (SELECT COUNT(*) FROM editorial_demands) AS demands_restantes,
  (SELECT COUNT(*) FROM editorial_articles) AS articles_restantes,
  (SELECT COUNT(*) FROM editorial_audit_log) AS audit_restantes,
  (SELECT COUNT(*) FROM editorial_briefings) AS briefings_restantes,
  (SELECT COUNT(*) FROM clipping) AS clipping_restantes,
  (SELECT COUNT(*) FROM clientes_rp) AS clientes_preservados;`,
        options: {},
    };

    @node({
        id: 'setup-zerar-code-001',
        name: 'Formatar Resultado',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [710, 300],
    })
    FormatarResultado = {
        jsCode: `const r = $input.first().json;
return [{
  json: {
    ok: true,
    mensagem: 'Tabelas editorial e clipping zeradas com sucesso.clientes_rp preservado.',
    tabelas_zeradas: ['editorial_demands', 'editorial_articles', 'editorial_audit_log', 'editorial_briefings', 'clipping'],
    contagem_apos_zerar: {
      demands_restantes: r.demands_restantes,
      articles_restantes: r.articles_restantes,
      audit_restantes: r.audit_restantes,
      briefings_restantes: r.briefings_restantes,
      clipping_restantes: r.clipping_restantes,
      clientes_preservados: r.clientes_preservados
    }
  }
}];`,
    };

    @node({
        id: 'setup-zerar-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1.5,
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
        this.Webhook.out(0).to(this.ExecutarTruncate.in(0));
        this.ExecutarTruncate.out(0).to(this.FormatarResultado.in(0));
        this.FormatarResultado.out(0).to(this.Responder.in(0));
    }
}
