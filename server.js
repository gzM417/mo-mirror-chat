/**
 * 魔镜网站后端代理（零依赖，Node.js 18+）
 *
 * 作用：
 *   1. 托管本目录的静态网页；
 *   2. 把前端 POST /api/chat 的请求转发给上游大模型服务，
 *      API Key 只保存在服务器的 .env 中，浏览器永远拿不到。
 *
 * 启动：node server.js
 * 访问：http://localhost:3000/mo.html
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// ---------- 极简 .env 读取（无需安装 dotenv） ----------
function loadEnv(file) {
    try {
        const text = fs.readFileSync(file, 'utf8');
        text.split(/\r?\n/).forEach(line => {
            line = line.trim();
            if (!line || line.startsWith('#')) return;
            const idx = line.indexOf('=');
            if (idx === -1) return;
            const key = line.slice(0, idx).trim();
            let val = line.slice(idx + 1).trim();
            if ((val.startsWith('"') && val.endsWith('"')) ||
                (val.startsWith("'") && val.endsWith("'"))) {
                val = val.slice(1, -1);
            }
            if (!(key in process.env)) process.env[key] = val;
        });
    } catch (e) {
        // 没有 .env 时继续使用系统环境变量 / 默认值
    }
}
loadEnv(path.join(__dirname, '.env'));

const PORT = parseInt(process.env.PORT || '3000', 10);
const RATE_LIMIT_PER_MIN = parseInt(process.env.RATE_LIMIT_PER_MIN || '20', 10);
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 请求体上限 12MB（需容纳 base64 图片）
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ||
    `http://localhost:${PORT},http://127.0.0.1:${PORT}`)
    .split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);

// 上游供应商表：前端只能传 p1 / p2 这样的标识，真正的地址与 Key 只在服务端映射
const PROVIDERS = {
    p1: {
        label: 'API 1',
        baseUrl: (process.env.UPSTREAM_BASE_URL || 'https://free.v36.cm/v1').replace(/\/+$/, ''),
        apiKey: process.env.UPSTREAM_API_KEY || ''
    },
    p2: {
        label: 'API 2',
        baseUrl: (process.env.UPSTREAM_BASE_URL_2 || 'https://gemai.huchan.cn/v1').replace(/\/+$/, ''),
        apiKey: process.env.UPSTREAM_API_KEY_2 || ''
    }
};
for (const [id, p] of Object.entries(PROVIDERS)) {
    if (!p.apiKey) console.warn(`[警告] 供应商 ${id}（${p.label}）未配置 API Key，请检查 .env。`);
}

// ---------- 工具函数 ----------
function sendJson(res, status, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
}

// 简易内存限流：每个 IP 每分钟最多 RATE_LIMIT_PER_MIN 次
const buckets = new Map();
function isRateLimited(ip) {
    const now = Date.now();
    const win = 60 * 1000;
    let b = buckets.get(ip);
    if (!b || now - b.start >= win) b = { start: now, count: 0 };
    b.count++;
    buckets.set(ip, b);
    return b.count > RATE_LIMIT_PER_MIN;
}
setInterval(() => {
    const now = Date.now();
    for (const [ip, b] of buckets) {
        if (now - b.start > 2 * 60 * 1000) buckets.delete(ip);
    }
}, 60 * 1000).unref();

function readBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', chunk => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(new Error('PAYLOAD_TOO_LARGE'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

// ---------- /api/chat 代理 ----------
async function handleChat(req, res) {
    // 1) 来源校验：浏览器跨站请求会带 Origin，只放行白名单
    const origin = req.headers.origin;
    if (origin && !ALLOWED_ORIGINS.includes(origin.replace(/\/+$/, ''))) {
        return sendJson(res, 403, { error: { message: '来源不被允许 (403)' } });
    }
    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
    }

    // 2) 限流
    const ip = (req.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');
    if (isRateLimited(ip)) {
        res.setHeader('Retry-After', '60');
        return sendJson(res, 429, { error: { message: '请求过于频繁，请稍后再试 (429)' } });
    }

    // 3) 解析并校验请求体（只接收必要字段，防止代理被滥用）
    let payload;
    try {
        payload = JSON.parse(await readBody(req));
    } catch (e) {
        return sendJson(res, 400, {
            error: { message: e.message === 'PAYLOAD_TOO_LARGE' ? '请求内容过大 (413)' : '请求格式错误 (400)' }
        });
    }

    const model = typeof payload.model === 'string' && payload.model.trim()
        ? payload.model.trim().slice(0, 100) : null;

    // 供应商只能取服务端白名单中的 p1 / p2，伪造其它值一律拒绝
    if (payload.provider !== undefined &&
        !Object.prototype.hasOwnProperty.call(PROVIDERS, payload.provider)) {
        return sendJson(res, 400, { error: { message: '非法的供应商标识 (400)' } });
    }
    const provider = PROVIDERS[payload.provider] || PROVIDERS.p1;

    // 消息内容归一化：纯文本 string，或多模态数组（text + image_url）
    let imageCount = 0;
    const normalizeContent = (content) => {
        if (typeof content === 'string') {
            return content.trim() ? content.slice(0, 60000) : null;
        }
        if (!Array.isArray(content)) return null;
        const parts = [];
        for (const p of content) {
            if (!p || typeof p !== 'object') return null;
            if (p.type === 'text' && typeof p.text === 'string') {
                if (p.text.trim()) parts.push({ type: 'text', text: p.text.slice(0, 60000) });
            } else if (p.type === 'image_url' && p.image_url && typeof p.image_url.url === 'string') {
                const url = p.image_url.url;
                const isData = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url);
                const isHttps = /^https:\/\/\S+$/.test(url);
                if (!isData && !isHttps) return null;
                if (url.length > 6 * 1024 * 1024) return null; // 单图 dataURL ≤ 6MB
                imageCount++;
                parts.push({ type: 'image_url', image_url: { url } });
            } else {
                return null;
            }
        }
        return parts.length ? parts : null;
    };

    const messages = Array.isArray(payload.messages)
        ? payload.messages
            .filter(m => m && ['system', 'user', 'assistant'].includes(m.role))
            .map(m => ({ role: m.role, content: normalizeContent(m.content) }))
            .filter(m => m.content !== null)
            .slice(-40)
        : null;
    if (!model || !messages || messages.length === 0) {
        return sendJson(res, 400, { error: { message: '参数不合法：model / messages 必填 (400)' } });
    }
    if (imageCount > 6) {
        return sendJson(res, 400, { error: { message: '图片数量过多，单次最多 6 张 (400)' } });
    }
    const temperature = typeof payload.temperature === 'number' && isFinite(payload.temperature)
        ? Math.min(2, Math.max(0, payload.temperature)) : 0.85;
    const max_tokens = Number.isInteger(payload.max_tokens)
        ? Math.min(8192, Math.max(1, payload.max_tokens)) : 2000;

    // 思考深度档位（白名单校验，仅接受合法值）
    const reasoningEffort = ['low', 'medium', 'high'].includes(payload.reasoning_effort)
        ? payload.reasoning_effort : null;

    if (!provider.apiKey) {
        return sendJson(res, 500, { error: { message: `服务器未配置 ${provider.label} 的 API Key (500)` } });
    }

    // 4) 由后端携带对应供应商的 Key 请求上游（Key 不会出现在任何响应里）
    let upstream;
    try {
        upstream = await fetch(`${provider.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${provider.apiKey}`
            },
            body: JSON.stringify({ model, messages, temperature, max_tokens, ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}) }),
            signal: AbortSignal.timeout(60000)
        });
    } catch (e) {
        return sendJson(res, 502, { error: { message: '无法连接上游服务，请稍后重试 (502)' } });
    }

    // 5) 只回传必要字段，不透传上游完整响应
    let data = null;
    try { data = JSON.parse(await upstream.text()); } catch (e) { /* 非 JSON 响应 */ }

    if (!upstream.ok) {
        const msg = data && data.error && data.error.message
            ? data.error.message
            : `上游服务返回错误: ${upstream.status}`;
        return sendJson(res, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
            { error: { message: msg } });
    }

    const content = data && data.choices && data.choices[0] &&
        data.choices[0].message && data.choices[0].message.content;
    if (!content) {
        return sendJson(res, 502, { error: { message: '上游未返回有效内容 (502)' } });
    }
    return sendJson(res, 200, { choices: [{ message: { role: 'assistant', content } }] });
}

