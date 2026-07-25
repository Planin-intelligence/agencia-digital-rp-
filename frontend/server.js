const express = require('express');
const session = require('express-session');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3456;
const N8N_URL = process.env.N8N_URL || 'http://72.60.60.179:5678';

const N8N_API_KEY = process.env.N8N_API_KEY;
const RP_API_KEY  = process.env.RP_API_KEY;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!RP_API_KEY || !N8N_API_KEY || !SESSION_SECRET) {
    console.error('[ERRO] Variaveis de ambiente obrigatorias nao definidas: N8N_API_KEY, RP_API_KEY, SESSION_SECRET');
    console.error('       Copie .env.example para .env e preencha os valores.');
    process.exit(1);
}

app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Proxies (antes dos body parsers para nao consumir o stream)
app.use('/api/n8n', createProxyMiddleware({
    target: N8N_URL,
    changeOrigin: true,
    pathRewrite: { '^/api/n8n': '/api/v1' },
    proxyTimeout: 300000,
    timeout: 300000,
    on: {
        proxyReq: function(proxyReq) {
            proxyReq.setHeader('X-N8N-API-KEY', N8N_API_KEY);
        }
    }
}));

app.use('/api/webhook', createProxyMiddleware({
    target: N8N_URL,
    changeOrigin: true,
    pathRewrite: { '^/api/webhook': '/webhook' },
    proxyTimeout: 300000,
    timeout: 300000,
    on: {
        proxyReq: function(proxyReq) {
            proxyReq.setHeader('x-api-key', RP_API_KEY);
        }
    }
}));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Middleware de autenticacao
function auth(req, res, next) {
    if (req.session && req.session.authenticated) return next();
    if (req.path === '/' || req.path === '/login' || req.path === '/register' || req.path.startsWith('/r/') || req.path === '/releases-publicados') return next();
    if (req.path.startsWith('/api/session') || req.path.startsWith('/api/login') || req.path.startsWith('/api/register')) return next();
    if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'Nao autenticado' });
    }
    res.redirect('/');
    return;
}

// Middleware admin-only
function adminOnly(req, res, next) {
    if (req.session && req.session.authenticated && req.session.role === 'admin') return next();
    if (req.path.startsWith('/api/')) return res.status(403).json({ error: 'Acesso restrito ao administrador' });
    res.redirect('/dashboard');
    return;
}

app.use(auth);

// Rota raiz
app.get('/', function(req, res) {
    if (req.session && req.session.authenticated) return res.redirect('/dashboard');
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Session info (para o frontend saber quem esta logado)
app.get('/api/session', function(req, res) {
    if (!req.session || !req.session.authenticated) {
        return res.json({ authenticated: false });
    }
    res.json({
        authenticated: true,
        role: req.session.role || 'admin',
        cliente_id: req.session.cliente_id || null,
        cliente_nome: req.session.cliente_nome || null,
        email: req.session.email || null,
        is_admin: req.session.role === 'admin'
    });
});

// Login admin (API Key) ou cliente (email + senha)
async function handleLogin(req, res) {
    var body = req.body || {};

    // Admin login via API Key
    if (body.apiKey) {
        if (body.apiKey === RP_API_KEY) {
            req.session.authenticated = true;
            req.session.role = 'admin';
            req.session.cliente_id = null;
            req.session.cliente_nome = 'Administrador';
            req.session.email = null;
            return res.json({ ok: true, role: 'admin' });
        }
        return res.status(401).json({ ok: false, error: 'API Key invalida' });
    }

    // Cliente login via email + senha
    if (body.email && body.senha) {
        try {
            const resp = await fetch(N8N_URL + '/webhook/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-api-key': RP_API_KEY },
                body: JSON.stringify({ email: body.email, senha: body.senha })
            });
            const data = await resp.json();
            if (data.ok) {
                req.session.authenticated = true;
                req.session.role = data.is_admin ? 'admin' : 'cliente';
                req.session.cliente_id = data.cliente_id;
                req.session.cliente_nome = data.cliente_nome;
                req.session.email = data.email;
                return res.json({
                    ok: true,
                    role: req.session.role,
                    cliente_id: data.cliente_id,
                    cliente_nome: data.cliente_nome
                });
            }
            return res.status(401).json({ ok: false, error: data.error || 'Credenciais invalidas' });
        } catch(e) {
            return res.status(500).json({ ok: false, error: 'Erro ao conectar: ' + e.message });
        }
    }

    return res.status(400).json({ ok: false, error: 'Forneça apiKey ou email+senha' });
}

app.post('/api/login', handleLogin);
app.post('/login', handleLogin);

