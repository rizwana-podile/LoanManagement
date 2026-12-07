const { getJwtSecret } = require('../../config/jwt');

describe('Apex Lending JWT secret configuration', () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  });

  test('throws in production when JWT_SECRET is unset', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET environment variable/);
  });

  test('returns configured secret and ephemeral secret in dev', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'test';
    expect(getJwtSecret().length).toBeGreaterThanOrEqual(32);

    process.env.JWT_SECRET = 'lms-test-secret';
    expect(getJwtSecret()).toBe('lms-test-secret');
  });
});
