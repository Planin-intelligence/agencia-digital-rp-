import { workflow, node, links } from '@n8n-as-code/transformer';

// <workflow-map>
// Workflow : [RP] Release Generator - Template
// Nodes   : 8  |  Connections: 5
//
// NODE INDEX
// ──────────────────────────────────────────────────────────────────
// Property name                    Node type (short)         Flags
// Webhook                            webhook
// Validarapikey                      code
// Prepararprompt                     code
// GerarIa                            agent                      [AI]
// Parse                              code
// SalvarRelease                      postgres                   [creds]
// Responder                          respondToWebhook
// Openrouter                         lmChatOpenRouter           [creds] [ai_languageModel]
//
// ROUTING MAP
// ──────────────────────────────────────────────────────────────────
// Webhook
//    → Prepararprompt
//      → GerarIa
//        → Parse
//          → SalvarRelease
//            → Responder
//
// AI CONNECTIONS
// GerarIa.uses({ ai_languageModel: Openrouter })
// </workflow-map>

// =====================================================================
// METADATA DU WORKFLOW
// =====================================================================

@workflow({
    id: 'Dz0MehYRxCQk4gq5',
    name: '[RP] Release Generator - Template',
    active: true,
    isArchived: false,
    settings: { executionOrder: 'v1', binaryMode: 'separate' },
})
export class RpReleaseGeneratorTemplateWorkflow {
    // =====================================================================
    // CONFIGURATION DES NOEUDS
    // =====================================================================

    @node({
        id: '11d69ed1-91d8-4f0e-884f-b37c3b1cffb2',
        webhookId: 'c8f7b202-a885-4682-897a-058f9171b99f',
        name: 'Webhook',
        type: 'n8n-nodes-base.webhook',
        version: 1,
        position: [250, 300],
    })
    Webhook = {
        httpMethod: 'POST',
        path: 'release-generator',
        responseMode: 'responseNode',
        responseData: 'allEntries',
        options: {},
    };

    @node({
        id: '6e8415d0-6833-4f8a-b469-de53440b1797',
        name: 'ValidarApiKey',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [520, 300],
    })
    Validarapikey = {
        jsCode: `const headers = $json.headers || {};
if (headers['x-api-key'] !== 'K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5') {
  throw new Error('API Key invalida');
}
return $input.all();`,
    };

    @node({
        id: '812ea401-856e-4fad-9e2b-c5229b46a48c',
        name: 'PrepararPrompt',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [700, 300],
    })
    Prepararprompt = {
        jsCode: `const body = $json.body || $json;
if (!body.cliente_nome || !body.titulo) {
  return [{ json: { erro: 'Campos obrigatorios: cliente_nome, titulo' } }];
}

const topicos = Array.isArray(body.topicos)
  ? body.topicos.join(', ')
  : (body.topicos || '');

const textoBase = (body.texto_base || '').trim();
const orientacoes = (body.orientacoes || '').trim();
const portavoz = (body.portavoz || '').trim();
const tom = (body.tom || 'formal');
const segmento = (body.segmento || 'geral');

// Prompt estruturado em portugues com instrucoes de formato
const prompt = [
  'Voce e um redator sênior de press releases para uma agencia de RP brasileira.',
  'Escreva um press release profissional em portugues do Brasil seguindo EXATAMENTE o formato JSON abaixo.',
  'Nao inclua markdown, nem texto antes ou depois do JSON.',
  '',
  'FORMATO DE SAIDA (JSON valido):',
  '{',
  '  "titulo": "titulo do release (ate 100 caracteres)",',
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
  '- Topicos: ' + topicos,
  '- Tom: ' + tom,
  '- Segmento: ' + segmento,
  portavoz ? '- Porta-voz para citar: ' + portavoz : '',
  textoBase ? '- TEXTO BASE (use como contexto e fatos — nao copie literalmente, reescreva em formato de release): ' + textoBase : '',
  orientacoes ? '- ORIENTACOES DO CLIENTE (siga estritamente): ' + orientacoes : '',
  '',
  'REGRAS:',
  '1. O release deve ter entre 300 e 600 palavras no total.',
  '2. Use tom ' + tom + ' coerente em todo o texto.',
  '3. Se houver porta-voz, inclua ao menos uma citacao atribuida a ele no corpo.',
  '4. As hashtags devem ser relevantes e em portugues.',
  '5. Nao invente dados numericos ou datas especificas que nao estejam no texto base.',
  '6. O "sobre" deve ser uma descricao institucional plausivel do cliente.',
  '7. O "contato" deve seguir o formato: "Assessoria de Imprensa | email@exemplo.com | (11) 99999-9999".'
].filter(Boolean).join('\\n');

return [{
  json: {
    prompt: prompt,
    cliente_nome: body.cliente_nome,
    titulo_original: body.titulo,
    segmento: segmento,
    tom: tom,
    portavoz: portavoz,
    texto_base: textoBase,
    orientacoes: orientacoes
  }
}];`,
    };

