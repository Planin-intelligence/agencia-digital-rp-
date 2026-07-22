import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Publicar
// Nodes   : 6  |  Connections: 5
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// Extrair                            code
// PgPublicar                         postgres                   [creds]
// FormatarEmail                      code
// EnviarEmail                        emailSend                  [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → Extrair
//      → PgPublicar
//        → FormatarEmail
//          → EnviarEmail
//            → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Wu560O20pVjHGn2d',
    name: '[RP] Editorial - Publicar',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialPublicarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'abd72b16-41d5-47f5-ae5a-9193866ce4e6',
        webhookId: 'd9g8h706-c001-6724-009c-260g0393d10g',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'editorial/publicar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'd24f5906-4254-4bda-bcb4-61c2d8d482c0',
        name: 'Extrair',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [450, 300],
    })
    Extrair = {
        jsCode: `const j = $json;
const body = j.body || j;
const demanda_id = body.demanda_id || '';
const esc = (s) => String(s || '').replace(/'/g, "''");
return [{ json: { demanda_id: demanda_id, demanda_id_esc: esc(demanda_id) } }];`,
    };

    @node({
        id: 'a1f8732e-3638-47fb-b90d-ff460cfcdc1c',
        name: 'PG Publicar',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [650, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgPublicar = {
        operation: 'executeQuery',
        query: "UPDATE editorial_articles SET status='publicado' WHERE demanda_id='{{ $json.demanda_id_esc }}' RETURNING demanda_id, titulo, subtitulo, abertura, corpo, sobre, contato, hashtags",
        options: {},
    };

    @node({
        id: 'pub-format-001',
        name: 'Formatar Email',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [850, 300],
    })
    FormatarEmail = {
        jsCode: `// Pegar dados do artigo retornado pelo RETURNING
const items = $input.all();
let rows = [];
for (const item of items) {
  const j = item.json;
  if (j.rows && Array.isArray(j.rows)) rows = rows.concat(j.rows);
  else if (j.demanda_id) rows.push(j);
}

let corpo = [];
try { corpo = JSON.parse(rows[0]?.corpo || '[]'); } catch(e) {}
let hashtags = [];
try { hashtags = JSON.parse(rows[0]?.hashtags || '[]'); } catch(e) {}

const a = rows[0] || {};
const titulo = a.titulo || 'Artigo Publicado';
const demanda_id = a.demanda_id || $node['Extrair'].json.demanda_id;

const html = '<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:20px">' +
  '<div style="border-bottom:3px solid #2563eb;padding-bottom:16px;margin-bottom:24px">' +
    '<h1 style="font-size:22px;color:#111827;margin:0">' + titulo + '</h1>' +
    (a.subtitulo ? '<p style="font-size:16px;color:#6b7280;margin:8px 0 0">' + a.subtitulo + '</p>' : '') +
  '</div>' +
  (a.abertura ? '<p style="font-style:italic;color:#444;font-size:15px;margin-bottom:16px">' + a.abertura + '</p>' : '') +
  '<div style="font-size:15px;line-height:1.8;color:#374151">' +
    corpo.map(p => '<p style="margin:0 0 12px">' + p + '</p>').join('') +
  '</div>' +
  (a.sobre ? '<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"><p style="font-size:13px;color:#6b7280"><strong>Sobre:</strong> ' + a.sobre + '</p>' : '') +
  (a.contato ? '<p style="font-size:13px;color:#6b7280"><strong>Contato:</strong> ' + a.contato + '</p>' : '') +
  (hashtags.length ? '<p style="margin-top:16px">' + hashtags.map(h => '<span style="color:#2563eb">#' + h + '</span> ').join('') + '</p>' : '') +
  '<div style="border-top:1px solid #e5e7eb;margin-top:24px;padding-top:16px;font-size:12px;color:#9ca3af">' +
    '<p><strong>Agência Digital RP</strong> — Portal Editorial</p>' +
    '<p>Artigo ID: ' + demanda_id + '</p>' +
  '</div>' +
'</div>';

const text = titulo + '\\n\\n' +
  (a.abertura || '') + '\\n\\n' +
  corpo.map(p => p + '\\n').join('\\n') +
  (a.sobre ? '\\nSobre: ' + a.sobre : '') +
  (a.contato ? '\\nContato: ' + a.contato : '');

return [{ json: {
  demanda_id: demanda_id,
  titulo: titulo,
  email_html: html,
  email_text: text,
  email_to: 'rocha.livio@gmail.com'
}}];`,
    };

    @node({
        id: 'pub-email-001',
        webhookId: 'f3688aee-feda-4431-b09b-6154228145be',
        name: 'Enviar Email',
        type: 'n8n-nodes-base.emailSend',
        version: 2,
        position: [1050, 300],
        credentials: { smtp: { id: 'A7XXbP1lIslUSJxI', name: 'Gmail SMTP RP' } },
    })
    EnviarEmail = {
        fromEmail: 'rocha.livio@gmail.com',
        toEmail: '={{ $json.email_to }}',
        subject: '={{ "[Artigo Publicado] " + $json.titulo }}',
        html: '={{ $json.email_html }}',
        text: '={{ $json.email_text }}',
        options: {},
    };

    @node({
        id: '3874f7f4-1de4-4852-b3e2-824f64c95477',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [1250, 300],
    })
    Responder = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.Extrair.in(0));
        this.Extrair.out(0).to(this.PgPublicar.in(0));
        this.PgPublicar.out(0).to(this.FormatarEmail.in(0));
        this.FormatarEmail.out(0).to(this.EnviarEmail.in(0));
        this.EnviarEmail.out(0).to(this.Responder.in(0));
    }
}
