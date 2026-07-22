// ===============================================================
// 🧪 Teste Diagnóstico — Pipeline Editorial (n8n + Portal)
// ===============================================================
// Como usar:
//   node diagnostic-test.js
//
// Testa cada componente individualmente para isolar o erro
// "Unexpected end of JSON input"
// ===============================================================

const http = require('http');
const https = require('https');

const N8N_URL = 'http://72.60.60.179:5678';
const API_KEY = 'K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5';

let passed = 0;
let failed = 0;

function request(method, url, body, headers = {}, timeout = 60000) {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        const opts = {
            hostname: u.hostname,
            port: u.port,
            path: u.pathname + u.search,
            method,
            headers: { ...headers },
            timeout,
        };
        if (body) {
            opts.headers['Content-Type'] = 'application/json';
            opts.headers['Content-Length'] = Buffer.byteLength(body);
        }
        opts.headers['x-api-key'] = API_KEY;

        const proto = url.startsWith('https') ? https : http;
        const req = proto.request(opts, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                resolve({ status: res.statusCode, body: data, headers: res.headers });
            });
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
        if (body) req.write(body);
        req.end();
    });
}

// timeout (3º arg) é informativo — o timeout real está em cada request() internamente
function test(name, fn, _timeoutMs) {
    return Promise.resolve(fn()).then(result => {
        const ok = result === true || (result && result.ok);
        const icon = ok ? '✅' : '❌';
        console.log(`  ${icon} ${name}` + (result.msg ? ` → ${result.msg}` : ''));
        if (ok) passed++; else failed++;
        return result;
    }).catch(err => {
        console.log(`  ❌ ${name} → ERRO: ${err.message}`);
        failed++;
        return { ok: false, error: err.message };
    });
}

function summary() {
    console.log(`\n📊 Resultado: ${passed} passaram, ${failed} falharam`);
    if (failed > 0) process.exit(1);
}

async function run() {
    console.log('='.repeat(60));
    console.log('🧪 DIAGNÓSTICO — Pipeline Editorial');
    console.log('='.repeat(60));

    // ─── 1. CONECTIVIDADE BÁSICA ─────────────────────────────
    console.log('\n📡 1. CONECTIVIDADE');
    await test('n8n está online', async () => {
        const r = await request('GET', `${N8N_URL}/healthz`, null, {}, 10000);
        return { ok: r.status === 200, msg: `${r.status}` };
    });

    await test('Webhook Pendentes responde', async () => {
        const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, {}, 15000);
        return { ok: r.status === 200, msg: `${r.status} | body: ${r.body.length} chars` };
    });

    await test('Pendentes retorna JSON válido', async () => {
        const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, {}, 15000);
        try { JSON.parse(r.body); return { ok: true, msg: `JSON válido, ${JSON.parse(r.body).length} artigos` }; }
        catch (e) { return { ok: false, msg: `JSON inválido: ${e.message}` }; }
    });

    await test('Pendentes tem campos obrigatórios', async () => {
        const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, {}, 15000);
        const data = JSON.parse(r.body);
        if (!data.length) return { ok: true, msg: '0 artigos (vazio, mas válido)' };
        const a = data[0];
        const campos = ['demanda_id','titulo','subtitulo','corpo','hashtags','status','cliente_nome'];
        const faltando = campos.filter(c => a[c] === undefined);
        return { ok: faltando.length === 0, msg: faltando.length ? `faltando: ${faltando.join(', ')}` : 'todos presentes' };
    });

    // ─── 2. PIPELINE (GERAÇÃO) ──────────────────────────────
    console.log('\n🤖 2. PIPELINE (GERAÇÃO DE ARTIGO)');
    await test('Pipeline POST responde 200', async () => {
        const body = JSON.stringify({ cliente_nome: 'Teste Diag', titulo: 'Teste diagnóstico do sistema', segmento: 'tecnologia' });
        const r = await request('POST', `${N8N_URL}/webhook/editorial/pipeline`, body, {}, 180000);
        return { ok: r.status === 200, msg: `${r.status} | body: ${r.body.length} chars` };
    }, 180000);

    await test('Pipeline retorna JSON válido', async () => {
        const body = JSON.stringify({ cliente_nome: 'Teste Diag 2', titulo: 'Teste diagnóstico JSON', segmento: 'tecnologia' });
        const r = await request('POST', `${N8N_URL}/webhook/editorial/pipeline`, body, {}, 180000);
        try { const d = JSON.parse(r.body); const item = Array.isArray(d) ? d[0] : d; return { ok: true, msg: `JSON válido, título: ${item.titulo}, corpo: ${item.corpo?.length} parágrafos` }; }
        catch (e) { return { ok: false, msg: `JSON inválido: ${e.message}. Raw: ${r.body.substring(0, 100)}` }; }
    }, 180000);

    // ─── 3. PERSISTÊNCIA ────────────────────────────────────
    console.log('\n💾 3. PERSISTÊNCIA (BANCO DE DADOS)');
    await test('Artigo gerado aparece nos Pendentes', async () => {
        const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, {}, 15000);
        const data = JSON.parse(r.body);
        const encontrado = data.find(a => a.cliente_nome === 'Teste Diag');
        return { ok: !!encontrado, msg: encontrado ? `encontrado: ${encontrado.titulo}` : 'não encontrado no banco' };
    });

    await test('Artigo tem corpo e hashtags', async () => {
        const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, {}, 15000);
        const data = JSON.parse(r.body);
        const a = data[0];
        return { ok: a.corpo?.length > 0, msg: `corpo: ${a.corpo?.length || 0} parágrafos, hashtags: ${a.hashtags?.length || 0}` };
    });

    // ─── 4. PORTAL PROXY ─────────────────────────────────────
    console.log('\n🌐 4. PORTAL (localhost:3456)');
    await test('Login no portal', async () => {
        const r = await request('POST', 'http://localhost:3456/login', JSON.stringify({ apiKey: API_KEY }), {}, 10000);
        return { ok: r.status === 200, msg: `${r.status}` };
    });

    await test('Portal serve editorial.html', async () => {
        const login = await request('POST', 'http://localhost:3456/login', JSON.stringify({ apiKey: API_KEY }), {}, 10000);
        const cookie = login.headers['set-cookie']?.[0] || '';
        const r = await request('GET', 'http://localhost:3456/editorial', null, { Cookie: cookie }, 10000);
        return { ok: r.status === 200 && r.body.includes('Artigos'), msg: `${r.status}, ${r.body.length} chars` };
    });

    await test('Proxy /api/webhook/pendentes retorna JSON', async () => {
        // Cookie de sessão (simplificado)
        const login = await request('POST', 'http://localhost:3456/login', JSON.stringify({ apiKey: API_KEY }), {}, 10000);
        const cookie = login.headers['set-cookie']?.[0] || '';
        const r = await request('GET', 'http://localhost:3456/api/webhook/editorial/pendentes', null, { Cookie: cookie }, 15000);
        try { JSON.parse(r.body); return { ok: true, msg: `JSON válido via proxy` }; }
        catch (e) { return { ok: false, msg: `Proxy retornou JSON inválido: ${e.message}. Status: ${r.status}, Raw: ${r.body.substring(0, 100)}` }; }
    });

    // ─── 5. RESUMO ──────────────────────────────────────────
    console.log('\n' + '='.repeat(60));
    summary();
}

run().catch(err => {
    console.error('FATAL:', err);
    process.exit(1);
});
