const Loan = require('../../models/Loan');
const EMISchedule = require('../../models/EMISchedule');
const LoanApplication = require('../../models/LoanApplication');
const Payment = require('../../models/Payment');
const { getCustomerDashboard } = require('../../controllers/dashboardController');

describe('dashboardController guards (Jest)', () => {
  test('handles non-finite loan totals without returning NaN', async () => {
    Loan.findOne = () => ({ populate: async () => null });
    Loan.find = async () => [{ approvedAmount: 1000, totalPaid: NaN, totalOutstanding: 500, status: 'active' }];
    LoanApplication.find = () => ({ populate: async () => [] });
    Payment.find = () => ({ populate: () => ({ sort: () => ({ limit: async () => [] }) }) });
    EMISchedule.findOne = () => ({ sort: async () => null });
    const res = { statusCode: 200, body: null, status(c){this.statusCode=c;return this;}, json(d){this.body=d;return this;} };
    await getCustomerDashboard({ user: { _id: 'c1' } }, res);
    expect(res.body.stats.totalBorrowed).toBe(1000);
    expect(res.body.stats.totalPaid).toBe(0);
    expect(res.body.stats.totalOutstanding).toBe(500);
  });
});
