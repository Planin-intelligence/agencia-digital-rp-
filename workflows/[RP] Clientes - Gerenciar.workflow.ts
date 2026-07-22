import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Clientes - Gerenciar
// Nodes   : 5  |  Connections: 4
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PrepararQuery                      code
// ExecutarQuery                      postgres                   [creds]
// FormatarResposta                   code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PrepararQuery
//      → ExecutarQuery
//        → FormatarResposta
//          → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'qH75TMJ2HPuc7kJt',
    name: '[RP] Clientes - Gerenciar',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpClientesGerenciarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'cli-webhook-001',
        webhookId: 'clientes-gerenciar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'clientes/gerenciar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'cli-code-001',
        name: 'Preparar Query',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [480, 300],
    })
    PrepararQuery = {
        jsCode: `const body = $('Webhook').first().json.body || {};
const action = (body.action || 'listar').toLowerCase();

function esc(s) { return String(s || '').replace(/'/g, "''"); }

let sql = '';
let isSelect = false;
let errorMsg = '';

function fail(msg) {
  errorMsg = msg;
  sql = "SELECT '" + esc(msg) + "' AS _error, 0 AS _dummy";
}

if (action === 'listar') {
  isSelect = true;
  const filtro = body.cliente_id ? " WHERE cliente_id = '" + esc(body.cliente_id) + "'" : "";
  sql = "SELECT cliente_id, cliente_nome, email, keywords, is_admin, ativo, criado_em::text, atualizado_em::text FROM clientes_rp" + filtro + " ORDER BY is_admin DESC, cliente_nome ASC";

} else if (action === 'criar' || action === 'registrar') {
  if (!body.cliente_id || !body.cliente_nome || !body.email || !body.senha) {
    fail('Campos obrigatorios: cliente_id, cliente_nome, email, senha');
  } else {
    const isAdmin = action === 'criar' ? (body.is_admin === true) : false;
    sql = "INSERT INTO clientes_rp (cliente_id, cliente_nome, email, keywords, senha_hash, is_admin, ativo) VALUES ('" +
      esc(body.cliente_id) + "', '" + esc(body.cliente_nome) + "', '" + esc(body.email).toLowerCase() + "', '" +
      esc(body.keywords || '') + "', crypt('" + esc(body.senha) + "', gen_salt('bf')), " + isAdmin + ", true) RETURNING cliente_id, cliente_nome, email";
  }

} else if (action === 'atualizar') {
  if (!body.cliente_id) {
    fail('cliente_id e obrigatorio para atualizar');
  } else {
    const senhaClause = body.senha ? "crypt('" + esc(body.senha) + "', gen_salt('bf'))" : "senha_hash";
    sql = "UPDATE clientes_rp SET cliente_nome = '" + esc(body.cliente_nome || '') + "', email = '" + esc(body.email || '').toLowerCase() +
      "', keywords = '" + esc(body.keywords || '') + "', is_admin = " + (body.is_admin === true) +
      ", senha_hash = " + senhaClause + ", ativo = " + (body.ativo !== false) +
      ", atualizado_em = NOW() WHERE cliente_id = '" + esc(body.cliente_id) + "' AND is_admin = false RETURNING cliente_id";
  }

} else if (action === 'excluir') {
  if (!body.cliente_id) {
    fail('cliente_id e obrigatorio para excluir');
  } else {
    sql = "DELETE FROM clientes_rp WHERE cliente_id = '" + esc(body.cliente_id) + "' AND is_admin = false RETURNING cliente_id";
  }

} else {
  fail('Acao invalida: ' + action);
}

return [{ json: { sql: sql, action: action, isSelect: isSelect, errorMsg: errorMsg } }];`,
    };

    @node({
        id: 'cli-pg-001',
        name: 'Executar Query',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [710, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    ExecutarQuery = {
        operation: 'executeQuery',
        query: '={{ $json.sql }}',
        options: {},
    };

    @node({
        id: 'cli-code-002',
        name: 'Formatar Resposta',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [940, 300],
    })
    FormatarResposta = {
        jsCode: `const prep = $('Preparar Query').first().json;
if (prep.errorMsg) {
  return [{ json: { ok: false, error: prep.errorMsg } }];
}
const items = $input.all();
const action = prep.action;

if (action === 'listar') {
  return [{
    json: {
      ok: true,
      total: items.length,
      clientes: items.map(function(i) {
        return {
          cliente_id: i.json.cliente_id,
          cliente_nome: i.json.cliente_nome,
          email: i.json.email,
          keywords: i.json.keywords || '',
          is_admin: i.json.is_admin,
          ativo: i.json.ativo,
          criado_em: i.json.criado_em,
          atualizado_em: i.json.atualizado_em
        };
      })
    }
  }];
}

return [{
  json: {
    ok: true,
    action: action,
    cliente_id: items.length > 0 ? items[0].json.cliente_id : null,
    afetados: items.length
  }
}];`,
    };

    @node({
        id: 'cli-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1.5,
        position: [1170, 300],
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
        this.Webhook.out(0).to(this.PrepararQuery.in(0));
        this.PrepararQuery.out(0).to(this.ExecutarQuery.in(0));
        this.ExecutarQuery.out(0).to(this.FormatarResposta.in(0));
        this.FormatarResposta.out(0).to(this.Responder.in(0));
    }
}
