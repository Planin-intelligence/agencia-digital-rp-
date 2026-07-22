import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Clipping - Monitoramento de Midia
// Nodes   : 12  |  Connections: 10
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// WebhookColeta                      webhook
// BuscarCliente                      postgres                   [creds]
// CarregarUrl                        code
// ColetarRss                         rssFeedRead
// Deduplicar                         code
// AgenteAnaliseIa                    agent                      [AI]
// OpenrouterTier                     lmChatOpenRouter           [creds] [ai_languageModel]
// ParseAnalise                       code
// SalvarPostgres                     postgres                   [creds]
// GerarBriefing                      code
// EnviarBriefing                     emailSend                  [creds]
// Responder                          respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// WebhookColeta
//    → BuscarCliente
//      → CarregarUrl
//        → ColetarRss
//          → Deduplicar
//            → AgenteAnaliseIa
//              → ParseAnalise
//                → SalvarPostgres
//                → GerarBriefing
//                  → Responder
//                    → EnviarBriefing
//
// AI CONNECTIONS
// AgenteAnaliseIa.uses({ ai_languageModel: OpenrouterTier })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Ju75B17BJxyQc1OC',
    name: '[RP] Clipping - Monitoramento de Midia',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpClippingMonitoramentoDeMidiaWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'cl-mon-webhook-001',
        webhookId: 'clipping-coleta-001',
        name: 'Webhook Coleta',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [80, 300],
    })
    WebhookColeta = {
        httpMethod: 'POST',
        path: 'clipping/coletar',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: 'a795ce54-6adf-4733-afa8-571e62408e99',
        name: 'Buscar Cliente',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [300, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarCliente = {
        operation: 'executeQuery',
        query: `SELECT
  COALESCE(MAX(cliente_id), 'cliente_padrao') AS cliente_id,
  COALESCE(MAX(cliente_nome), 'Cliente Padrao') AS cliente_nome,
  COALESCE(MAX(email), 'rocha.livio@gmail.com') AS email,
  COALESCE(MAX(keywords), 'empresa,marca,CEO') AS keywords
FROM clientes_rp
WHERE cliente_id = '{{ ($json.body.cliente_id || "cliente_padrao").replace(/'/g, "''") }}'
  AND ativo = true`,
        options: {},
    };

    @node({
        id: 'a795ce54-6adf-4733-afa8-571e62408e98',
        name: 'Carregar URL',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [520, 300],
    })
    CarregarUrl = {
        jsCode: `const row = $input.first().json;
const keywords = (row.keywords || 'empresa,marca,CEO').split(',').map(k => k.trim()).filter(Boolean);
const q = encodeURIComponent(keywords.join(' OR '));
return [{
  json: {
    cliente_id: row.cliente_id || 'cliente_padrao',
    cliente_nome: row.cliente_nome || 'Cliente Padrao',
    email: row.email || 'rocha.livio@gmail.com',
    keywords: keywords,
    fontes: [
      { nome: 'Google News', url: 'https://news.google.com/rss/search?q=' + q + '&hl=pt-BR&gl=BR&ceid=BR:pt-pt' }
    ]
  }
}];`,
    };

    @node({
        id: '7639772f-d2f0-4428-a4d4-03bfba536914',
        name: 'Coletar RSS',
        type: 'n8n-nodes-base.rssFeedRead',
        version: 1.2,
        position: [740, 300],
    })
    ColetarRss = {
        url: '={{ $json.fontes[0].url }}',
        options: {},
    };

    @node({
        id: '6577226d-3012-4667-a922-10df01a233da',
        name: 'Deduplicar',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [960, 300],
    })
    Deduplicar = {
        jsCode: `const cliente = $('Carregar URL').first().json;
const items = $input.all();
const vistos = new Set();

return items.filter(item => {
  const link = item.json.link || item.json.url || item.json.guid || '';
  if (vistos.has(link)) return false;
  vistos.add(link);
  return true;
}).slice(0, 3).map(item => ({
  json: {
    cliente_id: cliente.cliente_id,
    cliente_nome: cliente.cliente_nome,
    cliente_email: cliente.email,
    keywords: cliente.keywords,
    titulo: item.json.title || 'Sem titulo',
    link: item.json.link || item.json.url || '',
    fonte: (item.json.source && item.json.source.title) || item.json.feedUrl || 'Desconhecida',
    publicado_em: item.json.pubDate || item.json.isoDate || new Date().toISOString(),
    descricao: (item.json.contentSnippet || item.json.description || '').substring(0, 500),
    coletado_em: new Date().toISOString()
  }
}));`,
    };

    @node({
        id: 'ebbd4247-b329-47c4-ac0e-c851550f9be6',
        name: 'Agente Analise IA',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 3.1,
        position: [1180, 300],
    })
    AgenteAnaliseIa = {
        promptType: 'define',
        text: `Voce e um analista de RP senior. Analise esta noticia para o cliente {{ $json.cliente_nome }}.

TITULO: {{ $json.titulo }}
FONTE: {{ $json.fonte }}
DESCRICAO: {{ $json.descricao }}

Classifique respondendo SOMENTE JSON valido (sem markdown, sem texto antes ou depois):
{
  "sentimento": "positivo|negativo|neutro",
  "relevancia": 1 a 5,
  "impacto": "baixo|medio|alto",
  "categoria": "negocio|produto|concorrencia|setor|outro",
  "resumo": "resumo em portugues de 1 frase",
  "acao_recomendada": "monitorar|compartilhar|responder|crise",
  "tags": ["tag1", "tag2"]
}`,
        hasOutputParser: false,
        needsFallback: false,
        options: {},
    };

    @node({
        id: 'a93fbf9b-c259-4b3b-99c6-4307db664ae1',
        name: 'OpenRouter Tier',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [1180, 540],
        credentials: { openRouterApi: { id: 'MUrdWM0NTaEFJaQf', name: 'OpenRouter free' } },
    })
    OpenrouterTier = {
        model: '=nvidia/nemotron-3-super-120b-a12b:free',
        options: {},
    };

    @node({
        id: '4d3c3808-4c09-4d16-8550-56b30719c5fb',
        name: 'Parse Analise',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1400, 300],
    })
    ParseAnalise = {
        jsCode: `const dedupItems = $('Deduplicar').all().map(i => i.json);
const inputs = $input.all();

return inputs.map((inputItem, idx) => {
  const origem = dedupItems[idx] || {};
  let raw = inputItem.json.output || inputItem.json.text || inputItem.json.response || '{}';
  if (typeof raw !== 'string') raw = JSON.stringify(raw);
  raw = raw.replace(/^\`\`\`(?:json)?\\s*/m, '').replace(/\\s*\`\`\`\\s*$/m, '');
  const start = raw.indexOf('{'); const end = raw.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) raw = raw.substring(start, end + 1);
  else raw = '{}';
  let ia;
  try { ia = JSON.parse(raw); }
  catch (e) {
    ia = { sentimento: 'neutro', relevancia: 1, impacto: 'baixo', categoria: 'outro',
           resumo: 'Falha ao analisar', acao_recomendada: 'monitorar', tags: [] };
  }
  return {
    json: {
      cliente_id: origem.cliente_id,
      cliente_nome: origem.cliente_nome,
      cliente_email: origem.cliente_email,
      titulo: origem.titulo,
      link: origem.link,
      fonte: origem.fonte,
      publicado_em: origem.publicado_em,
      descricao: origem.descricao,
      sentimento: ia.sentimento || 'neutro',
      relevancia: Number(ia.relevancia ?? 1),
      impacto: ia.impacto || 'baixo',
      categoria: ia.categoria || 'outro',
      resumo_ia: ia.resumo || (origem.descricao || '').substring(0, 100),
      acao: ia.acao_recomendada || 'monitorar',
      tags: Array.isArray(ia.tags) ? ia.tags.join(', ') : '',
      coletado_em: origem.coletado_em,
      analisado_em: new Date().toISOString()
    }
  };
});`,
    };

    @node({
        id: 'c664f424-3600-4c99-b549-5ae591f55acb',
        name: 'Salvar Postgres',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1620, 180],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    SalvarPostgres = {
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
);

INSERT INTO clipping (cliente_id, cliente_nome, titulo, link, fonte, publicado_em, descricao, sentimento, relevancia, impacto, categoria, resumo_ia, acao, tags)
VALUES (
  '{{ $json.cliente_id }}',
  '{{ $json.cliente_nome }}',
  '{{ ($json.titulo || '').replace(/'/g, "''") }}',
  '{{ ($json.link || '').replace(/'/g, "''") }}',
  '{{ ($json.fonte || '').replace(/'/g, "''") }}',
  '{{ $json.publicado_em }}',
  '{{ ($json.descricao || '').replace(/'/g, "''") }}',
  '{{ $json.sentimento }}',
  {{ $json.relevancia }},
  '{{ $json.impacto }}',
  '{{ $json.categoria }}',
  '{{ ($json.resumo_ia || '').replace(/'/g, "''") }}',
  '{{ $json.acao }}',
  '{{ ($json.tags || '').replace(/'/g, "''") }}'
)
ON CONFLICT (link) DO UPDATE SET
  titulo = EXCLUDED.titulo,
  sentimento = EXCLUDED.sentimento,
  relevancia = EXCLUDED.relevancia,
  analisado_em = NOW()
