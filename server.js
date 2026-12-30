// Runs Next behind a device check, so the app can sit on a public address.
// Tailscale connections are trusted. Anyone else needs a registered device
// cookie, which the one-time link /register?key=DEVICE_KEY hands out.
const { createServer } = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const next = require('next');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(__dirname);

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);
const TAILSCALE_IP = process.env.TAILSCALE_IP;
const DIR = path.resolve(process.env.STORAGE_DIR || 'storage');
const DEVICES = path.join(DIR, 'devices.json');
const YEAR = 60 * 60 * 24 * 365;

const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');

const load = () => {
  try {
    return JSON.parse(fs.readFileSync(DEVICES, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { devices: [], usedKeys: [] };
    throw error;
  }
};

const save = (data) => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(DEVICES, JSON.stringify(data, null, 2), { mode: 0o600 });
};

// Only what the connection itself says: request headers can be faked.
const remoteIp = (req) => req.socket.remoteAddress.replace(/^::ffff:/, '');

const onTailnet = (req) => {
  const [a, b] = remoteIp(req).split('.').map(Number);
  const local = req.socket.localAddress.replace(/^::ffff:/, '');
  return local === TAILSCALE_IP && a === 100 && b >= 64 && b < 128;
};

const deviceName = (ua = '') => {
  const system =
    [
      [/iPhone/, 'iPhone'],
      [/iPad/, 'iPad'],
      [/Android/, 'Android'],
      [/Mac OS X/, 'Mac'],
      [/Windows/, 'Windows PC'],
      [/Linux/, 'Linux'],
    ].find(([test]) => test.test(ua))?.[1] || 'Unknown device';
  const browser =
    [
      [/CriOS|Chrome/, 'Chrome'],
      [/FxiOS|Firefox/, 'Firefox'],
      [/Safari/, 'Safari'],
    ].find(([test]) => test.test(ua))?.[1] || 'browser';
  return `${system} · ${browser}`;
};

const registered = (req) => {
  const token = /(?:^|;\s*)onus_device=([a-f0-9]{64})/.exec(
    req.headers.cookie || '',
  )?.[1];
  return !!token && load().devices.some((d) => d.token === hash(token));
};

const validKey = (key) => {
  const real = process.env.DEVICE_KEY;
  if (!real || !key) return false;
  if (load().usedKeys.includes(hash(real))) return false;
  return crypto.timingSafeEqual(
    Buffer.from(hash(key)),
    Buffer.from(hash(real)),
  );
};

const escape = (text) =>
  String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const page = (res, status, title, lines, extra = '') => {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ONUS</title><style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% -10%,#302052 0,transparent 55%),#090910;color:#f4f2ff;font:15px/1.55 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}
main{width:min(340px,86vw)}h1{font-size:12px;font-weight:800;letter-spacing:.22em;color:#a78bfa;margin:0 0 24px}
p{margin:10px 0;color:#aaa8bf;opacity:0;animation:in .3s forwards;overflow-wrap:anywhere}
h2{font-size:18px;margin:24px 0 8px;opacity:0;animation:in .3s forwards}
button{width:100%;margin-top:16px;padding:14px;border:0;border-radius:13px;background:linear-gradient(110deg,#8b5cf6,#4f46e5);color:#fff;font-size:15px;font-weight:750}
@keyframes in{to{opacity:1}}</style></head><body><main><h1>ONUS</h1>
${lines.map((l, i) => `<p style="animation-delay:${i * 0.4}s">${escape(l)}</p>`).join('')}
<h2 style="animation-delay:${lines.length * 0.4}s">${escape(title)}</h2>${extra}
</main></body></html>`);
};

const checks = (req) => [
  `Reading your IP address… ${remoteIp(req)}`,
  `Reading your device… ${deviceName(req.headers['user-agent'])}`,
];

const readForm = (req) =>
  new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1000) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(body)));
  });

const register = async (req, res, url) => {
  const key =
    req.method === 'POST'
      ? (await readForm(req)).get('key')
      : url.searchParams.get('key');
  if (!validKey(key))
    return page(
      res,
      403,
      'This link no longer works',
      [...checks(req), 'Checking the link… invalid or already used'],
    );
  // A button, so that a link preview cannot use up the link.
  if (req.method !== 'POST')
    return page(
      res,
      200,
      'Register this device?',
      [...checks(req), 'Checking the link… valid'],
      `<form method="post" action="/register"><input type="hidden" name="key" value="${escape(key)}"><button>Register this device</button></form>`,
    );
  const token = crypto.randomBytes(32).toString('hex');
  const data = load();
  data.devices.push({
    token: hash(token),
    name: deviceName(req.headers['user-agent']),
    userAgent: req.headers['user-agent'],
    ip: remoteIp(req),
    added: new Date().toISOString(),
  });
  data.usedKeys.push(hash(process.env.DEVICE_KEY));
  save(data);
  console.log('Registered', deviceName(req.headers['user-agent']), remoteIp(req));
  res.writeHead(303, {
    'Set-Cookie': `onus_device=${token}; Path=/; Max-Age=${YEAR}; HttpOnly; SameSite=Lax`,
    Location: '/',
  });
  res.end();
};

const app = next({ dev: false, dir: __dirname });

app.prepare().then(() => {
  const handle = app.getRequestHandler();
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://onus');
      if (url.pathname === '/register') return await register(req, res, url);

      const tailnet = onTailnet(req);
      if (!tailnet && !registered(req)) {
        console.log('Blocked', remoteIp(req), deviceName(req.headers['user-agent']), url.pathname);
        return page(res, 403, 'Access denied', [
          ...checks(req),
          'Checking this device is registered… not recognised',
        ]);
      }
      if (url.pathname === '/api/device') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
        return res.end(
          JSON.stringify({
            ip: remoteIp(req),
            device: deviceName(req.headers['user-agent']),
            access: tailnet ? 'Tailscale connection' : 'Registered device',
          }),
        );
      }
      await handle(req, res);
    } catch (error) {
      console.error(error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  }).listen(PORT, HOST, () => console.log(`ONUS on ${HOST}:${PORT}`));
});
