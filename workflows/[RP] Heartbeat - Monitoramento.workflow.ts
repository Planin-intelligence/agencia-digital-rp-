import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Heartbeat - Monitoramento
// Nodes   : 4  |  Connections: 3
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Schedule                           scheduleTrigger
// ListarWorkflows                    httpRequest
// AnalisarStatus                     code
// TelegramAlert                      telegram                   [creds]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Schedule
//    → ListarWorkflows
//      → AnalisarStatus
//        → TelegramAlert
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Yr6MQDyug9mVnZbB',
    name: '[RP] Heartbeat - Monitoramento',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpHeartbeatMonitoramentoWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: 'c2027972-6662-4473-a155-9b9c353cab4e',
        name: 'Schedule',
        type: 'n8n-nodes-base.scheduleTrigger',
        version: 1,
        position: [250, 300],
    })
    Schedule = {
        rule: {
            interval: [
                {
                    field: 'hours',
                    hoursInterval: 1,
                },
            ],
        },
    };

    @node({
        id: '0284e729-a165-447c-99cb-24fa7eaf6a9e',
        name: 'Listar Workflows',
        type: 'n8n-nodes-base.httpRequest',
        version: 1,
        position: [520, 300],
    })
    ListarWorkflows = {
        url: 'http://72.60.60.179:5678/api/v1/workflows',
        method: 'GET',
        authentication: 'none',
        sendHeaders: true,
        headerParameters: {
            parameters: [
                {
                    name: 'X-N8N-API-KEY',
                    value: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmYWVlMzRkMy02NGQwLTQxN2UtYjAwMC01N2U3M2M5ZTEzYWUiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiN2EyNjVmNmQtMDM1MC00YTE4LWIzOTgtMTA3YmE5NzliYzE5IiwiaWF0IjoxNzgxNjE3Mzg1LCJleHAiOjE3ODQxNzA4MDB9.3RwdK2k33mECc68bTKJWqllZnC0JxPn4-D0-PjqolB4',
                },
            ],
        },
        options: {},
    };

    @node({
        id: '4116931e-bc63-4edf-8911-40e17d61bce2',
        name: 'Analisar Status',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [790, 300],
    })
    AnalisarStatus = {
        jsCode: `const workflows = $input.all();
const criticalIds = ['ftMbeeQkgcAFbKPQ', 'IEMsgSY3DUQlyzCo', 'Ju75B17BJxyQc1OC', 'rEpcifFMWMZCvviS', 'LZn1VKzTZGRoZBgr'];
const report = {
  total: 0,
  ativos: 0,
  inativos: 0,
  erros: [],
  timestamp: new Date().toISOString()
};

for (const wf of workflows) {
  const data = wf.json;
  if (!data || !data.id) continue;
  report.total++;
  if (data.active) report.ativos++;
  else report.inativos++;
  if (criticalIds.includes(data.id) && !data.active) {
    report.erros.push("CRITICO: " + data.name + " (" + data.id + ") esta inativo!");
  }
}

const statusEmoji = report.erros.length === 0 ? "✅" : "🚨";
const msg = statusEmoji + " Heartbeat RP - " + new Date().toLocaleString("pt-BR") + "\\n"
  + "Total: " + report.total + " | Ativos: " + report.ativos + " | Inativos: " + report.inativos + "\\n";
const errosMsg = report.erros.length > 0
  ? "\\n⚠️ Alertas:\\n" + report.erros.join("\\n")
  : "\\n✅ Todos os workflows criticos estao ativos.";

return [{ json: { message: msg + errosMsg, report: report } }];`,
    };

    @node({
        id: 'bb580586-e87f-436b-a8b5-5e2ff5d41a85',
        webhookId: '65fbbf3d-60b8-434c-9223-e0bb195dff6d',
        name: 'Telegram Alert',
        type: 'n8n-nodes-base.telegram',
        version: 1,
        position: [1060, 300],
        credentials: { telegramApi: { id: 'K5a77048tXtdb7rq', name: 'Telegram account' } },
    })
    TelegramAlert = {
        operation: 'sendMessage',
        chatId: '8493247530',
        text: '={{ $json.message }}',
        additionalFields: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Schedule.out(0).to(this.ListarWorkflows.in(0));
        this.ListarWorkflows.out(0).to(this.AnalisarStatus.in(0));
        this.AnalisarStatus.out(0).to(this.TelegramAlert.in(0));
    }
}
