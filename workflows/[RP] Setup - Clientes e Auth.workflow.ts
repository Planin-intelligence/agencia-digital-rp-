import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Clientes e Auth
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// ExecutarSetup                      postgres                   [creds]
// FormatarResultado                  code
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → ExecutarSetup
//      → FormatarResultado
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'ORxRgSQHnRIRmISJ',
    name: '[RP] Setup - Clientes e Auth',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupClientesEAuthWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'setup-auth-webhook',
        webhookId: 'setup-clientes-auth-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'setup/clientes-auth',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'setup-auth-pg-001',
        name: 'Executar Setup',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [480, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    ExecutarSetup = {
        operation: 'executeQuery',
        query: `CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS clientes_rp (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT UNIQUE NOT NULL,
    cliente_nome TEXT NOT NULL,
    email TEXT,
    keywords TEXT,
    fontes TEXT,
    telegram_chat_id TEXT,
    config JSONB DEFAULT '{}',
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP DEFAULT NOW(),
    atualizado_em TIMESTAMP DEFAULT NOW()
);

ALTER TABLE clientes_rp ADD COLUMN IF NOT EXISTS senha_hash TEXT;
ALTER TABLE clientes_rp ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

INSERT INTO clientes_rp (cliente_id, cliente_nome, email, keywords, senha_hash, is_admin, ativo)
VALUES
  ('tech_solutions', 'Tech Solutions Brasil', 'contato@techsolutions.com.br', 'Tech Solutions,tecnologia Brasil,inovacao digital', crypt('tech123', gen_salt('bf')), false, true),
  ('ecoverde', 'EcoVerde Sustentavel', 'contato@ecoverde.com.br', 'EcoVerde,sustentabilidade,ESG Brasil', crypt('eco123', gen_salt('bf')), false, true),
  ('saude_plena', 'Saude Plena Clinica', 'contato@saudeplena.com.br', 'Saude Plena,clinica medica,saude digital', crypt('saude123', gen_salt('bf')), false, true),
  ('admin', 'Administrador RP', 'admin@agenciarp.com', '', crypt('admin123', gen_salt('bf')), true, true)
ON CONFLICT (cliente_id) DO UPDATE SET
  senha_hash = EXCLUDED.senha_hash,
  is_admin = EXCLUDED.is_admin,
  keywords = EXCLUDED.keywords,
  email = EXCLUDED.email,
  cliente_nome = EXCLUDED.cliente_nome,
  ativo = true,
  atualizado_em = NOW();

SELECT cliente_id, cliente_nome, email, is_admin, ativo FROM clientes_rp ORDER BY is_admin DESC, cliente_nome;`,
        options: {},
    };

    @node({
        id: 'setup-auth-code-001',
        name: 'Formatar Resultado',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [710, 300],
    })
    FormatarResultado = {
        jsCode: `const items = $input.all();
return [{
  json: {
    ok: true,
    mensagem: 'Setup concluido. Extensao pgcrypto, colunas senha_hash e is_admin adicionadas, 4 usuarios seedados.',
    total_usuarios: items.length,
    usuarios: items.map(i => ({
      cliente_id: i.json.cliente_id,
      cliente_nome: i.json.cliente_nome,
      email: i.json.email,
      is_admin: i.json.is_admin,
      ativo: i.json.ativo
    }))
  }
}];`,
    };

    @node({
        id: 'setup-auth-responder-001',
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
        this.Webhook.out(0).to(this.ExecutarSetup.in(0));
        this.ExecutarSetup.out(0).to(this.FormatarResultado.in(0));
        this.FormatarResultado.out(0).to(this.Responder.in(0));
    }
}
