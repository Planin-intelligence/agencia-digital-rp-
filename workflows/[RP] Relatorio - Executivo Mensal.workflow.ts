import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Relatorio - Executivo Mensal
// Nodes   : 10  |  Connections: 9
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// WebhookTrigger                     webhook
// ValidarApiKey                      code
// CriarTabelas                       postgres                   [creds]
// BuscarClipping30d                  postgres                   [creds]
// BuscarMonitoramento30d             postgres                   [creds]
// MergeDados                         merge
// GerarRelatorioIa                   agent                      [AI]
// MontarHtml                         code
// EnviarEmail                        emailSend                  [creds]
// OpenrouterTier                     lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// WebhookTrigger
//    → ValidarApiKey
//      → CriarTabelas
//        → BuscarClipping30d
//          → MergeDados
//            → GerarRelatorioIa
//              → MontarHtml
//                → EnviarEmail
//        → BuscarMonitoramento30d
//          → MergeDados.in(1) (↩ loop)
//
// AI CONNECTIONS
// GerarRelatorioIa.uses({ ai_languageModel: OpenrouterTier })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'LZn1VKzTZGRoZBgr',
    name: '[RP] Relatorio - Executivo Mensal',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpRelatorioExecutivoMensalWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '67d5aa5c-85fb-4acf-8204-127113b995f1',
        webhookId: '1e0fc556-5a11-414f-b2f0-a88c797e9e0d',
        name: 'Webhook Trigger',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    WebhookTrigger = {
        httpMethod: 'GET',
        path: 'relatorio/executivo',
        options: {},
    };

    @node({
        id: 'd5e6f7a8-b9c0-1d2e-3f4a-5b6c7d8e9f0a',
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
        id: 'a1b2c3d4-e5f6-7890-abcd-ef0123456789',
        name: 'Criar Tabelas',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [560, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    CriarTabelas = {
        operation: 'executeQuery',
        query: `DO $$
BEGIN
  CREATE TABLE IF NOT EXISTS clipping (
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
  CREATE TABLE IF NOT EXISTS monitoramento (
    id SERIAL PRIMARY KEY,
    cliente_id TEXT,
    cliente_nome TEXT,
    plataforma TEXT,
    conteudo TEXT,
    curtidas INTEGER DEFAULT 0,
    comentarios INTEGER DEFAULT 0,
    reposts INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    risco_score INTEGER DEFAULT 0,
    coletado_em TIMESTAMP DEFAULT NOW()
  );
END $$;`,
        options: {},
    };

    @node({
        id: '9e86f9ce-b9cf-4276-aba2-05bd594932ef',
        name: 'Buscar Clipping 30d',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [720, 200],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarClipping30d = {
        operation: 'executeQuery',
        query: "={{ \"SELECT COUNT(*)::int AS total_clipping, SUM(CASE WHEN sentimento='positivo' THEN 1 ELSE 0 END)::int AS positivas, SUM(CASE WHEN sentimento='negativo' THEN 1 ELSE 0 END)::int AS negativas, SUM(CASE WHEN sentimento NOT IN ('positivo','negativo') THEN 1 ELSE 0 END)::int AS neutras FROM clipping WHERE cliente_id = '\" + $('Webhook Trigger').first().json.query.cliente_id + \"' AND coletado_em >= NOW() - INTERVAL '30 days'\" }}",
        options: {},
    };

    @node({
        id: 'db19bb3c-003c-4f05-aa0d-c5d665acd21c',
        name: 'Buscar Monitoramento 30d',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [720, 420],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarMonitoramento30d = {
        operation: 'executeQuery',
        query: "={{ \"SELECT COUNT(*)::int AS total_monitoramento, COALESCE(AVG(curtidas + comentarios + reposts), 0)::numeric(10,1) AS engajamento_medio, COALESCE(AVG(risco_score), 0)::numeric(10,1) AS risco_medio FROM monitoramento WHERE cliente_id = '\" + $('Webhook Trigger').first().json.query.cliente_id + \"' AND coletado_em >= NOW() - INTERVAL '30 days'\" }}",
        options: {},
    };

    @node({
        id: 'dcca4408-603e-4db3-9b35-2f8bdfd4ffdd',
        name: 'Merge Dados',
        type: 'n8n-nodes-base.merge',
        version: 1,
        position: [940, 310],
    })
    MergeDados = {
        mode: 'combine',
    };

    @node({
        id: '72ea583a-6598-48b0-9078-6858496d50f8',
        name: 'Gerar Relatorio IA',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 1,
        position: [1140, 310],
    })
    GerarRelatorioIa = {
        promptType: 'define',
        text: `Voce e um consultor de RP senior. Gere um relatorio executivo mensal com base nos dados abaixo.

CLIPPING DE MIDIA (ultimos 30 dias):
Total de mencoes: {{ $json.total_clipping }}
Positivas: {{ $json.positivas }}
Negativas: {{ $json.negativas }}
Neutras: {{ $json.neutras }}

REPUTACAO EM REDES SOCIAIS (ultimos 30 dias):
Total de coletas: {{ $json.total_monitoramento }}
Engajamento medio: {{ $json.engajamento_medio }}
Risco medio: {{ $json.risco_medio }}/5

Responda JSON valido:
{
  "resumo_executivo": "paragrafo executivo com os principais pontos do mes",
  "destaques_positivos": ["destaque 1", "destaque 2"],
  "pontos_atencao": ["ponto 1", "ponto 2"],
  "recomendacoes": ["recomendacao 1", "recomendacao 2"],
  "trend": "subindo|estavel|descendo",
  "score_reputacao": 0,
  "proximos_passos": "plano de acao resumido"
}`,
        options: {},
    };

    @node({
        id: 'cbc39ba2-a6aa-4b2b-a919-2a4b9e7a74ca',
        name: 'Montar HTML',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1410, 310],
    })
    MontarHtml = {
        jsCode: `const dados = $json;

// Agent outputs to 'output' field — add fence removal before JSON.parse
let raw = dados.output || dados.analise_ia_raw || '{}';
if (typeof raw !== 'string') raw = JSON.stringify(raw);
raw = raw.replace(/^\`\`\`(?:json)?\\s*/m, '').replace(/\\s*\`\`\`\\s*$/m, '');
const s = raw.indexOf('{'); const e = raw.lastIndexOf('}');
if (s !== -1 && e > s) raw = raw.substring(s, e + 1);
let ia = {};
try { ia = JSON.parse(raw); } catch(err) {
  ia = { resumo_executivo: 'Relatorio gerado automaticamente.', destaques_positivos: [], pontos_atencao: [], recomendacoes: [], trend: 'estavel', score_reputacao: 50, proximos_passos: '' };
}

// Get sendTo from webhook query params (must survive through merge + agent)
let sendTo = 'rocha.livio@gmail.com';
try {
  const wh = $('Webhook Trigger').first();
  if (wh && wh.json && wh.json.query && wh.json.query.sendTo) {
    sendTo = wh.json.query.sendTo;
  }
} catch(e2) {}

const score = ia.score_reputacao || 50;
const scoreCor = score >= 70 ? '#22c55e' : score >= 40 ? '#f59e0b' : '#ef4444';
const trendIcon = ia.trend === 'subindo' ? '📈' : ia.trend === 'descendo' ? '📉' : '📊';

const html = \`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:0">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden">
      <tr>
        <td style="background:linear-gradient(135deg,#1e40af,#7c3aed);padding:40px 32px;text-align:center">
          <div style="font-size:48px;margin-bottom:16px">\${trendIcon}</div>
          <h1 style="color:#ffffff;margin:0;font-size:28px">Relatorio Executivo</h1>
          <p style="color:#93c5fd;margin:8px 0 0;font-size:14px">\${new Date().toLocaleDateString('pt-BR')}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:32px">
          <div style="text-align:center;margin-bottom:32px">
            <div style="font-size:48px;font-weight:bold;color:\${scoreCor}">\${score}</div>
            <div style="font-size:14px;color:#6b7280;margin-top:4px">Score de Reputacao</div>
            <div style="width:200px;height:6px;background:#e5e7eb;border-radius:3px;margin:12px auto;overflow:hidden">
              <div style="height:100%;width:\${score}%;background:\${scoreCor};border-radius:3px"></div>
            </div>
          </div>
          <h2 style="font-size:16px;color:#111827;margin:0 0 12px">Resumo Executivo</h2>
          <p style="font-size:14px;color:#374151;line-height:1.6;margin:0 0 24px">\${ia.resumo_executivo || 'Nenhum resumo disponivel.'}</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px">
            <tr>
              <td width="33%" style="text-align:center;padding:16px;background:#f0fdf4;border-radius:8px">
                <div style="font-size:24px;font-weight:bold;color:#22c55e">\${dados.positivas || 0}</div>
                <div style="font-size:12px;color:#6b7280">Positivas</div>
              </td>
              <td width="33%" style="text-align:center;padding:16px">
                <div style="font-size:24px;font-weight:bold;color:#6b7280">\${dados.total_clipping || 0}</div>
                <div style="font-size:12px;color:#6b7280">Total Mencoes</div>
              </td>
              <td width="33%" style="text-align:center;padding:16px;background:#fef2f2;border-radius:8px">
                <div style="font-size:24px;font-weight:bold;color:#ef4444">\${dados.negativas || 0}</div>
                <div style="font-size:12px;color:#6b7280">Negativas</div>
              </td>
            </tr>
          </table>
          \${ia.destaques_positivos && ia.destaques_positivos.length > 0 ? '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin-bottom:16px"><h3 style="color:#16a34a;margin:0 0 8px;font-size:14px">Destaques Positivos</h3>' + ia.destaques_positivos.map(function(d){return '<p style="margin:4px 0;font-size:13px;color:#374151">• ' + d + '</p>';}).join('') + '</div>' : ''}
          \${ia.pontos_atencao && ia.pontos_atencao.length > 0 ? '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin-bottom:16px"><h3 style="color:#dc2626;margin:0 0 8px;font-size:14px">Pontos de Atencao</h3>' + ia.pontos_atencao.map(function(p){return '<p style="margin:4px 0;font-size:13px;color:#374151">• ' + p + '</p>';}).join('') + '</div>' : ''}
          \${ia.recomendacoes && ia.recomendacoes.length > 0 ? '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:16px;margin-bottom:16px"><h3 style="color:#2563eb;margin:0 0 8px;font-size:14px">Recomendacoes</h3>' + ia.recomendacoes.map(function(r){return '<p style="margin:4px 0;font-size:13px;color:#374151">• ' + r + '</p>';}).join('') + '</div>' : ''}
          \${ia.proximos_passos ? '<div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px;padding:16px"><h3 style="color:#7c3aed;margin:0 0 8px;font-size:14px">Proximos Passos</h3><p style="margin:0;font-size:13px;color:#374151">' + ia.proximos_passos + '</p></div>' : ''}
        </td>
      </tr>
      <tr>
        <td style="background:#f9fafb;padding:16px;text-align:center;border-top:1px solid #e5e7eb">
          <p style="color:#9ca3af;font-size:12px;margin:0">Gerado por IA • Sistema de Relatorios RP • \${new Date().toLocaleString('pt-BR')}</p>
        </td>
      </tr>
    </table>
  </td></tr></table>
</body>
</html>\`;

return [{
  json: {
    html: html,
    score: score,
    trend: ia.trend || 'estavel',
    resumo: ia.resumo_executivo || '',
    sendTo: sendTo
  }
}];`,
    };

    @node({
        id: '4c548cc6-de4b-4bb6-9ef8-2497dca1864a',
        webhookId: '85d22855-e15b-4735-b401-fd91c97a9ed8',
        name: 'Enviar Email',
        type: 'n8n-nodes-base.emailSend',
        version: 1,
        position: [1680, 310],
        credentials: { smtp: { id: 'A7XXbP1lIslUSJxI', name: 'Gmail SMTP RP' } },
    })
    EnviarEmail = {
        fromEmail: 'rocha.livio@gmail.com',
        toEmail: '={{ $json.sendTo || "rocha.livio@gmail.com" }}',
        subject: '={{ "[RP] Relatorio Executivo - " + new Date().toLocaleDateString("pt-BR") }}',
        html: '={{ $json.html }}',
        text: '',
        options: {},
    };

    @node({
        id: '77565457-0274-42ae-b770-902e3263e310',
        name: 'OpenRouter Tier',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [1140, 510],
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
        this.WebhookTrigger.out(0).to(this.ValidarApiKey.in(0));
        this.ValidarApiKey.out(0).to(this.CriarTabelas.in(0));
        this.CriarTabelas.out(0).to(this.BuscarClipping30d.in(0));
        this.CriarTabelas.out(0).to(this.BuscarMonitoramento30d.in(0));
        this.BuscarClipping30d.out(0).to(this.MergeDados.in(0));
        this.BuscarMonitoramento30d.out(0).to(this.MergeDados.in(1));
        this.MergeDados.out(0).to(this.GerarRelatorioIa.in(0));
        this.GerarRelatorioIa.out(0).to(this.MontarHtml.in(0));
        this.MontarHtml.out(0).to(this.EnviarEmail.in(0));

        this.GerarRelatorioIa.uses({
            ai_languageModel: this.OpenrouterTier.output,
        });
    }
}