    @node({
        id: 'da6fde86-2f61-4ef5-9f44-b7c579f1afdd',
        name: 'Gerar Ia',
        type: '@n8n/n8n-nodes-langchain.agent',
        version: 2,
        position: [880, 300],
    })
    GerarIa = {
        promptType: 'define',
        text: '={{ $json.prompt }}',
        options: {},
    };

    @node({
        id: 'f96885b4-60e8-40ab-9f54-891b8bb7f1ae',
        name: 'Parse',
        type: 'n8n-nodes-base.code',
        version: 1,
        position: [1060, 300],
    })
    Parse = {
        jsCode: `const raw = $json;
const output = raw.output || raw.text || '{}';
let outStr = typeof output === 'string' ? output : JSON.stringify(output);
outStr = outStr.replace(/^\`\`\`(?:json)?\\s*/m, '').replace(/\\s*\`\`\`\\s*$/m, '');
const s = outStr.indexOf('{'); const e2 = outStr.lastIndexOf('}');
if (s !== -1 && e2 > s) outStr = outStr.substring(s, e2 + 1);
let ia = {};
try { ia = JSON.parse(outStr); } catch(e) {}

const dados = $('PrepararPrompt').first().json;
const titulo = ia.titulo || dados.titulo_original || '';
const corpo = Array.isArray(ia.corpo) ? ia.corpo : (typeof ia.corpo === 'string' ? [ia.corpo] : []);
if (corpo.length === 0) {
  corpo.push('Conteudo em producao. O release sera regenerado em breve.');
}
const hashtags = Array.isArray(ia.hashtags) ? ia.hashtags : [];

const release_texto = (titulo ? titulo + '\\n\\n' : '') +
  (ia.subtitulo ? ia.subtitulo + '\\n\\n' : '') +
  (ia.abertura ? ia.abertura + '\\n\\n' : '') +
  corpo.map(p => p + '\\n').join('\\n') +
  (ia.sobre ? '\\nSobre: ' + ia.sobre + '\\n' : '') +
  (ia.contato ? 'Contato: ' + ia.contato + '\\n' : '') +
  (hashtags.length ? '\\n' + hashtags.map(h => '#' + h).join(' ') : '');

const release_html = '<h1>' + titulo + '</h1>' +
  (ia.subtitulo ? '<h2 style="color:#555">' + ia.subtitulo + '</h2>' : '') +
  (ia.abertura ? '<p style="font-style:italic;color:#444">' + ia.abertura + '</p>' : '') +
  corpo.map(p => '<p>' + p + '</p>').join('') +
  (ia.sobre ? '<hr><p><strong>Sobre:</strong> ' + ia.sobre + '</p>' : '') +
  (ia.contato ? '<p><strong>Contato:</strong> ' + ia.contato + '</p>' : '') +
  (hashtags.length ? '<p>' + hashtags.map(h => '<span style="color:#6c5ce7">#' + h + '</span> ').join('') + '</p>' : '');

return [{
  json: {
    cliente_nome: dados.cliente_nome,
    titulo: titulo,
    subtitulo: ia.subtitulo || '',
    abertura: ia.abertura || '',
    corpo: corpo,
    sobre: ia.sobre || '',
    contato: ia.contato || '',
    hashtags: hashtags,
    segmento: dados.segmento,
    tom: dados.tom,
    portavoz: dados.portavoz || '',
    texto_base: dados.texto_base || '',
    orientacoes: dados.orientacoes || '',
    release_texto: release_texto,
    release_html: release_html
  }
}];`,
    };

