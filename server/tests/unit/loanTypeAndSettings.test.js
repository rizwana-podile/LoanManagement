const LoanType = require('../../models/LoanType');
const SystemSetting = require('../../models/SystemSetting');
const { createLoanType } = require('../../controllers/loanTypeController');
const { updateSettings } = require('../../controllers/settingsController');
const {
  escapeRegex,
  validateLoanTypeBounds,
  validateSettingsPayload
} = require('../../utils/catalogValidation');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; }
  };
}

describe('LoanType and SystemSetting validation & sanitization', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('escapes regex metacharacters and rejects inverted min/max bounds', () => {
    expect(escapeRegex('Home Loan (Plus)+')).toBe('Home Loan \\(Plus\\)\\+');
    expect(validateLoanTypeBounds({ minAmount: 500000, maxAmount: 100000 })).toMatch(/minAmount/);
    expect(validateLoanTypeBounds({ minTenure: 36, maxTenure: 12 })).toMatch(/minTenure/);
    expect(validateLoanTypeBounds({ interestRate: -1 })).toMatch(/interestRate/);
    expect(validateLoanTypeBounds({ processingFeeRate: 0, latePaymentPenaltyRate: 0 })).toBeNull();
  });

  test('createLoanType rejects missing name/code and preserves explicit 0 fee/penalty rates', async () => {
    const resMissing = createMockRes();
    await createLoanType({ user: { _id: 'a1' }, body: { description: 'No name' } }, resMissing);
    expect(resMissing.statusCode).toBe(400);

    jest.spyOn(LoanType, 'findOne').mockResolvedValue(null);
    const createSpy = jest.spyOn(LoanType, 'create').mockImplementation(async (doc) => ({ _id: 'lt1', ...doc }));

    const resZero = createMockRes();
    await createLoanType(
      {
        user: { _id: 'a1', name: 'Admin', role: 'admin' },
        body: {
          name: 'Zero Fee Loan (Promo)',
          code: 'zfl',
          description: 'Zero fee',
          minAmount: 10000,
          maxAmount: 100000,
          interestRate: 8.5,
          minTenure: 6,
          maxTenure: 24,
          processingFeeRate: 0,
          latePaymentPenaltyRate: 0
        }
      },
      resZero
    );

    expect(resZero.statusCode).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({
      processingFeeRate: 0,
      latePaymentPenaltyRate: 0,
      code: 'ZFL'
    }));
  });

  test('validateSettingsPayload strips disallowed fields and rejects negative rates', async () => {
    const { updates } = validateSettingsPayload({
      companyName: 'New Corp',
      _id: 'injected',
      __v: 99,
      defaultPenaltyRate: 0
    });
    expect(updates).toEqual({ companyName: 'New Corp', defaultPenaltyRate: 0 });

    const findOneSpy = jest.spyOn(SystemSetting, 'findOne');
    const resBad = createMockRes();
    await updateSettings({ user: { _id: 'a1' }, body: { defaultInterestRate: -5 } }, resBad);
    expect(resBad.statusCode).toBe(400);
    expect(findOneSpy).not.toHaveBeenCalled();
  });
});