// Registro de novo cliente (auto-registro)
app.post('/api/register', async function(req, res) {
    var body = req.body || {};
    if (!body.cliente_id || !body.cliente_nome || !body.email || !body.senha) {
        return res.status(400).json({ ok: false, error: 'Campos obrigatorios: cliente_id, cliente_nome, email, senha' });
    }
    try {
        const resp = await fetch(N8N_URL + '/webhook/clientes/gerenciar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': RP_API_KEY },
            body: JSON.stringify({
                action: 'registrar',
                cliente_id: body.cliente_id,
                cliente_nome: body.cliente_nome,
                email: body.email,
                senha: body.senha,
                keywords: body.keywords || ''
            })
        });
        const data = await resp.json();
        if (data.ok) {
            return res.json({ ok: true, mensaje: 'Cadastro realizado. Faca login para continuar.' });
        }
        return res.status(400).json({ ok: false, error: data.error || 'Erro ao cadastrar' });
    } catch(e) {
        return res.status(500).json({ ok: false, error: 'Erro ao conectar: ' + e.message });
    }
});

app.get('/logout', function(req, res) {
    req.session.destroy();
    res.redirect('/');
});

// Rota publica de release publicado (/r/:id) — sem login
app.get('/r/:id', async function(req, res) {
    var id = parseInt(req.params.id, 10);
    if (!id) return res.status(404).send('Release nao encontrado');

    try {
        var resp = await fetch(N8N_URL + '/webhook/releases/listar', {
            headers: { 'x-api-key': RP_API_KEY }
        });
        var data = await resp.json();
        var releases = Array.isArray(data) ? data : [];
        var r = releases.find(function(x) { return x.id === id; });

        if (!r) return res.status(404).send('Release nao encontrado');
        if (r.status !== 'publicado') return res.status(403).send('Release nao publicado');

        var html = r.release_html || '<p>Sem conteudo</p>';
        // Corrigir ##hashtag para #hashtag
        html = html.replace(/##/g, '#');

        var page = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
            '<title>' + (r.titulo || 'Release') + '</title>' +
            '<style>' +
            'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f9fafb;margin:0;padding:20px;color:#333}' +
            '.container{max-width:700px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1)}' +
            'h1{color:#111827;font-size:28px;margin:0 0 8px}' +
            'h2{color:#6b7280;font-size:18px;font-weight:400;margin:0 0 24px}' +
            'p{line-height:1.7;font-size:15px;margin:0 0 16px}' +
            '.meta{color:#9ca3af;font-size:12px;border-top:1px solid #e5e7eb;padding-top:16px;margin-top:32px}' +
            '.hashtags{margin-top:16px}.hashtags span{color:#6c5ce7;margin-right:8px}' +
            '</style></head><body><div class="container">' + html +
            '<div class="meta">Cliente: ' + (r.cliente_nome || '-') + ' | Publicado em: ' + (r.publicado_em || r.criado_em || '-') + '<br>' +
            'Agencia Digital RP</div></div></body></html>';

        res.send(page);
    } catch(e) {
        res.status(500).send('Erro: ' + e.message);
    }
});

// Rota publica — lista de releases publicados (sem login)
app.get('/releases-publicados', async function(req, res) {
    try {
        var resp = await fetch(N8N_URL + '/webhook/releases/listar', {
            headers: { 'x-api-key': RP_API_KEY }
        });
        var data = await resp.json();
        var releases = Array.isArray(data) ? data.filter(function(r) { return r.status === 'publicado'; }) : [];

        var html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
            '<title>Releases Publicados - Agencia Digital RP</title>' +
            '<style>' +
            'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f9fafb;margin:0;padding:20px;color:#333}' +
            '.container{max-width:700px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1)}' +
            'h1{color:#111827;font-size:24px;margin:0 0 24px}' +
            '.release{border-bottom:1px solid #e5e7eb;padding:16px 0}' +
            '.release:last-child{border-bottom:none}' +
            '.release a{color:#2563eb;text-decoration:none;font-size:16px;font-weight:500}' +
            '.release a:hover{text-decoration:underline}' +
            '.meta{color:#9ca3af;font-size:12px;margin-top:4px}' +
            '</style></head><body><div class="container">' +
            '<h1>Releases Publicados</h1>';

        if (releases.length === 0) {
            html += '<p style="color:#6b7280">Nenhum release publicado ainda.</p>';
        } else {
            releases.forEach(function(r) {
                html += '<div class="release">' +
                    '<a href="/r/' + r.id + '">' + (r.titulo || 'Sem titulo') + '</a>' +
                    (r.subtitulo ? '<div style="color:#6b7280;font-size:14px;margin-top:4px">' + r.subtitulo + '</div>' : '') +
                    '<div class="meta">' + (r.cliente_nome || '-') + ' | ' + (r.publicado_em || r.criado_em || '-') + '</div>' +
                    '</div>';
            });
        }

        html += '</div></body></html>';
        res.send(html);
    } catch(e) {
        res.status(500).send('Erro: ' + e.message);
    }
});

// Paginas publicas
app.get('/register', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// Paginas autenticadas
app.get('/dashboard', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/clipping', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'clipping.html'));
});

app.get('/relatorios', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'relatorios.html'));
});

app.get('/releases', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'releases.html'));
});

app.get('/editorial', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'editorial.html'));
});

app.get('/reputacao', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'reputacao.html'));
});

// Paginas admin-only
app.use('/admin', adminOnly);
app.get('/admin/clientes', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'admin-clientes.html'));
});

app.listen(PORT, function() {
    console.log('[RP] Portal rodando em http://localhost:' + PORT);
});
