import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Release - Distribuicao Segmentada
// Nodes   : 9  |  Connections: 4
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// WebhookReceber                     webhook
// ValidarApiKey                      code
// ValidarPayload                     code
// AprimorarReleaseIa                 agent
// FormatarRelease                    code
// LoopContatos                       splitInBatches
// EnviarEmailRelease                 emailSend                  [creds]
// RegistrarEnvio                     code
// OpenrouterTier                     lmChatOpenRouter           [creds]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// WebhookReceber
//    → ValidarApiKey
//      → ValidarPayload
//        → AprimorarReleaseIa
//          → FormatarRelease
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'rEpcifFMWMZCvviS',
    name: '[RP] Release - Distribuicao Segmentada',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReleaseDistribuicaoSegmentadaWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '2a5a6933-e8e9-4cd6-8bab-92edc9a1ef5b',
        webhookId: '28fcc7e7-85f7-4976-861a-eb999ec74c43',
        name: 'Webhook Receber',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    WebhookReceber = {
        httpMethod: 'POST',
        path: 'release/enviar',
        responseMode: 'responseNode',
        responseData: 'all',
        options: {},
    };

    @node({
        id: '9f8e7d6c-5b4a-3c2d-1e0f-a9b8c7d6e5f4',
        name: 'Validar API Key',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [400, 300],
    })
    ValidarApiKey = {
        jsCode: `const headers = $input.first().json.headers || {};
const apiKey = headers['x-api-key'] || headers['X-Api-Key'] || '';
const VALID_KEY = 'K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5';
if (apiKey !== VALID_KEY) {
    throw new Error('API Key invalida');
}
return $input.all();`,
    };

    @node({
        id: 'd07e32a8-e1dd-494e-af42-a906d4f92032',
        name: 'Validar Payload',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [520, 300],
    })
    ValidarPayload = {
        jsCode: `const dados = $json;

if (!dados.cliente_nome || !dados.titulo || !dados.conteudo) {
  return [{ json: { erro: 'Campos obrigatorios: cliente_nome, titulo, conteudo', status: 400 } }];
}

const segmentos = {
  tecnologia: ['tech@jornal.com', 'ti@portal.com', 'startup@blog.com'],
  negocios: ['economia@jornal.com', 'financas@portal.com', 'mercado@blog.com'],
  entretenimento: ['cultura@jornal.com', 'show@portal.com'],
  esportes: ['esporte@jornal.com', 'futebol@blog.com'],
  saude: ['saude@jornal.com', 'bemestar@portal.com'],
  geral: ['redacao@jornal.com', 'noticias@portal.com', 'editoria@blog.com']
};

const segmentoAlvo = dados.segmento || 'geral';
const contatos = segmentos[segmentoAlvo] || segmentos.geral;

return [{
  json: {
    cliente_nome: dados.cliente_nome,
    cliente_email: dados.cliente_email || 'cliente@email.com',
    titulo: dados.titulo,
    conteudo: dados.conteudo,
    segmento: segmentoAlvo,
    contatos: contatos,
    data_envio: new Date().toISOString(),
    status: 'validado'
  }
}];`,
    };

    @node({
        id: 'cbe34311-89d5-4a23-b0ff-759688d1a503',
        name: 'Aprimorar Release IA',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 1,
        position: [790, 300],
    })
    AprimorarReleaseIa = {
        promptType: 'define',
        text: `Voce e um assessor de imprensa senior. Aprimore este press release para o cliente {{ $json.cliente_nome }}.

TITULO ORIGINAL: {{ $json.titulo }}
CONTEUDO: {{ $json.conteudo }}

Responda JSON valido:
{
  "titulo_aprimorado": "titulo jornalistico otimizado para SEO",
  "subtitulo": "subtitulo informativo",
  "corpo": "texto completo em portugues, formato jornalistico, com citacoes, dados e contato ao final",
  "hashtags": ["#tag1", "#tag2"],
  "sugestoes_imagem": "descricao da imagem sugerida"
}`,
        options: {},
    };

    @node({
        id: '447e06ce-f3f3-49f7-9cb7-4a7bff8788cb',
        name: 'Formatar Release',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1060, 300],
    })
    FormatarRelease = {
        jsCode: `let raw = $json.output || $json.text || $json.response || '{}';
if (typeof raw !== 'string') raw = JSON.stringify(raw);
// Remove markdown fences
raw = raw.replace(/^\`\`\`(?:json)?\\s*/m, '').replace(/\\s*\`\`\`\\s*$/m, '');
const s = raw.indexOf('{'); const el = raw.lastIndexOf('}');
if (s !== -1 && el > s) raw = raw.substring(s, el + 1);
let ia;
try { ia = JSON.parse(raw); }
catch(e) { ia = { titulo_aprimorado: '', subtitulo: '', corpo: '', hashtags: [] }; }

const dados = $item(0).$node['Validar Payload'].json;

const releaseHtml = \`<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family:Georgia,'Times New Roman',serif;max-width:600px;margin:0 auto;padding:20px">
  <div style="border-bottom:3px solid #2563eb;padding-bottom:16px;margin-bottom:24px">
    <h1 style="font-size:22px;color:#111827;margin:0">\${ia.titulo_aprimorado || dados.titulo}</h1>
    \${ia.subtitulo ? '<p style="font-size:16px;color:#6b7280;margin:8px 0 0">' + ia.subtitulo + '</p>' : ''}
  </div>
  <div style="font-size:15px;line-height:1.8;color:#374151">
    \${(ia.corpo || dados.conteudo || '').replace(/\\n/g, '<br>')}
  </div>
  <div style="border-top:1px solid #e5e7eb;margin-top:24px;padding-top:16px;font-size:12px;color:#9ca3af">
    <p><strong>Fonte:</strong> \${dados.cliente_nome}</p>
    <p><strong>Contato:</strong> \${dados.cliente_email}</p>
    <p><strong>Data:</strong> \${new Date(dados.data_envio).toLocaleDateString('pt-BR')}</p>
  </div>
</body></html>\`;

// Retornar um item por destinatário (inclui email do próprio cliente)
const todos = [dados.cliente_email, ...(dados.contatos || [])].filter(Boolean);
return todos.map(function(email) {
  return { json: {
    cliente_nome: dados.cliente_nome,
    titulo: ia.titulo_aprimorado || dados.titulo,
    release_html: releaseHtml,
    contato: email,
    segmento: dados.segmento,
    data_envio: dados.data_envio
  }};
});`,
    };

    @node({
        id: '36d3d722-21d2-4d29-831b-456bc1a50937',
        name: 'Loop Contatos',
        type: 'n8n-nodes-base.splitInBatches',
        version: 1,
        position: [1330, 300],
    })
    LoopContatos = {
        batchSize: 1,
        options: {},
    };

    @node({
        id: '192cb9be-a500-4132-8757-11e8652de051',
        webhookId: '579c1a4e-84e8-4143-918c-dff4f794334b',
        name: 'Enviar Email Release',
        type: 'n8n-nodes-base.emailSend',
        version: 1,
        position: [1600, 300],
        credentials: { smtp: { id: 'A7XXbP1lIslUSJxI', name: 'Gmail SMTP RP' } },
    })
    EnviarEmailRelease = {
        fromEmail: 'rocha.livio@gmail.com',
        toEmail: '={{ $json.contato }}',
        subject: '={{ "[Release] " + $json.titulo }}',
        html: '={{ $json.release_html }}',
        text: '',
        options: {},
    };

    @node({
        id: '21f6b799-ffd6-42f9-95ea-cdc1946593ba',
        name: 'Registrar Envio',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1600, 500],
    })
    RegistrarEnvio = {
        jsCode: `const item = $input.first().json;
return [{
  json: {
    contato: item.contato,
    cliente: item.cliente_nome,
    titulo: item.titulo,
    enviado_em: new Date().toISOString(),
    status: 'enviado'
  }
}];`,
    };

    @node({
        id: 'b37d0bc3-b5ed-42f1-b1d1-1132b2a85da1',
        name: 'OpenRouter Tier',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [790, 500],
        credentials: { openRouterApi: { id: 'FBVVa6lP3trFcLgj', name: 'OpenRouter account 2' } },
    })
    OpenrouterTier = {
        model: '=nvidia/nemotron-3-super-120b-a12b:free',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.WebhookReceber.out(0).to(this.ValidarApiKey.in(0));
        this.ValidarApiKey.out(0).to(this.ValidarPayload.in(0));
        this.ValidarPayload.out(0).to(this.AprimorarReleaseIa.in(0));
        this.AprimorarReleaseIa.out(0).to(this.FormatarRelease.in(0));
    }
}
