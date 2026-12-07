const Loan = require('../../models/Loan');
const EMISchedule = require('../../models/EMISchedule');
const CustomerProfile = require('../../models/CustomerProfile');
const { computeLoanTermEndDate, disburseLoan, getClosureSummary } = require('../../controllers/loanController');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

describe('LoanController disbursement date & NOC guards', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('computes loan endDate without Jan-31 month overflow into March', () => {
    const jan31 = new Date(2026, 0, 31, 10, 0, 0);
    const oneMonthLater = computeLoanTermEndDate(jan31, 1);
    expect(oneMonthLater.getFullYear()).toBe(2026);
    expect(oneMonthLater.getMonth()).toBe(1); // February
    expect(oneMonthLater.getDate()).toBe(28);

    const leapFeb = computeLoanTermEndDate(new Date(2024, 0, 31), 1);
    expect(leapFeb.getMonth()).toBe(1);
    expect(leapFeb.getDate()).toBe(29);
  });

  test('rejects invalid disbursementDate with 400', async () => {
    jest.spyOn(Loan, 'findById').mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: 'l1',
          status: 'approved',
          tenureMonths: 12
        })
      })
    });

    const res = createMockRes();
    await disburseLoan({ params: { id: 'l1' }, user: { _id: 'f1' }, body: { disbursementDate: 'not-a-date' } }, res);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Invalid disbursementDate/i);
  });

  test('handles missing loanType safely and sets closureDate to null for active loans in NOC summary', async () => {
    const fakeLoan = {
      _id: 'l1',
      loanNumber: 'LN-2026-000001',
      customer: { _id: 'c1', name: 'Rajesh', email: 'r@example.com' },
      loanType: null,
      approvedAmount: 100000,
      totalPaid: 20000,
      status: 'active',
      emiCount: 12
    };

    const populateChain = {
      populate() { return this; },
      then(resolve) { return resolve(fakeLoan); }
    };
    jest.spyOn(Loan, 'findById').mockReturnValue(populateChain);
    jest.spyOn(EMISchedule, 'find').mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    jest.spyOn(CustomerProfile, 'findOne').mockResolvedValue(null);

    const res = createMockRes();
    await getClosureSummary({ params: { id: 'l1' }, user: { _id: 'c1', role: 'customer' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.closureCertificate.loanType).toBe('N/A');
    expect(res.body.closureCertificate.closureDate).toBeNull();
    expect(res.body.closureCertificate.isFullyClosed).toBe(false);
  });
});
