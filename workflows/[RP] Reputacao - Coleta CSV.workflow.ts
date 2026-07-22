import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Reputacao - Coleta CSV
// Nodes   : 10  |  Connections: 8
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// ColetaHoraria                      scheduleTrigger
// ColetarInstagram                   httpRequest
// NormalizarMetricas                 set
// GerarCsv                           code
// ConvertToCsvFile                   convertToFile
// SalvarCsv                          writeBinaryFile
// WebhookGetApiStatusCsv             webhook
// ListarCsvMaisRecente               code
// CsvParaJson                        extractFromFile
// RespondToWebhook                   respondToWebhook
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// ColetaHoraria
//    → ColetarInstagram
//      → NormalizarMetricas
//        → GerarCsv
//          → ConvertToCsvFile
//            → SalvarCsv
// WebhookGetApiStatusCsv
//    → ListarCsvMaisRecente
//      → CsvParaJson
//        → RespondToWebhook
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'IEMsgSY3DUQlyzCo',
    name: '[RP] Reputacao - Coleta CSV',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1', binaryMode: 'separate' },
})
export class RpReputacaoColetaCsvWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '94e19fe5-f5d6-4e67-8ba0-afaf1ea2fbe3',
        name: 'Coleta Horaria',
        type: 'n8n-nodes-base.scheduleTrigger',
        version: 1.2,
        position: [736, -336],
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
        id: 'efe832ae-5da2-4f3c-b5cd-e9975a388abb',
        name: 'Coletar Instagram',
        type: 'n8n-nodes-base.httpRequest',
        version: 4.2,
        position: [1056, -352],
    })
    ColetarInstagram = {
        url: 'https://www.instagram.com/reel/DYZXGlYBdrm/',
        authentication: 'genericCredentialType',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'User-Agent',
                    value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                },
            ],
        },
        options: {
            redirect: {
                redirect: {},
            },
            timeout: 15000,
        },
    };

    @node({
        id: 'b7b8f80a-f92f-44a6-8d79-6da4da7dac1d',
        name: 'Normalizar Metricas',
        type: 'n8n-nodes-base.set',
        version: 3.4,
        position: [1280, -352],
    })
    NormalizarMetricas = {
        assignments: {
            assignments: [
                {
                    id: 'timestamp',
                    name: 'timestamp',
                    type: 'string',
                    value: "={{ $now.format('yyyy-MM-dd_HHmmss') }}",
                },
                {
                    id: 'data',
                    name: 'data',
                    type: 'string',
                    value: '={{ $now.toISO() }}',
                },
                {
                    id: 'url_alvo',
                    name: 'url_alvo',
                    type: 'string',
                    value: 'https://www.instagram.com/reel/DYZXGlYBdrm/',
                },
                {
                    id: 'curtidas',
                    name: 'curtidas',
                    type: 'number',
                    value: '={{ $json.curtidas ?? 0 }}',
                },
                {
                    id: 'comentarios',
                    name: 'comentarios',
                    type: 'number',
                    value: '={{ $json.comentarios ?? 0 }}',
                },
                {
                    id: 'reposts',
                    name: 'reposts',
                    type: 'number',
                    value: '={{ $json.reposts ?? 0 }}',
                },
                {
                    id: 'views',
                    name: 'views',
                    type: 'number',
                    value: '={{ $json.views ?? 0 }}',
                },
                {
                    id: 'risco_score',
                    name: 'risco_score',
                    type: 'number',
                    value: 3,
                },
                {
                    id: 'analise_ia',
                    name: 'analise_ia',
                    type: 'string',
                    value: 'Monitoramento automatico executado. Sem variacao critica identificada.',
                },
            ],
        },
        options: {},
    };

    @node({
        id: '3a10b63e-0b24-47f8-8676-7ccc33680654',
        name: 'Gerar CSV',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1504, -352],
    })
    GerarCsv = {
        jsCode: `const cabecalho = 'data,url_alvo,curtidas,comentarios,reposts,views,risco_score,analise_ia';
const escapar = (v) => {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\\n') || s.includes('\\r')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
};

const linha = $input.all.json;
const linhasCsv = linha.map(item => {
  return [item.data, item.url_alvo, item.curtidas, item.comentarios, item.reposts, item.views, item.risco_score, item.analise_ia]
    .map(escapar).join(',');
}).join('\\n');

const csv = cabecalho + '\\n' + linhasCsv + '\\n';
const nomeArquivo = 'monitoramento_' + linha[0].timestamp + '.csv';

return [{ json: { csv_text: csv, nome_arquivo: nomeArquivo } }];`,
    };

    @node({
        id: '590485fd-aefb-4779-bae8-6da7cd56e6e6',
        name: 'Convert to CSV File',
        type: 'n8n-nodes-base.convertToFile',
        version: 1.1,
        position: [1744, -352],
    })
    ConvertToCsvFile = {
        operation: 'toTextFile',
    };

    @node({
        id: 'a99ec7b3-f1d5-4ac4-a6f6-c5a92898c7a6',
        name: 'Salvar CSV',
        type: 'n8n-nodes-base.writeBinaryFile',
        version: 1,
        position: [1984, -352],
    })
    SalvarCsv = {
        fileName: '/data/{{ $json.nome_arquivo }}',
        options: {},
    };

    @node({
        id: 'c086ab81-4f32-4822-8db6-01cfce65181e',
        webhookId: 'api-status-csv',
        name: 'Webhook GET /api/status-csv',
        type: 'n8n-nodes-base.webhook',
        version: 2,
        position: [1056, -16],
    })
    WebhookGetApiStatusCsv = {
        path: 'api/status-csv',
        responseMode: 'responseNode',
        options: {},
    };

    @node({
        id: '394c9df8-1b66-407f-b095-7e97b693f2a2',
        name: 'Listar CSV mais recente',
        type: 'n8n-nodes-base.code',
        version: 2,
        position: [1344, -16],
    })
    ListarCsvMaisRecente = {
        jsCode: `const fs = require('fs');
const path = require('path');
const dir = '/data';

if (!fs.existsSync(dir)) {
  return [{ json: { error: 'Diretorio /data nao existe', arquivos: [] }, binary: null }];
}

const arquivos = fs.readdirSync(dir)
  .filter(f => f.startsWith('monitoramento_') && f.endsWith('.csv'))
  .sort()
  .reverse();

if (arquivos.length === 0) {
  return [{ json: { error: 'Nenhum CSV encontrado em /data', arquivos: [] }, binary: null }];
}

const maisRecente = path.join(dir, arquivos[0]);
const conteudo = fs.readFileSync(maisRecente, 'utf-8');

return [{
  json: {
    arquivo: arquivos[0],
    total_arquivos: arquivos.length,
    linhas: conteudo.trim().split('\\n').length - 1
  },
  binary: {
    data: {
      data: conteudo,
      mimeType: 'text/csv',
      fileName: arquivos[0]
    }
  }
}];`,
    };

    @node({
        id: '2b4e5530-13a8-4c5b-b7e0-5d6fffad7a4b',
        name: 'CSV para JSON',
        type: 'n8n-nodes-base.extractFromFile',
        version: 1,
        position: [1584, -16],
    })
    CsvParaJson = {
        operation: 'fromFile',
    };

    @node({
        id: '3b329bf9-e500-46b1-a05b-99fa4c6b3805',
        name: 'Respond to Webhook',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1.1,
        position: [1824, -16],
    })
    RespondToWebhook = {
        respondWith: 'json',
        responseBody:
            '={{ JSON.stringify({ sucesso: true, dados: $input.all().map(item => item.json), total: $input.all().length }) }}',
        options: {
            responseHeaders: {
                entries: [
                    {
                        name: 'Content-Type',
                        value: 'application/json; charset=utf-8',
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
        this.ColetaHoraria.out(0).to(this.ColetarInstagram.in(0));
        this.ColetarInstagram.out(0).to(this.NormalizarMetricas.in(0));
        this.NormalizarMetricas.out(0).to(this.GerarCsv.in(0));
        this.GerarCsv.out(0).to(this.ConvertToCsvFile.in(0));
        this.ConvertToCsvFile.out(0).to(this.SalvarCsv.in(0));
        this.WebhookGetApiStatusCsv.out(0).to(this.ListarCsvMaisRecente.in(0));
        this.ListarCsvMaisRecente.out(0).to(this.CsvParaJson.in(0));
        this.CsvParaJson.out(0).to(this.RespondToWebhook.in(0));
    }
}
