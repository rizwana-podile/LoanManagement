const { calculateEMI, generateAmortizationSchedule } = require('../../utils/emiCalculator');

describe('Apex Lending EMI Calculator', () => {
  test('validates positive principal, tenure, and non-negative interest rate', () => {
    expect(() => calculateEMI(-10000, 10, 12)).toThrow(/Principal/);
    expect(() => calculateEMI(10000, 10, 0)).toThrow(/Tenure/);
    expect(() => calculateEMI(10000, -1, 12)).toThrow(/negative/);
    expect(calculateEMI(12000, 0, 12)).toBe(1000);
  });

  test('generates consecutive monthly due dates without skipping February on Jan 31 start', () => {
    const result = generateAmortizationSchedule(100000, 12, 3, new Date(2026, 0, 31));
    expect(result.schedule).toHaveLength(3);
    expect(result.schedule[0].dueDate.getMonth()).toBe(1); // February
    expect(result.schedule[1].dueDate.getMonth()).toBe(2); // March
    expect(result.schedule[2].dueDate.getMonth()).toBe(3); // April
    expect(result.schedule[2].remainingBalance).toBe(0);
  });
});
