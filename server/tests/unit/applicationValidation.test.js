const {
  validateLoanApplicationTerms,
  resolveApprovalTerms,
  escapeRegex,
  clampPagination
} = require('../../utils/applicationValidation');

describe('Application validation & underwriting term guards', () => {
  const sampleLoanType = {
    minAmount: 10000,
    maxAmount: 500000,
    minTenure: 6,
    maxTenure: 60,
    interestRate: 11.5
  };

  test('rejects NaN, non-finite, and fractional tenure inputs instead of bypassing range checks', () => {
    expect(validateLoanApplicationTerms('not-a-number', 12, sampleLoanType).valid).toBe(false);
    expect(validateLoanApplicationTerms(Infinity, 12, sampleLoanType).valid).toBe(false);
    expect(validateLoanApplicationTerms(50000, 12.5, sampleLoanType).valid).toBe(false);
    expect(validateLoanApplicationTerms(5000, 12, sampleLoanType).valid).toBe(false);
    expect(validateLoanApplicationTerms(50000, 12, sampleLoanType)).toEqual({
      valid: true,
      amount: 50000,
      tenure: 12
    });
  });

  test('preserves 0% interest rate override and rejects negative/zero approvedAmount', () => {
    const app = { requestedAmount: 100000, tenureMonths: 24, loanType: sampleLoanType };

    const zeroRate = resolveApprovalTerms({ interestRate: 0 }, app);
    expect(zeroRate).toEqual({
      valid: true,
      finalAmount: 100000,
      finalRate: 0,
      finalTenure: 24
    });

    expect(resolveApprovalTerms({ approvedAmount: -1000 }, app).valid).toBe(false);
    expect(resolveApprovalTerms({ interestRate: -2 }, app).valid).toBe(false);
    expect(resolveApprovalTerms({ tenureMonths: 0 }, app).valid).toBe(false);
  });

  test('escapes regex metacharacters and clamps pagination safely', () => {
    expect(escapeRegex('LA-2026+(test)?')).toBe('LA-2026\\+\\(test\\)\\?');
    expect(clampPagination('0', '500')).toEqual({ page: 1, limit: 100, skip: 0 });
    expect(clampPagination('2', '25')).toEqual({ page: 2, limit: 25, skip: 25 });
  });
});
