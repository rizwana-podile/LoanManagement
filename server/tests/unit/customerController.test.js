const test = require('node:test');
const assert = require('node:assert/strict');
const customerController = require('../../controllers/customerController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('validateKycIds validates PAN and Aadhaar formats strictly', () => {
  assert.ok(customerController._helpers.validateKycIds('BADPAN', undefined).error);
  assert.ok(customerController._helpers.validateKycIds(undefined, '12345').error);
  assert.equal(customerController._helpers.validateKycIds('abcde1234f', '1234 5678 9012').error, null);
});

test('getProfile rejects malformed userId ObjectId with 400', async () => {
  const res = createRes();
  await customerController.getProfile({ query: { userId: 'invalid-id' }, user: { _id: '507f1f77bcf86cd799439011', role: 'admin' } }, res);
  assert.equal(res.statusCode, 400);
});

test('updateProfile rejects malformed PAN format with 400', async () => {
  const res = createRes();
  await customerController.updateProfile({ body: { panNumber: '12345' }, user: { _id: '507f1f77bcf86cd799439011' } }, res);
  assert.equal(res.statusCode, 400);
});
