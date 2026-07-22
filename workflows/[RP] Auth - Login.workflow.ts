import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Auth - Login
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// BuscarUsuario                      postgres                   [creds]
// FormatarResposta                   code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → BuscarUsuario
//      → FormatarResposta
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'i97kRgTVN5Smp8rm',
    name: '[RP] Auth - Login',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpAuthLoginWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'auth-login-webhook-001',
        webhookId: 'auth-login-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'auth/login',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'auth-login-pg-001',
        name: 'Buscar Usuario',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarUsuario = {
        operation: 'executeQuery',
        query: `SELECT
  COALESCE(MAX(cliente_id), '') AS cliente_id,
  COALESCE(MAX(cliente_nome), '') AS cliente_nome,
  COALESCE(MAX(email), '') AS email,
  COALESCE(MAX(keywords), '') AS keywords,
  COALESCE(BOOL_OR(is_admin), false) AS is_admin,
  COUNT(*)::int AS _found
FROM clientes_rp
WHERE email = '{{ ($json.body.email || "").trim().toLowerCase().replace(/'/g, "''") }}'
  AND senha_hash = crypt('{{ ($json.body.senha || "").replace(/'/g, "''") }}', senha_hash)
  AND ativo = true`,
        options: {},
    };

    @node({
        id: 'auth-login-code-001',
        name: 'Formatar Resposta',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [710, 300],
    })
    FormatarResposta = {
        jsCode: `const u = $input.first().json;
if (!u || u._found === 0 || !u.cliente_id) {
  return [{
    json: {
      ok: false,
      error: 'Email ou senha invalidos'
    }
  }];
}
return [{
  json: {
    ok: true,
    cliente_id: u.cliente_id,
    cliente_nome: u.cliente_nome,
    email: u.email,
    keywords: u.keywords || '',
    is_admin: u.is_admin === true || u.is_admin === true
  }
}];`,
    };

    @node({
        id: 'auth-login-responder-001',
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
        this.Webhook.out(0).to(this.BuscarUsuario.in(0));
        this.BuscarUsuario.out(0).to(this.FormatarResposta.in(0));
        this.FormatarResposta.out(0).to(this.Responder.in(0));
    }
}