RETURNING id;`,
        options: {},
    };

    @node({
        id: 'f76562b9-01e4-4cc9-95c7-26888710e3c5',
        name: 'Gerar Briefing',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1840, 300],
    })
    GerarBriefing = {
        jsCode: `const items = $input.all();
if (!items || items.length === 0) {
  return [{
    json: {
      cliente_id: $('Carregar URL').first().json.cliente_id,
      cliente_nome: $('Carregar URL').first().json.cliente_nome,
      cliente_email: $('Carregar URL').first().json.email,
      total_noticias: 0,
      positivas: 0,
      negativas: 0,
      alto_impacto: 0,
      periodo: 'sob demanda',
      html: '<p>Nenhuma noticia encontrada para os termos buscados.</p>',
      noticias: []
    }
  }];
}

const cliente = items[0].json;
const positivas = items.filter(i => i.json.sentimento === 'positivo');
const negativas = items.filter(i => i.json.sentimento === 'negativo');
const altoImpacto = items.filter(i => i.json.relevancia >= 4);

function cor(s) { return s === 'positivo' ? '#22c55e' : s === 'negativo' ? '#ef4444' : '#6b7280'; }
function icone(s) { return s === 'positivo' ? '▲' : s === 'negativo' ? '▼' : '◆'; }

