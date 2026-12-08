const errorHandler = require('../../middleware/errorHandler');

function runErr(err) {
  const res = { statusCode: 200, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  errorHandler(err, {}, res, () => {});
  return res;
}

describe('Apex Lending errorHandler', () => {
  test('handles malformed JSON, TokenExpiredError, and E11000 without keyValue', () => {
    const badJson = new SyntaxError('Bad');
    badJson.status = 400;
    badJson.body = '{';
    expect(runErr(badJson).statusCode).toBe(400);
    expect(runErr({ name: 'TokenExpiredError', message: 'exp' }).statusCode).toBe(401);
    expect(runErr({ code: 11000, message: 'dup' }).statusCode).toBe(409);

    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prod = runErr(new Error('secret db leak'));
    process.env.NODE_ENV = prev;
    expect(prod.statusCode).toBe(500);
    expect(prod.body.message).toBe('Internal Server Error');
  });
});