    @node({
        id: 'rel-gen-salvar-001',
        name: 'Salvar Release',
        type: 'n8n-nodes-base.postgres',
        version: 2.6,
        position: [1280, 300],
        credentials: { postgres: { id: 'NcLMy8juAOJiXoH6', name: 'Postgres account' } },
    })
    SalvarRelease = {
        operation: 'executeQuery',
        query: `CREATE TABLE IF NOT EXISTS releases (
  id SERIAL PRIMARY KEY,
  cliente_id TEXT,
  cliente_nome TEXT,
  titulo TEXT,
  subtitulo TEXT,
  abertura TEXT,
  corpo TEXT,
  sobre TEXT,
  contato TEXT,
  hashtags TEXT,
  segmento TEXT DEFAULT 'geral',
  tom TEXT,
  portavoz TEXT,
  texto_base TEXT,
  orientacoes TEXT,
  release_texto TEXT,
  release_html TEXT,
  status TEXT DEFAULT 'gerado',
  contatos_enviados INTEGER DEFAULT 0,
  criado_em TIMESTAMP DEFAULT NOW(),
  enviado_em TIMESTAMP
);

INSERT INTO releases (cliente_id, cliente_nome, titulo, subtitulo, abertura, corpo, sobre, contato, hashtags, segmento, tom, portavoz, texto_base, orientacoes, release_texto, release_html, status)
VALUES (
  '{{ ($json.cliente_nome || "").replace(/'/g, "''").toLowerCase().replace(/\\s+/g, "_") }}',
  '{{ ($json.cliente_nome || "").replace(/'/g, "''") }}',
  '{{ ($json.titulo || "").replace(/'/g, "''") }}',
  '{{ ($json.subtitulo || "").replace(/'/g, "''") }}',
  '{{ ($json.abertura || "").replace(/'/g, "''") }}',
  '{{ JSON.stringify($json.corpo || []).replace(/'/g, "''") }}',
  '{{ ($json.sobre || "").replace(/'/g, "''") }}',
  '{{ ($json.contato || "").replace(/'/g, "''") }}',
  '{{ JSON.stringify($json.hashtags || []).replace(/'/g, "''") }}',
  '{{ ($json.segmento || "geral").replace(/'/g, "''") }}',
  '{{ ($json.tom || "formal").replace(/'/g, "''") }}',
  '{{ ($json.portavoz || "").replace(/'/g, "''") }}',
  '{{ ($json.texto_base || "").replace(/'/g, "''") }}',
  '{{ ($json.orientacoes || "").replace(/'/g, "''") }}',
  '{{ ($json.release_texto || "").replace(/'/g, "''") }}',
  '{{ ($json.release_html || "").replace(/'/g, "''") }}',
  'gerado'
)
RETURNING id;`,
        options: {},
    };

    @node({
        id: '3e103e5b-94da-440d-a3c1-d9e632075b28',
        name: 'Responder',
        type: 'n8n-nodes-base.respondToWebhook',
        version: 1,
        position: [1500, 300],
    })
    Responder = {
        respondWith: 'json',
        responseBody: '={{ JSON.stringify($("Parse").first().json) }}',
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

    @node({
        id: 'c8e06156-2b09-488a-84de-a5ab9681d966',
        name: 'OpenRouter',
        type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
        version: 1,
        position: [880, 500],
        credentials: { openRouterApi: { id: 'MUrdWM0NTaEFJaQf', name: 'OpenRouter free' } },
    })
    Openrouter = {
        model: '=nvidia/nemotron-3-super-120b-a12b:free',
        options: {},
    };

    // =====================================================================
    // ROUTAGE ET CONNEXIONS
    // =====================================================================

    @links()
    defineRouting() {
        this.Webhook.out(0).to(this.Prepararprompt.in(0));
        this.Prepararprompt.out(0).to(this.GerarIa.in(0));
        this.GerarIa.out(0).to(this.Parse.in(0));
        this.Parse.out(0).to(this.SalvarRelease.in(0));
        this.SalvarRelease.out(0).to(this.Responder.in(0));

        this.GerarIa.uses({
            ai_languageModel: this.Openrouter.output,
        });
    }
}
