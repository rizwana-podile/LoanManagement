const { calculateEMI, generateAmortizationSchedule } = require('../../utils/emiCalculator');

describe('EMI calculator edge cases (Jest)', () => {
  test('computes equal monthly principal payments at 0% interest and rejects invalid inputs', () => {
    expect(calculateEMI(12000, 0, 12)).toBe(1000);
    expect(() => calculateEMI(0, 10, 12)).toThrow(/Principal/i);
    expect(() => calculateEMI(1000, -1, 12)).toThrow(/negative/i);
    expect(() => calculateEMI(1000, 10, 0)).toThrow(/Tenure/i);
  });

  test('schedule length matches tenure and ends with zero remainingBalance', () => {
    const result = generateAmortizationSchedule(100000, 12, 6, new Date('2026-01-15'));
    expect(result.schedule.length).toBe(6);
    expect(result.schedule[result.schedule.length - 1].remainingBalance).toBe(0);
    expect(result.totalPayable).toBeCloseTo(100000 + result.totalInterest, 2);
  });
});
