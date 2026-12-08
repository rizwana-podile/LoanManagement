const { EventEmitter } = require('node:events');
const app = require('../../server');

function invokeApp(method, url) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };
    req.socket = { remoteAddress: '127.0.0.1' };
    const chunks = [];
    const headers = {};
    const res = new EventEmitter();
    res.statusCode = 200;
    res.setHeader = (k, v) => { headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete headers[k.toLowerCase()]; };
    res.writeHead = (c, h = {}) => { res.statusCode = c; Object.entries(h).forEach(([k, v]) => res.setHeader(k, v)); };
    res.write = (c) => { chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))); };
    res.end = (c) => {
      if (c) res.write(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      resolve({ statusCode: res.statusCode, body: raw ? JSON.parse(raw) : null });
    };
    app(req, res);
  });
}

describe('Apex Lending /api/health endpoint', () => {
  test('returns 200 online and 404 for unknown routes', async () => {
    const health = await invokeApp('GET', '/api/health');
    expect(health.statusCode).toBe(200);
    expect(health.body.status).toBe('online');

    const missing = await invokeApp('GET', '/api/missing-route');
    expect(missing.statusCode).toBe(404);
  });
});
