const errorHandler = require('../../middleware/errorHandler');

const makeRes = () => ({ statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} });

describe('errorHandler middleware (Jest)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('maps CastError to 404 and duplicate key 11000 to 400', () => {
    const r1 = makeRes();
    errorHandler({ name: 'CastError', value: 'bad-id', message: 'Cast failed' }, {}, r1, () => {});
    expect(r1.statusCode).toBe(404);

    const r2 = makeRes();
    errorHandler({ code: 11000, keyValue: { email: 'a@b.com' }, message: 'dup' }, {}, r2, () => {});
    expect(r2.statusCode).toBe(400);
  });

  test('maps ValidationError to 400', () => {
    const r = makeRes();
    errorHandler({ name: 'ValidationError', errors: { amount: { message: 'Amount required' } }, message: 'val' }, {}, r, () => {});
    expect(r.statusCode).toBe(400);
  });
});
