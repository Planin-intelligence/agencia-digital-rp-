import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Setup - Seed Dados
// Nodes   : 2  |  Connections: 1
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// InserirDados                       postgres                   [creds]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → InserirDados
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'K48I3btJiRSiGeTM',
    name: '[RP] Setup - Seed Dados',
    active: false,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpSetupSeedDadosWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '64fd16c7-e0a0-431c-aba2-f34ce5da28b6',
        webhookId: '46ae2c5c-11f2-47a2-a864-0de6ebc3ad46',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'GET',
        path: 'setup/seed',
        options: {},
    };

    @node({
        id: '074754ac-1c6a-4c34-8cd1-76c7295711fb',
        name: 'Inserir Dados',
        type: 'n8n-nodes-base.postgres',
        version: 1,
        position: [520, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    InserirDados = {
        operation: 'executeQuery',
        query: `
INSERT INTO clipping (cliente_id, cliente_nome, titulo, link, fonte, publicado_em, descricao, sentimento, relevancia, impacto, categoria, tags)
VALUES
('cliente_padrao', 'Empresa Modelo', 'Empresa Modelo anuncia expansao para o Nordeste', 'https://g1.globo.com/economia/expansao', 'G1', '2026-06-15 10:00:00', 'A Empresa Modelo anunciou hoje planos de expansao para a regiao Nordeste, com investimento de R$ 50 milhões.', 'positivo', 3, 'Alto', 'Negocios', 'expansao, negocios'),
('cliente_padrao', 'Empresa Modelo', 'CEO da Empresa Modelo eleito empresario do ano', 'https://www.uol.com.br/ceo-ano', 'UOL', '2026-06-14 08:30:00', 'O CEO da Empresa Modelo foi reconhecido como empresario do ano pela revista Exame.', 'positivo', 5, 'Alto', 'Premios', 'CEO, premio'),
('cliente_padrao', 'Empresa Modelo', 'Empresa Modelo lidera ranking de satisfacao', 'https://www.estadao.com.br/ranking', 'Estadão', '2026-06-13 14:00:00', 'Pesquisa aponta a Empresa Modelo como lider em satisfacao do cliente no setor.', 'positivo', 4, 'Medio', 'Ranking', 'ranking, satisfacao'),
('cliente_padrao', 'Empresa Modelo', 'Mercado reage bem ao novo produto da Empresa Modelo', 'https://www.infomoney.com.br/produto', 'InfoMoney', '2026-06-12 09:15:00', 'O lancamento do novo produto da Empresa Modelo superou expectativas do mercado.', 'positivo', 4, 'Medio', 'Mercado', 'produto, lancamento'),
('cliente_padrao', 'Empresa Modelo', 'Setor em transformacao: desafios para 2026', 'https://www.valor.com.br/setor', 'Valor', '2026-06-11 11:00:00', 'Analise do setor menciona a Empresa Modelo como referencia de inovacao.', 'neutro', 2, 'Baixo', 'Analise', 'setor, analise'),
('cliente_padrao', 'Empresa Modelo', 'Cliente reclama de atendimento nas redes sociais', 'https://www.reclameaqui.com.br/modelo', 'Reclame Aqui', '2026-06-10 16:45:00', 'Consumidor relata problema com atendimento ao cliente da Empresa Modelo.', 'negativo', 2, 'Baixo', 'Consumidor', 'reclamacao, atendimento');

INSERT INTO monitoramento (cliente_id, cliente_nome, url_alvo, curtidas, comentarios, reposts, views, risco_score, analise_ia, recomendacao)
VALUES
('cliente_padrao', 'Empresa Modelo', 'https://www.instagram.com/empresamodelo', 1250, 89, 45, 45000, 1, 'Engajamento positivo com alta taxa de interacao.', 'Manter estrategia atual'),
('cliente_padrao', 'Empresa Modelo', 'https://www.facebook.com/empresamodelo', 890, 67, 23, 32000, 1, 'Publicacoes com bom alcance e comentarios positivos.', 'Aumentar frequencia de posts'),
('cliente_padrao', 'Empresa Modelo', 'https://www.twitter.com/empresamodelo', 340, 28, 89, 18000, 2, 'Mencoes estaveis, sem crises identificadas.', 'Monitorar mencoes negativas'),
('cliente_padrao', 'Empresa Modelo', 'https://www.linkedin.com/company/empresamodelo', 2100, 134, 67, 67000, 1, 'Alta relevancia no B2B com engajamento qualificado.', 'Produzir conteudo de lideranca'),
('cliente_padrao', 'Empresa Modelo', 'https://www.youtube.com/empresamodelo', 5600, 234, 0, 89000, 1, 'Conteudo audiovisual com boa retencao.', 'Investir em video marketing');

SELECT 'Seed concluido com sucesso! 6 clippings + 5 monitoramentos.' AS resultado;
`,
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.InserirDados.in(0));
    }
}