const noticiasHtml = items.map(i => {
  const d = i.json;
  return [
    '<tr>',
    '<td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:center">',
    '<span style="color:' + cor(d.sentimento) + ';font-weight:bold;font-size:18px">' + icone(d.sentimento) + '</span>',
    '</td>',
    '<td style="padding:12px;border-bottom:1px solid #e5e7eb">',
    '<a href="' + d.link + '" style="color:#2563eb;text-decoration:none;font-weight:500">' + d.titulo + '</a>',
    '<div style="color:#6b7280;font-size:12px;margin-top:4px">' + d.fonte + ' • ' + new Date(d.publicado_em).toLocaleDateString('pt-BR') + '</div>',
    '<div style="color:#374151;font-size:13px;margin-top:4px">' + d.resumo_ia + '</div>',
    '<div style="margin-top:6px">',
    '<span style="background:' + cor(d.sentimento) + '20;color:' + cor(d.sentimento) + ';padding:2px 8px;border-radius:4px;font-size:11px">' + d.sentimento + '</span>',
    '<span style="background:#f3f4f6;color:#374151;padding:2px 8px;border-radius:4px;font-size:11px;margin-left:4px">Relevancia: ' + d.relevancia + '/5</span>',
    '<span style="background:#f3f4f6;color:#374151;padding:2px 8px;border-radius:4px;font-size:11px;margin-left:4px">' + d.categoria + '</span>',
    '<span style="background:#dbeafe;color:#1e40af;padding:2px 8px;border-radius:4px;font-size:11px;margin-left:4px">' + d.acao + '</span>',
    '</div>',
    '</td></tr>'
  ].join('');
}).join('');

