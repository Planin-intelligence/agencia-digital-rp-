import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Relatorios - Mensal por Cliente
// Nodes   : 7  |  Connections: 6
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// WebhookTrigger                     webhook
// ValidarApiKey                      code
// CriarTabela                        postgres                   [creds]
// BuscarDados30d                     postgres                   [creds]
// CalcularMetricas                   code
// GerarCsvRelatorio                  code
// EnviarEmail                        emailSend                  [creds]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// WebhookTrigger
//    → ValidarApiKey
//      → CriarTabela
//        → BuscarDados30d
//          → CalcularMetricas
//            → GerarCsvRelatorio
//              → EnviarEmail
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'ka6wehTZ1YgxC4JZ',
    name: '[RP] Relatorios - Mensal por Cliente',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpRelatoriosMensalPorClienteWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'c8e8f11c-2f25-44e4-aa93-5fa56463a9e5',
        webhookId: '6c5785ed-eb96-4d66-833c-26a4ec11b074',
        name: 'Webhook Trigger',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    WebhookTrigger = {
        httpMethod: 'GET',
        path: 'relatorios/mensal',
        options: {},
    };

    @node({
        id: 'c4d5e6f7-a8b9-0c1d-2e3f-4a5b6c7d8e9f',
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
        id: 'b2c3d4e5-f6a7-8901-bcde-f01234567890',
        name: 'Criar Tabela',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [550, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    CriarTabela = {
        operation: 'executeQuery',
        query: `CREATE TABLE IF NOT EXISTS monitoramento (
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
)`,
        options: {},
    };

    @node({
        id: '42215661-bb6f-4460-9229-ac82057cc1b0',
        name: 'Buscar Dados 30d',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [700, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    BuscarDados30d = {
        operation: 'executeQuery',
        query: "={{ \"SELECT COALESCE(json_agg(m ORDER BY m.coletado_em DESC), '[]'::json) AS _result FROM (SELECT * FROM monitoramento WHERE cliente_id = '\" + $('Webhook Trigger').first().json.query.cliente_id + \"' AND coletado_em >= NOW() - INTERVAL '30 days') m\" }}",
        options: {},
    };

    @node({
        id: 'dd48d83c-1dd3-48be-88da-5019c5cc2a65',
        name: 'Calcular Metricas',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [900, 300],
    })
    CalcularMetricas = {
        jsCode: `// BuscarDados30d returns 1 row with _result containing JSON array
const row = $input.first().json;
const raw = row._result;
const dados = Array.isArray(raw) ? raw : (typeof raw === 'string' ? JSON.parse(raw) : []);
const total = dados.length;

// Get sendTo from original webhook query params
let sendTo = 'rocha.livio@gmail.com';
let clienteId = 'cliente_padrao';
try {
  const wh = $('Webhook Trigger').first();
  if (wh && wh.json && wh.json.query) {
    if (wh.json.query.sendTo) sendTo = wh.json.query.sendTo;
    if (wh.json.query.cliente_id) clienteId = wh.json.query.cliente_id;
  }
} catch(e) {}

if (total === 0) {
  return [{ json: {
    cliente_id: clienteId,
    cliente_nome: clienteId,
    periodo: '30 dias',
    total_coletas: 0,
    total_curtidas: 0,
    total_comentarios: 0,
    total_reposts: 0,
    total_views: 0,
    media_curtidas: 0,
    media_comentarios: 0,
    media_views: 0,
    risco_medio: '0.0',
    alertas_criticos: 0,
    score_engajamento: 0,
    gerado_em: new Date().toISOString(),
    sendTo: sendTo,
    sem_dados: true
  }}];
}

const cliente = dados[0];
let totalCurtidas = 0, totalComentarios = 0, totalReposts = 0, totalViews = 0;
let somaRisco = 0, alertas = 0;

for (const d of dados) {
  totalCurtidas += Number(d.curtidas ?? 0);
  totalComentarios += Number(d.comentarios ?? 0);
  totalReposts += Number(d.reposts ?? 0);
  totalViews += Number(d.views ?? 0);
  somaRisco += Number(d.risco_score ?? 0);
  if (Number(d.risco_score ?? 0) >= 4) alertas++;
}

return [{ json: {
  cliente_id: cliente.cliente_id || clienteId,
  cliente_nome: cliente.cliente_nome || clienteId,
  periodo: '30 dias',
  total_coletas: total,
  total_curtidas: totalCurtidas,
  total_comentarios: totalComentarios,
  total_reposts: totalReposts,
  total_views: totalViews,
  media_curtidas: Math.round(totalCurtidas / total),
  media_comentarios: Math.round(totalComentarios / total),
  media_views: Math.round(totalViews / total),
  risco_medio: (somaRisco / total).toFixed(1),
  alertas_criticos: alertas,
  score_engajamento: Math.round(((totalCurtidas + totalComentarios * 2) / total) * 10) / 10,
  gerado_em: new Date().toISOString(),
  sendTo: sendTo
}}];`,
    };

    @node({
        id: '422ff497-2893-4282-803e-70feeb969d87',
        name: 'Gerar CSV Relatorio',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1150, 300],
    })
    GerarCsvRelatorio = {
        jsCode: `const d = $json;
const linhas = [
  'Metrica,Valor',
  'Cliente,' + d.cliente_nome,
  'Periodo,' + d.periodo,
  'Total de Coletas,' + d.total_coletas,
  'Total de Curtidas,' + d.total_curtidas,
  'Total de Comentarios,' + d.total_comentarios,
  'Media de Curtidas por Coleta,' + d.media_curtidas,
  'Media de Comentarios por Coleta,' + d.media_comentarios,
  'Total de Views,' + d.total_views,
  'Risco Medio,' + d.risco_medio,
  'Alertas Criticos (4+),' + d.alertas_criticos,
  'Score de Engajamento,' + d.score_engajamento,
  'Gerado em,' + d.gerado_em
].join('\\n');

return [{
  json: d,
  binary: {
    file: {
      data: Buffer.from(linhas).toString('base64'),
      mimeType: 'text/csv',
      fileName: 'relatorio_' + (d.cliente_id || 'cliente') + '_' + new Date().toISOString().split('T')[0] + '.csv'
    }
  }
}];`,
    };

    @node({
        id: '328e6773-2dcd-4c5e-8886-de813698880d',
        webhookId: '839725f8-3e58-44c1-ad5b-ce1a2f1e9d9c',
        name: 'Enviar Email',
        type: 'n8n-nodes-base.emailSend',
        version: 1,
        position: [1400, 300],
        credentials: { smtp: { id: 'A7XXbP1lIslUSJxI', name: 'Gmail SMTP RP' } },
    })
    EnviarEmail = {
        fromEmail: 'rocha.livio@gmail.com',
        toEmail: '={{ $json.sendTo || "rocha.livio@gmail.com" }}',
        subject: '={{ "[RP] Relatorio Mensal - " + $json.cliente_nome }}',
        text: '={{ "Segue relatorio mensal de monitoramento para " + $json.cliente_nome + ".\\n\\nPeriodo: " + $json.periodo + "\\nColetas: " + $json.total_coletas + "\\nEngajamento Medio: " + $json.media_curtidas + " curtidas / " + $json.media_comentarios + " comentarios\\nRisco Medio: " + $json.risco_medio + "/5\\nAlertas Criticos: " + $json.alertas_criticos + "\\nScore: " + $json.score_engajamento + "\\n\\nArquivo CSV anexado." }}',
        html: '',
        options: {
            attachments: 'file',
        },
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.WebhookTrigger.out(0).to(this.ValidarApiKey.in(0));
        this.ValidarApiKey.out(0).to(this.CriarTabela.in(0));
        this.CriarTabela.out(0).to(this.BuscarDados30d.in(0));
        this.BuscarDados30d.out(0).to(this.CalcularMetricas.in(0));
        this.CalcularMetricas.out(0).to(this.GerarCsvRelatorio.in(0));
        this.GerarCsvRelatorio.out(0).to(this.EnviarEmail.in(0));
    }
}
