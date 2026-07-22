import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Editorial - Pipeline
// Nodes   : 11  |  Connections: 9
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// BiaCeo                             code
// Agente                             agent                      [AI]
// Parse                              code
// PrepararPgArtigo                   code
// PgDemanda                          postgres                   [creds]
// RestaurarArtigo                    code
// PgArtigo                           postgres                   [creds]
// RestaurarDados                     code
// Responder                          respondToWebhook
// Lm                                 lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → BiaCeo
//      → Agente
//        → Parse
//          → PrepararPgArtigo
//            → PgDemanda
//              → RestaurarArtigo
//                → PgArtigo
//                  → RestaurarDados
//                    → Responder
//
// AI CONNECTIONS
// Agente.uses({ ai_languageModel: Lm })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Q0kCldw8i8TJR9fo',
    name: '[RP] Editorial - Pipeline',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1' },
})
export class RpEditorialPipelineWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '20704dda-eb5d-48df-b79f-56ddc6b33f75',
        webhookId: '232a95d7-dfaa-461c-8bce-e73794ea84f9',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'editorial/pipeline',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: '42ddda78-6909-4a01-b120-b341a3e0a305',
        name: 'BIA CEO',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [400, 300],
    })
    BiaCeo = {
        jsCode: `const body = $json.body || $json;
if (!body.cliente_nome || !body.titulo) {
  return [{ json: { erro: 'Campos obrigatorios: cliente_nome, titulo' } }];
}
const d = 'dem_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

const textoBase = (body.texto_base || '').trim();
const orientacoes = (body.orientacoes || '').trim();
const portavoz = (body.portavoz || '').trim();
const segmento = body.segmento || 'geral';
const topicos = Array.isArray(body.topicos) ? body.topicos.join(', ') : (body.topicos || '');

const prompt = [
  'Voce e um redator sênior de uma agencia de RP brasileira.',
  'Escreva um artigo jornalistico profissional em portugues do Brasil seguindo EXATAMENTE o formato JSON abaixo.',
  'Nao inclua markdown, nem texto antes ou depois do JSON.',
  '',
  'FORMATO DE SAIDA (JSON valido):',
  '{',
  '  "titulo": "titulo do artigo (ate 100 caracteres)",',
  '  "subtitulo": "subtitulo que complementa o titulo (ate 150 caracteres)",',
  '  "abertura": "paragrafo de abertura com lead jornalistico (quem, o que, quando, onde, por que)",',
  '  "corpo": ["paragrafo 1", "paragrafo 2", "paragrafo 3"],',
  '  "sobre": "descricao da empresa (1 paragrafo curto)",',
  '  "contato": "informacoes de contato da assessoria de imprensa",',
  '  "hashtags": ["hashtag1", "hashtag2", "hashtag3"]',
  '}',
  '',
  'DADOS DE ENTRADA:',
  '- Cliente: ' + body.cliente_nome,
  '- Titulo sugerido: ' + body.titulo,
  topicos ? '- Topicos: ' + topicos : '',
  '- Segmento: ' + segmento,
  portavoz ? '- Porta-voz para citar: ' + portavoz : '',
  textoBase ? '- TEXTO BASE (use como contexto e fatos — nao copie literalmente, reescreva em formato de artigo): ' + textoBase : '',
  orientacoes ? '- ORIENTACOES DO CLIENTE (siga estritamente): ' + orientacoes : '',
  '',
  'REGRAS:',
  '1. O artigo deve ter entre 400 e 800 palavras no total.',
  '2. Use tom jornalistico profissional e imparcial.',
  '3. Se houver porta-voz, inclua ao menos uma citacao atribuida a ele no corpo.',
  '4. As hashtags devem ser relevantes e em portugues.',
  '5. Nao invente dados numericos ou datas especificas que nao estejam no texto base.',
  '6. O "sobre" deve ser uma descricao institucional plausivel do cliente.',
  '7. O "contato" deve seguir o formato: "Assessoria de Imprensa | email@exemplo.com | (11) 99999-9999".',
  '8. Estruture o corpo em 3 a 5 paragrafos com transicoes suaves.'
].filter(Boolean).join('\\n');

return [{
  json: {
    demanda_id: d,
    cliente_nome: body.cliente_nome,
    titulo: body.titulo,
    segmento: segmento,
    portavoz: portavoz,
    texto_base: textoBase,
    orientacoes: orientacoes,
    prompt: prompt
  }
}];`,
    };

    @node({
        id: '347d2bdd-70d1-402a-8449-c3ce419900cc',
        name: 'Agente',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 2,
        position: [550, 300],
    })
    Agente = {
        promptType: 'define',
        text: '={{ $json.prompt }}',
        options: {},
    };

    @node({
        id: '54bf79f4-da42-4bed-a2b4-28b97f0471db',
        name: 'Parse',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Parse = {
        jsCode: `const raw = $json;
const out = raw.output || raw.text || '{}';
let s = typeof out === 'string' ? out : JSON.stringify(out);
s = s.replace(/^[\\s\\S]*?(\\{)/, '$1').replace(/(\\})[\\s\\S]*$/, '$1');
let ia = {}; try { ia = JSON.parse(s); } catch(e) {}
const dados = $('BIA CEO').first().json;
const c = Array.isArray(ia.corpo) ? ia.corpo : (typeof ia.corpo === 'string' ? [ia.corpo] : []);
if (c.length === 0) {
  c.push('Conteudo em producao. O artigo sera regenerado em breve.');
}
return [{ json: {
  demanda_id: dados.demanda_id,
  cliente_nome: dados.cliente_nome,
  titulo: ia.titulo || dados.titulo,
  subtitulo: ia.subtitulo || '',
  abertura: ia.abertura || '',
  corpo: c,
  sobre: ia.sobre || '',
  contato: ia.contato || '',
  hashtags: Array.isArray(ia.hashtags) ? ia.hashtags : [],
  status: 'para_revisao_humana',
  segmento: dados.segmento || 'geral',
  portavoz: dados.portavoz || '',
  texto_base: dados.texto_base || '',
  orientacoes: dados.orientacoes || ''
} }];`,
    };

    @node({
        id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        name: 'Preparar PG Artigo',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [850, 300],
    })
    PrepararPgArtigo = {
        jsCode: `const d = $('Parse').first().json;
const esc = (s) => String(s || '').replace(/'/g, "''");
d.corpo = JSON.stringify(d.corpo);
d.hashtags = JSON.stringify(d.hashtags);
d.titulo_esc = esc(d.titulo);
d.subtitulo_esc = esc(d.subtitulo);
d.abertura_esc = esc(d.abertura);
d.sobre_esc = esc(d.sobre);
d.contato_esc = esc(d.contato);
d.corpo_esc = esc(d.corpo);
d.hashtags_esc = esc(d.hashtags);
d.status_esc = esc(d.status);
d.cliente_nome_esc = esc(d.cliente_nome);
d.segmento_esc = esc(d.segmento || 'geral');
d.portavoz_esc = esc(d.portavoz || '');
d.texto_base_esc = esc(d.texto_base || '');
d.orientacoes_esc = esc(d.orientacoes || '');
return [{ json: d }];`,
    };

    @node({
        id: 'c7d8e9f0-1234-5678-9abc-def012345678',
        name: 'PG Demanda',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1000, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgDemanda = {
        operation: 'executeQuery',
        query: "INSERT INTO editorial_demands (demanda_id, titulo, cliente_nome, segmento, status) VALUES ('{{ $json.demanda_id }}', '{{ $json.titulo_esc }}', '{{ $json.cliente_nome_esc }}', '{{ $json.segmento_esc }}', 'pronto') ON CONFLICT (demanda_id) DO UPDATE SET status='pronto', atualizado_em=NOW()",
        options: {},
    };

    @node({
        id: 'restore-artigo-001',
        name: 'Restaurar Artigo',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1075, 300],
    })
    RestaurarArtigo = {
        jsCode: "return [{ json: $('Preparar PG Artigo').first().json }];",
    };

    @node({
        id: 'b7890abc-def1-2345-6789-0123456789ab',
        name: 'PG Artigo',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1150, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    PgArtigo = {
        operation: 'executeQuery',
        query: "INSERT INTO editorial_articles (demanda_id, titulo, subtitulo, abertura, corpo, sobre, contato, hashtags, status) VALUES ('{{ $json.demanda_id }}', '{{ $json.titulo_esc }}', '{{ $json.subtitulo_esc }}', '{{ $json.abertura_esc }}', '{{ $json.corpo_esc }}', '{{ $json.sobre_esc }}', '{{ $json.contato_esc }}', '{{ $json.hashtags_esc }}', '{{ $json.status_esc }}') ON CONFLICT (demanda_id) DO UPDATE SET titulo='{{ $json.titulo_esc }}', subtitulo='{{ $json.subtitulo_esc }}', abertura='{{ $json.abertura_esc }}', corpo='{{ $json.corpo_esc }}', sobre='{{ $json.sobre_esc }}', contato='{{ $json.contato_esc }}', hashtags='{{ $json.hashtags_esc }}', status='{{ $json.status_esc }}', atualizado_em=NOW()",
        options: {},
    };

    @node({
        id: 'e8f9a0b1-2345-6789-abcd-ef0123456789',
        name: 'Restaurar Dados',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1300, 300],
    })
    RestaurarDados = {
        jsCode: "return [{ json: $('Parse').first().json }];",
    };

    @node({
        id: 'e1b14966-2acc-442f-bba6-a47baf5a6113',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [1450, 300],
    })
    Responder = {
        respondWith: 'allIncomingItems',
        options: {},
    };

    @node({
        id: '66a734b9-0aa1-482f-8648-de81ae2e16db',
        name: 'LM',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [550, 500],
        credentials: { openRouterApi: { id: 'MUrdWM0NTaEFJaQf', name: 'OpenRouter free' } },
    })
    Lm = {
        model: '=nvidia/nemotron-3-super-120b-a12b:free',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.BiaCeo.in(0));
        this.BiaCeo.out(0).to(this.Agente.in(0));
        this.Agente.out(0).to(this.Parse.in(0));
        this.Parse.out(0).to(this.PrepararPgArtigo.in(0));
        this.PrepararPgArtigo.out(0).to(this.PgDemanda.in(0));
        this.PgDemanda.out(0).to(this.RestaurarArtigo.in(0));
        this.RestaurarArtigo.out(0).to(this.PgArtigo.in(0));
        this.PgArtigo.out(0).to(this.RestaurarDados.in(0));
        this.RestaurarDados.out(0).to(this.Responder.in(0));

        this.Agente.uses({
            ai_languageModel: this.Lm.output,
        });
    }
}