const html = [
  '<!DOCTYPE html><html><head><meta charset="utf-8"></head>',
  '<body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#f9fafb;margin:0;padding:0">',
  '<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px">',
  '<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden">',
  '<tr><td style="background:linear-gradient(135deg,#2563eb,#7c3aed);padding:32px;text-align:center">',
  '<h1 style="color:#fff;margin:0;font-size:24px">Briefing de Midia</h1>',
  '<p style="color:#93c5fd;margin:8px 0 0;font-size:14px">' + cliente.cliente_nome + ' • ' + new Date().toLocaleDateString('pt-BR') + '</p>',
  '</td></tr>',
  '<tr><td style="padding:24px">',
  '<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px">',
  '<tr>',
  '<td align="center" style="padding:8px"><div style="font-size:32px;font-weight:bold;color:#22c55e">' + positivas.length + '</div><div style="font-size:12px;color:#6b7280">Positivas</div></td>',
  '<td align="center" style="padding:8px"><div style="font-size:32px;font-weight:bold;color:#6b7280">' + items.length + '</div><div style="font-size:12px;color:#6b7280">Total</div></td>',
  '<td align="center" style="padding:8px"><div style="font-size:32px;font-weight:bold;color:#ef4444">' + negativas.length + '</div><div style="font-size:12px;color:#6b7280">Negativas</div></td>',
  '<td align="center" style="padding:8px"><div style="font-size:32px;font-weight:bold;color:#f59e0b">' + altoImpacto.length + '</div><div style="font-size:12px;color:#6b7280">Alto Impacto</div></td>',
  '</tr></table>',
  altoImpacto.length > 0 ? '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin-bottom:24px"><h3 style="color:#dc2626;margin:0 0 8px;font-size:14px">Alertas de Alta Relevancia</h3>' + altoImpacto.map(i => '<p style="margin:4px 0;font-size:13px"><a href="' + i.json.link + '" style="color:#2563eb">' + i.json.titulo + '</a></p>').join('') + '</div>' : '',
  '<h2 style="font-size:18px;color:#111827;margin:0 0 16px">Noticias Monitoradas</h2>',
  '<table width="100%" cellpadding="0" cellspacing="0">' + noticiasHtml + '</table>',
  '</td></tr>',
  '<tr><td style="background:#f9fafb;padding:16px;text-align:center;border-top:1px solid #e5e7eb">',
  '<p style="color:#9ca3af;font-size:12px;margin:0">Briefing de Clipping RP • ' + new Date().toLocaleString('pt-BR') + '</p>',
  '</td></tr></table>',
  '</td></tr></table>',
  '</body></html>'
].join('');

return [{
  json: {
    cliente_id: cliente.cliente_id,
    cliente_nome: cliente.cliente_nome,
    cliente_email: cliente.cliente_email,
    total_noticias: items.length,
    positivas: positivas.length,
    negativas: negativas.length,
    alto_impacto: altoImpacto.length,
    periodo: 'sob demanda',
    html: html,
    noticias: items.map(i => ({
      titulo: i.json.titulo, link: i.json.link, fonte: i.json.fonte,
      sentimento: i.json.sentimento, relevancia: i.json.relevancia,
      categoria: i.json.categoria, acao: i.json.acao, resumo_ia: i.json.resumo_ia
    }))
  }
}];`,
    };

    @node({
        id: '6f45bcb3-c04b-4b3f-9f85-2ce90a828273',
        webhookId: 'clipping-coleta-001',
        name: 'Enviar Briefing',
        type: 'n8n-nodes-base.emailSend',
        version: 2,
        position: [2060, 300],
        credentials: { smtp: { id: 'A7XXbP1lIslUSJxI', name: 'Gmail SMTP RP' } },
    })
    EnviarBriefing = {
        fromEmail: 'rocha.livio@gmail.com',
        toEmail: '={{ $json.cliente_email || "rocha.livio@gmail.com" }}',
        subject:
            '={{ "[RP] Briefing de Midia - " + $json.cliente_nome + " - " + new Date().toLocaleDateString("pt-BR") }}',
        html: '={{ $json.html }}',
        text: '={{ "Total: " + $json.total_noticias + " | Positivas: " + $json.positivas + " | Negativas: " + $json.negativas }}',
        options: {},
    };

    @node({
        id: 'cl-mon-responder-001',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1.5,
        position: [2280, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody:
            '={{ JSON.stringify({ cliente: $("Gerar Briefing").first().json.cliente_nome, total_noticias: $("Gerar Briefing").first().json.total_noticias, positivas: $("Gerar Briefing").first().json.positivas, negativas: $("Gerar Briefing").first().json.negativas, alto_impacto: $("Gerar Briefing").first().json.alto_impacto, periodo: $("Gerar Briefing").first().json.periodo, noticias: $("Gerar Briefing").first().json.noticias }) }}',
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
        this.WebhookColeta.out(0).to(this.BuscarCliente.in(0));
        this.BuscarCliente.out(0).to(this.CarregarUrl.in(0));
        this.CarregarUrl.out(0).to(this.ColetarRss.in(0));
        this.ColetarRss.out(0).to(this.Deduplicar.in(0));
        this.Deduplicar.out(0).to(this.AgenteAnaliseIa.in(0));
        this.AgenteAnaliseIa.out(0).to(this.ParseAnalise.in(0));
        this.ParseAnalise.out(0).to(this.SalvarPostgres.in(0));
        this.ParseAnalise.out(0).to(this.GerarBriefing.in(0));
        this.GerarBriefing.out(0).to(this.Responder.in(0));
        this.Responder.out(0).to(this.EnviarBriefing.in(0));

        this.AgenteAnaliseIa.uses({
            ai_languageModel: this.OpenrouterTier.output,
        });
    }
}
