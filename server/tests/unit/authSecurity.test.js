const { createRateLimiter } = require('../../middleware/rateLimiter');
const { validateRegister, validateLogin } = require('../../middleware/validateAuth');

function mkRes() {
  const res = { statusCode: 200, headers: {}, body: null };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  return res;
}

describe('Apex Lending auth rate limiter and validation', () => {
  test('returns 429 after max attempts and rejects invalid auth payloads', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 1 });
    const next = jest.fn();
    limiter({ ip: '5.5.5.5' }, mkRes(), next);
    const blocked = mkRes();
    limiter({ ip: '5.5.5.5' }, blocked, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(blocked.statusCode).toBe(429);

    const r1 = mkRes();
    validateRegister({ body: { name: 'B', email: 'bad', password: '123' } }, r1, jest.fn());
    expect(r1.statusCode).toBe(400);

    const r2 = mkRes();
    validateLogin({ body: { email: 'bad', password: '' } }, r2, jest.fn());
    expect(r2.statusCode).toBe(400);
  });
});
