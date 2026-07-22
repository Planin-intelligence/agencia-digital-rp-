import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Releases - Editar
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// PrepararUpdate                     code
// ExecutarUpdate                     postgres                   [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → PrepararUpdate
//      → ExecutarUpdate
//        → Responder
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Aui8bFoBeUz1YXob',
    name: '[RP] Releases - Editar',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleasesEditarWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'rel-edit-webhook-001',
        webhookId: 'releases-editar-001',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'releases/editar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'rel-edit-code-001',
        name: 'Preparar Update',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [480, 300],
    })
    PrepararUpdate = {
        jsCode: `const body = $('Webhook').first().json.body || {};
if (!body.id) {
  return [{ json: { _error: 'id e obrigatorio', sql: "SELECT 'id obrigatorio' AS _error, 0 AS _dummy" } }];
}

function esc(s) { return String(s || '').replace(/'/g, "''"); }

const id = parseInt(body.id, 10);
const titulo = esc(body.titulo || '');
const subtitulo = esc(body.subtitulo || '');
const abertura = esc(body.abertura || '');
const corpo = esc(JSON.stringify(Array.isArray(body.corpo) ? body.corpo : []));
const sobre = esc(body.sobre || '');
const contato = esc(body.contato || '');
const hashtags = esc(JSON.stringify(Array.isArray(body.hashtags) ? body.hashtags : []));
const portavoz = esc(body.portavoz || '');

// Reconstruir release_texto e release_html
const corpoArr = Array.isArray(body.corpo) ? body.corpo : [];
const hashtagsArr = Array.isArray(body.hashtags) ? body.hashtags : [];

const release_texto = (body.titulo || '') + '\\n\\n' +
  (body.subtitulo ? body.subtitulo + '\\n\\n' : '') +
  (body.abertura ? body.abertura + '\\n\\n' : '') +
  corpoArr.map(function(p) { return p + '\\n'; }).join('\\n') +
  (body.sobre ? '\\nSobre: ' + body.sobre + '\\n' : '') +
  (body.contato ? 'Contato: ' + body.contato + '\\n' : '') +
  (hashtagsArr.length ? '\\n' + hashtagsArr.map(function(h) { return h.startsWith('#') ? h : '#' + h; }).join(' ') : '');

const release_html = '<h1>' + (body.titulo || '') + '</h1>' +
  (body.subtitulo ? '<h2 style="color:#555">' + body.subtitulo + '</h2>' : '') +
  (body.abertura ? '<p style="font-style:italic;color:#444">' + body.abertura + '</p>' : '') +
  corpoArr.map(function(p) { return '<p>' + p + '</p>'; }).join('') +
  (body.sobre ? '<hr><p><strong>Sobre:</strong> ' + body.sobre + '</p>' : '') +
  (body.contato ? '<p><strong>Contato:</strong> ' + body.contato + '</p>' : '') +
  (hashtagsArr.length ? '<p>' + hashtagsArr.map(function(h) {
    var tag = h.startsWith('#') ? h : '#' + h;
    return '<span style="color:#6c5ce7">' + tag + '</span> ';
  }).join('') + '</p>' : '');

const sql = "UPDATE releases SET " +
  "titulo = '" + titulo + "', " +
  "subtitulo = '" + subtitulo + "', " +
  "abertura = '" + abertura + "', " +
  "corpo = '" + corpo + "', " +
  "sobre = '" + sobre + "', " +
  "contato = '" + contato + "', " +
  "hashtags = '" + hashtags + "', " +
  "portavoz = '" + portavoz + "', " +
  "release_texto = '" + esc(release_texto) + "', " +
  "release_html = '" + esc(release_html) + "' " +
  "WHERE id = " + id + " RETURNING id, titulo, status";

return [{ json: { sql: sql, id: id } }];`,
    };

    @node({
        id: 'rel-edit-pg-001',
        name: 'Executar Update',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [700, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    ExecutarUpdate = {
        operation: 'executeQuery',
        query: '={{ $json.sql }}',
        options: {},
    };

    @node({
        id: 'rel-edit-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [940, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody:
            '={{ JSON.stringify({ ok: true, id: $json.id, titulo: $json.titulo, status: $json.status, mensagem: "Release atualizado com sucesso." }) }}',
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
        this.Webhook.out(0).to(this.PrepararUpdate.in(0));
        this.PrepararUpdate.out(0).to(this.ExecutarUpdate.in(0));
        this.ExecutarUpdate.out(0).to(this.Responder.in(0));
    }
}
