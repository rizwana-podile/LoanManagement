const { securityHeaders, buildCorsOptions } = require('../../middleware/securityHeaders');

describe('Apex Lending security headers and CORS allowlist', () => {
  test('sets defensive security headers and restricts unknown origins', () => {
    const headers = {};
    securityHeaders({}, { setHeader: (k, v) => { headers[k] = v; } }, jest.fn());
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');

    const opts = buildCorsOptions('https://lms.example.com');
    opts.origin('https://evil.example.com', (err) => {
      expect(err).toBeInstanceOf(Error);
    });
  });
});
