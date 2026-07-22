// ===============================================================
// 🧪 Teste de Estresse — Pipeline Editorial
// ===============================================================
// Executa o pipeline 3 vezes e verifica se cada artigo
// foi salvo no banco de dados
// ===============================================================

const http = require('http');
const N8N_URL = 'http://72.60.60.179:5678';
const API_KEY = 'K1qs6bB8wpnT3CMzDuPHW7r0kEjXgao5';

function request(method, url, body, timeout = 180000) {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        const headers = { 'x-api-key': API_KEY };
        if (body) {
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(body);
        }
        const opts = {
            hostname: u.hostname, port: u.port,
            path: u.pathname + u.search, method,
            headers, timeout,
        };
        const req = http.request(opts, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => resolve({ status: res.statusCode, body: data }));
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
        if (body) req.write(body);
        req.end();
    });
}

async function getPendentes() {
    const r = await request('GET', `${N8N_URL}/webhook/editorial/pendentes`, null, 15000);
    return JSON.parse(r.body);
}

async function main() {
    console.log('🧪 TESTE DE ESTRESSE — Pipeline Editorial');
    console.log('='.repeat(60));

    for (let i = 1; i <= 3; i++) {
        const tag = `Estresse-${i}-${Date.now().toString(36)}`;
        const body = JSON.stringify({ cliente_nome: tag, titulo: `Teste estresse ${i}`, segmento: 'tecnologia' });

        console.log(`\n🔵 Teste ${i}/3 — enviando pipeline...`);
        const inicio = Date.now();
        const r = await request('POST', `${N8N_URL}/webhook/editorial/pipeline`, body, 180000);
        const duracao = ((Date.now() - inicio) / 1000).toFixed(1);

        // Verifica corpo da resposta
        let responseOk = false;
        try {
            const data = JSON.parse(r.body);
            const isArray = Array.isArray(data);
            const artigo = isArray ? data[0] : data;
            responseOk = artigo && artigo.titulo && artigo.corpo && artigo.corpo.length > 0;
            console.log(`   Status: ${r.status} | ${duracao}s | JSON: sim | titulo: ${artigo?.titulo?.substring(0,30)} | corpo: ${artigo?.corpo?.length || 0} paragrafos`);
        } catch (e) {
            console.log(`   ❌ Status: ${r.status} | ${duracao}s | JSON: NAO (${e.message}) | raw: "${r.body.substring(0, 80)}"`);
        }

        // Aguarda e verifica persistencia
        await new Promise(r => setTimeout(r, 5000));
        const pendentes = await getPendentes();
        const salvo = pendentes.find(a => a.cliente_nome === tag);
        console.log(`   💾 Banco: ${salvo ? '✅ SALVO (corpo: ' + salvo.corpo.length + ')' : '❌ NAO SALVO'}`);
    }

    // Resumo final
    console.log('\n' + '='.repeat(60));
    const final = await getPendentes();
    console.log(`📊 Total no banco agora: ${final.length} artigos`);
    final.forEach(a => console.log(`   - ${a.cliente_nome}: corpo ${a.corpo?.length || 0} paragrafos`));
}

main().catch(console.error);
