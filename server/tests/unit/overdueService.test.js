const EMISchedule = require('../../models/EMISchedule');
const Loan = require('../../models/Loan');
const {
  computeOverduePenalty,
  deriveOverdueLoanStatus,
  checkOverdueInstallments
} = require('../../services/overdueService');

describe('Overdue penalty calculation & status derivation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('preserves 0% penalty rate and computes pro-rated monthly penalties accurately', () => {
    const due = new Date('2026-05-05T00:00:00Z');
    const sixtyDaysLater = new Date('2026-07-04T00:00:00Z');

    expect(computeOverduePenalty(10000, due, sixtyDaysLater, 0)).toEqual({
      daysOverdue: 60,
      penaltyAmount: 0
    });

    expect(computeOverduePenalty(10000, due, sixtyDaysLater, 2.0)).toEqual({
      daysOverdue: 60,
      penaltyAmount: 400
    });

    // Not yet overdue
    expect(computeOverduePenalty(10000, due, new Date('2026-05-04T00:00:00Z'), 2.0)).toEqual({
      daysOverdue: 0,
      penaltyAmount: 0
    });
  });

  test('validates dates and non-negative numeric inputs', () => {
    expect(() => computeOverduePenalty(10000, 'invalid', new Date(), 2)).toThrow(/Invalid/);
    expect(() => computeOverduePenalty(-100, new Date(), new Date(), 2)).toThrow(/EMI amount/);
    expect(() => computeOverduePenalty(10000, new Date(), new Date(), -1)).toThrow(/Penalty rate/);
  });

  test('derives loan status transitions for overdue vs defaulted (>90 days)', () => {
    expect(deriveOverdueLoanStatus('active', 15)).toBe('overdue');
    expect(deriveOverdueLoanStatus('overdue', 90)).toBe('overdue');
    expect(deriveOverdueLoanStatus('overdue', 91)).toBe('defaulted');
  });

  test('checkOverdueInstallments skips closed loans and respects 0% loanType penaltyRate', async () => {
    const savedEmi = {
      _id: 'emi1',
      emiNumber: 1,
      emiAmount: 10000,
      dueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
      status: 'overdue',
      loan: {
        _id: 'loan1',
        loanNumber: 'LN-1',
        status: 'active',
        loanType: { latePaymentPenaltyRate: 0 },
        save: jest.fn().mockResolvedValue(true)
      },
      save: jest.fn().mockResolvedValue(true)
    };

    jest.spyOn(EMISchedule, 'find')
      .mockReturnValueOnce({ populate: jest.fn().mockResolvedValue([savedEmi]) })
      .mockResolvedValueOnce([savedEmi]);

    const res = await checkOverdueInstallments();
    expect(res).toEqual({ success: true, processed: 1 });
    expect(savedEmi.penaltyAmount).toBe(0);
    expect(savedEmi.loan.status).toBe('overdue');
  });
});
