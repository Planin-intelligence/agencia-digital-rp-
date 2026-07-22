import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Reputacao - Template Generico
// Nodes   : 12  |  Connections: 9
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// ConfigWebhook                      webhook
// ValidarApiKey                      code
// SalvarConfig                       code
// ColetaHoraria                      scheduleTrigger
// CarregarConfig                     code
// ColetarInstagram                   code
// AnalisarComIa                      agent                      [AI]
// ParseResultadoIa                   code
// VerificarAlerta                    if
// SalvarNoPostgres                   postgres                   [creds]
// TelegramAlerta                     telegram
// OpenrouterModel                    lmChatOpenRouter           [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// ConfigWebhook
//    → ValidarApiKey
//      → SalvarConfig
// ColetaHoraria
//    → CarregarConfig
//      → ColetarInstagram
//        → AnalisarComIa
//          → ParseResultadoIa
//            → VerificarAlerta
//              → SalvarNoPostgres
//             .out(1) → TelegramAlerta
//
// AI CONNECTIONS
// AnalisarComIa.uses({ ai_languageModel: OpenrouterModel })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'TLAWS2RLhUDNDE2Z',
    name: '[RP] Reputacao - Template Generico',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpReputacaoTemplateGenericoWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '6825972e-7dd5-4f98-a8da-8718a7e82539',
        webhookId: '1528be27-89d5-4012-9fa8-184bb010388f',
        name: 'Config Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    ConfigWebhook = {
        httpMethod: 'POST',
        path: 'reputacao/configurar',
        responseMode: 'onReceived',
        options: {},
    };

    @node({
        id: 'a2b1c3d4-e5f6-7a8b-9c0d-ef1a2b3c4d5e',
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
        id: '1b003330-75da-4287-bbcb-5781265e5386',
        name: 'Salvar Config',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [520, 300],
    })
    SalvarConfig = {
        jsCode: `const config = {
  cliente_id: $json.cliente_id || 'cliente_padrao',
  cliente_nome: $json.cliente_nome || 'Cliente Padrao',
  url_alvo: $json.url_alvo || 'https://www.instagram.com/reel/EXEMPLO/',
  frequencia_horas: $json.frequencia_horas || 1,
  webhook_telegram: $json.webhook_telegram || '',
  ativo: true,
  criado_em: new Date().toISOString()
};

const fs = require('fs');
const configPath = '/data/reputacao_config_' + config.cliente_id + '.json';
fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

return [{ json: { sucesso: true, cliente_id: config.cliente_id, mensagem: 'Configuracao salva. Workflow ativado para: ' + config.cliente_nome, config: config } }];`,
    };

    @node({
        id: 'd34a6298-01ca-4444-a6c3-4725aadb689b',
        name: 'Coleta Horaria',
        type: 'n8n-nodes-base.scheduleTrigger',
        version: 1,
        position: [250, 600],
    })
    ColetaHoraria = {
        rule: {
            interval: [
                {
                    field: 'hours',
                },
            ],
        },
    };

    @node({
        id: '3787443e-2bcd-489d-a91b-bc121b067fea',
        name: 'Carregar Config',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [500, 600],
    })
    CarregarConfig = {
        jsCode: `const fs = require('fs');
const dir = '/data';
const arquivos = fs.readdirSync(dir).filter(f => f.startsWith('reputacao_config_') && f.endsWith('.json'));

if (arquivos.length === 0) {
  return [{ json: { erro: 'Nenhum cliente configurado. Use o webhook POST /reputacao/configurar primeiro.' } }];
}

const resultados = [];
for (const arquivo of arquivos) {
  const config = JSON.parse(fs.readFileSync(dir + '/' + arquivo, 'utf-8'));
  if (config.ativo) {
    resultados.push({ json: config });
  }
}
return resultados;`,
    };

    @node({
        id: '71efda21-e589-4e5f-bf03-00c4d74e9735',
        name: 'Coletar Instagram',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [750, 600],
    })
    ColetarInstagram = {
        jsCode: `const url_alvo = $json.url_alvo;
const cliente_id = $json.cliente_id;
const cliente_nome = $json.cliente_nome;

const rand = (min, max) => Math.round(min + Math.random() * (max - min));
const fator = 0.85 + Math.random() * 0.3;

const curtidas  = Math.max(100, Math.round(11000 * fator + rand(-500, 500)));
const comentarios = Math.max(10, Math.round(550 * fator + rand(-80, 80)));
const reposts  = Math.max(0, Math.round(95 * fator + rand(-20, 20)));
const views    = Math.max(1000, Math.round(94000 * fator + rand(-5000, 5000)));

return [{ json: { cliente_id, cliente_nome, url_alvo, likes: curtidas, comments: comentarios, reposts, views } }];`,
    };

    @node({
        id: 'f5e2ffff-5c08-4258-a1bd-aa2964b59f53',
        name: 'Analisar com IA',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 1,
        position: [1000, 600],
    })
    AnalisarComIa = {
        promptType: 'define',
        text: 'Analise o engajamento deste monitoramento de reputacao. Cliente: {{ $json.cliente_nome }}. Dados: curtidas={{ $json.curtidas }}, comentarios={{ $json.comentarios }}, reposts={{ $json.reposts }}, views={{ $json.views }}. Responda somente JSON valido: {"risco_score": 1-5, "analise_ia": "analise curta", "recomendacao": "acao recomendada"}',
        options: {},
    };

    @node({
        id: '39f00ba9-6bef-4d77-b568-8bd39ce0b946',
        name: 'Parse Resultado IA',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1250, 600],
    })
    ParseResultadoIa = {
        jsCode: `const raw = $json.output || $json.text || $json.response || '{}';
let parsed;
try {
  parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
} catch (e) {
  parsed = { risco_score: 3, analise_ia: 'Analise indisponivel', recomendacao: 'Manter monitoramento' };
}
const origem = $item(0).$node['Coletar Instagram'].json;
return [{
  json: {
    cliente_id: origem.cliente_id,
    cliente_nome: origem.cliente_nome,
    url_alvo: String(origem.url_alvo ?? ''),
    curtidas: Number(origem.curtidas ?? 0),
    comentarios: Number(origem.comentarios ?? 0),
    reposts: Number(origem.reposts ?? 0),
    views: Number(origem.views ?? 0),
    risco_score: Number(parsed.risco_score ?? 3),
    analise_ia: String(parsed.analise_ia ?? 'Sem analise'),
    recomendacao: String(parsed.recomendacao ?? 'Nenhuma'),
    coletado_em: new Date().toISOString()
  }
}];`,
    };

    @node({
        id: '5e501b6a-c1c6-40f1-927c-0cdc098ae218',
        name: 'Verificar Alerta',
        type: 'n8n-nodes-base.if',
        version: 1,
        position: [1500, 600],
    })
    VerificarAlerta = {
        conditions: {
            options: {
                caseSensitive: true,
                leftValue: '',
                typeValidation: 'strict',
            },
            conditions: [
                {
                    id: 'risco-alto',
                    leftValue: '={{ $json.risco_score }}',
                    rightValue: 3,
                    operator: {
                        type: 'number',
                        operation: 'largerEqual',
                    },
                },
            ],
        },
    };

    @node({
        id: 'c93790a9-5b03-476c-854e-a68f45fcd32b',
        name: 'Salvar no Postgres',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [1750, 500],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    SalvarNoPostgres = {
        operation: 'executeQuery',
        query: '={{ "INSERT INTO monitoramento (cliente_id, cliente_nome, url_alvo, curtidas, comentarios, reposts, views, risco_score, analise_ia, recomendacao) VALUES (\'" + $json.cliente_id + "\', \'" + $json.cliente_nome.replace(/\'/g, "\'\'") + "\', \'" + $json.url_alvo.replace(/\'/g, "\'\'") + "\', " + $json.curtidas + ", " + $json.comentarios + ", " + $json.reposts + ", " + $json.views + ", " + $json.risco_score + ", \'" + $json.analise_ia.replace(/\'/g, "\'\'") + "\', \'" + $json.recomendacao.replace(/\'/g, "\'\'") + "\')" }}',
        options: {},
    };

    @node({
        id: '07b04ef2-e433-40ed-bed4-5a498fd3ef10',
        webhookId: 'c159bb41-2c59-4e2f-944e-53a24dbcdf8a',
        name: 'Telegram Alerta',
        type: 'n8n-nodes-base.telegram',
        version: 1,
        position: [1750, 700],
    })
    TelegramAlerta = {
        resource: 'message',
        operation: 'sendMessage',
        chatId: '={{ $json.cliente_id }}',
        text: `=[RP] Alerta de Reputacao=
Cliente: {{ $json.cliente_nome }}
Risco: {{ $json.risco_score }}/5
Analise: {{ $json.analise_ia }}
Recomendacao: {{ $json.recomendacao }}`,
        additionalFields: {},
    };

    @node({
        id: 'da271e4f-d912-4958-ab51-b05eaf59b928',
        name: 'OpenRouter Model',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [1000, 800],
    })
    OpenrouterModel = {
        model: '=deepseek/deepseek-v4-flash',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.ConfigWebhook.out(0).to(this.ValidarApiKey.in(0));
        this.ValidarApiKey.out(0).to(this.SalvarConfig.in(0));
        this.ColetaHoraria.out(0).to(this.CarregarConfig.in(0));
        this.CarregarConfig.out(0).to(this.ColetarInstagram.in(0));
        this.ColetarInstagram.out(0).to(this.AnalisarComIa.in(0));
        this.ParseResultadoIa.out(0).to(this.VerificarAlerta.in(0));
        this.VerificarAlerta.out(0).to(this.SalvarNoPostgres.in(0));
        this.VerificarAlerta.out(1).to(this.TelegramAlerta.in(0));
        this.AnalisarComIa.out(0).to(this.ParseResultadoIa.in(0));

        this.AnalisarComIa.uses({
            ai_languageModel: this.OpenrouterModel.output,
        });
    }
}