// ---------- 静态文件托管 ----------
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp',
    '.ico': 'image/x-icon', '.mp4': 'video/mp4'
};
// 即使被猜到路径也绝不输出的文件
const DENY_NAMES = new Set(['.env', '.gitignore', 'server.js']);

function serveStatic(req, res) {
    let urlPath;
    try {
        urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch (e) {
        return sendJson(res, 400, { error: { message: '错误的请求路径' } });
    }
    if (urlPath === '/') urlPath = '/index.html';

    // 防目录穿越
    const safePath = path.posix.normalize(urlPath).replace(/^\/+/, '');
    const filePath = path.join(__dirname, safePath);
    if (filePath !== __dirname && !filePath.startsWith(__dirname + path.sep)) {
        return sendJson(res, 403, { error: { message: '禁止访问' } });
    }
    if (DENY_NAMES.has(path.basename(filePath)) || path.basename(filePath).startsWith('.')) {
        return sendJson(res, 404, { error: { message: '文件不存在' } });
    }

    fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) {
            return sendJson(res, 404, { error: { message: '文件不存在' } });
        }
        res.writeHead(200, {
            'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
            'Cache-Control': 'no-store'
        });
        fs.createReadStream(filePath).pipe(res);
    });
}

// ---------- 路由 ----------
const server = http.createServer(async (req, res) => {
    try {
        const pathname = new URL(req.url, 'http://localhost').pathname;

        if (req.method === 'OPTIONS' && pathname === '/api/chat') {
            const origin = req.headers.origin;
            if (origin && ALLOWED_ORIGINS.includes(origin.replace(/\/+$/, ''))) {
                res.writeHead(204, {
                    'Access-Control-Allow-Origin': origin,
                    'Vary': 'Origin',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type'
                });
                return res.end();
            }
            return sendJson(res, 403, { error: { message: '来源不被允许' } });
        }

        if (pathname === '/api/chat') {
            if (req.method !== 'POST') return sendJson(res, 405, { error: { message: '只允许 POST' } });
            return await handleChat(req, res);
        }

        if (req.method === 'GET' || req.method === 'HEAD') {
            return serveStatic(req, res);
        }

        return sendJson(res, 405, { error: { message: '方法不被允许' } });
    } catch (e) {
        console.error('[服务器错误]', e);
        if (!res.headersSent) sendJson(res, 500, { error: { message: '服务器内部错误' } });
    }
});

server.listen(PORT, () => {
    console.log('==============================================');
    console.log('  魔镜后端代理已启动');
    console.log(`  网站首页 : http://localhost:${PORT}/index.html`);
    console.log(`  聊天页面 : http://localhost:${PORT}/mo.html`);
    Object.entries(PROVIDERS).forEach(([id, p]) => {
        console.log(`  上游 ${id}  : ${p.baseUrl}/chat/completions${p.apiKey ? '' : '（未配置 Key！）'}`);
    });
    console.log('  按 Ctrl+C 停止服务');
    console.log('==============================================');
});
