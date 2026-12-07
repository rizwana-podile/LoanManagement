const EMISchedule = require('../../models/EMISchedule');
const Payment = require('../../models/Payment');
const { confirmPayment, getPayments } = require('../../controllers/paymentController');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

describe('PaymentController security & validation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('rejects confirmPayment when emiId is missing or status/paymentMethod is invalid', async () => {
    const res1 = createMockRes();
    await confirmPayment({ user: { _id: 'c1', role: 'customer' }, body: {} }, res1);
    expect(res1.statusCode).toBe(400);

    const res2 = createMockRes();
    await confirmPayment(
      { user: { _id: 'c1', role: 'customer' }, body: { emiId: 'e1', status: 'bogus' } },
      res2
    );
    expect(res2.statusCode).toBe(400);

    const res3 = createMockRes();
    await confirmPayment(
      { user: { _id: 'c1', role: 'customer' }, body: { emiId: 'e1', paymentMethod: 'crypto' } },
      res3
    );
    expect(res3.statusCode).toBe(400);
  });

  test('blocks customer from confirming payment for another customer EMI (IDOR)', async () => {
    jest.spyOn(EMISchedule, 'findById').mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: 'e1',
        customer: 'other-customer-id',
        status: 'due'
      })
    });

    const res = createMockRes();
    await confirmPayment(
      { user: { _id: 'attacker-id', role: 'customer' }, body: { emiId: 'e1', status: 'successful' } },
      res
    );

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('escapes regex metacharacters and clamps pagination in getPayments', async () => {
    let capturedQuery;
    let capturedSkip;
    let capturedLimit;

    jest.spyOn(Payment, 'countDocuments').mockImplementation(async (q) => {
      capturedQuery = q;
      return 0;
    });

    const chain = {
      populate() { return this; },
      sort() { return this; },
      skip(v) { capturedSkip = v; return this; },
      limit(v) { capturedLimit = v; return Promise.resolve([]); }
    };
    jest.spyOn(Payment, 'find').mockReturnValue(chain);

    const res = createMockRes();
    await getPayments({ query: { search: 'TXN-[1]+?', page: '-2', limit: '500' } }, res);

    expect(res.statusCode).toBe(200);
    expect(capturedQuery.$or[0].transactionId.$regex).toBe('TXN-\\[1\\]\\+\\?');
    expect(capturedSkip).toBe(0);
    expect(capturedLimit).toBe(100);
    expect(res.body.page).toBe(1);
  });
});
