/**
 * Reducing-Balance EMI Calculation Engine
 * Formula: EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * Where:
 *  P = Principal (approved amount)
 *  r = Monthly interest rate (Annual interest rate / 12 / 100)
 *  n = Number of monthly installments (tenure)
 */

function calculateEMI(principal, annualRate, tenureMonths) {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new Error('Principal must be greater than 0');
  }
  if (!Number.isFinite(tenureMonths) || tenureMonths <= 0) {
    throw new Error('Tenure months must be greater than 0');
  }
  if (!Number.isFinite(annualRate) || annualRate < 0) {
    throw new Error('Annual interest rate cannot be negative');
  }
  if (annualRate === 0) {
    return Math.round((principal / tenureMonths) * 100) / 100;
  }

  const monthlyRate = annualRate / 12 / 100;
  const numerator = principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths);
  const denominator = Math.pow(1 + monthlyRate, tenureMonths) - 1;

  const emi = numerator / denominator;
  return Math.round(emi * 100) / 100;
}

/**
 * Generate full Amortization Schedule
 * @param {Number} principal - Approved Loan Principal
 * @param {Number} annualRate - Annual Interest Rate in %
 * @param {Number} tenureMonths - Tenure in months
 * @param {Date} startDate - Disbursement date / start date
 * @returns {Object} { emiAmount, totalInterest, totalPayable, schedule }
 */
function generateAmortizationSchedule(principal, annualRate, tenureMonths, startDate = new Date()) {
  const emiAmount = calculateEMI(principal, annualRate, tenureMonths);
  const monthlyRate = annualRate / 12 / 100;

  let remainingBalance = principal;
  let totalInterest = 0;
  const schedule = [];

  const start = new Date(startDate);

  for (let month = 1; month <= tenureMonths; month++) {
    // Construct target month directly on the 5th to avoid Jan 31 -> Mar overflow
    const dueDate = new Date(start.getFullYear(), start.getMonth() + month, 5);

    let interestComponent = Math.round(remainingBalance * monthlyRate * 100) / 100;
    let principalComponent = Math.round((emiAmount - interestComponent) * 100) / 100;

    // Handle last installment edge cases to match principal exactly to 0
    if (month === tenureMonths || principalComponent > remainingBalance) {
      principalComponent = Math.round(remainingBalance * 100) / 100;
      remainingBalance = 0;
    } else {
      remainingBalance = Math.round((remainingBalance - principalComponent) * 100) / 100;
      if (remainingBalance < 0) remainingBalance = 0;
    }

    const currentEmi = Math.round((principalComponent + interestComponent) * 100) / 100;
    totalInterest = Math.round((totalInterest + interestComponent) * 100) / 100;

    schedule.push({
      emiNumber: month,
      dueDate,
      emiAmount: currentEmi,
      principalComponent,
      interestComponent,
      remainingBalance,
      status: 'upcoming'
    });
  }

  const totalPayable = Math.round((principal + totalInterest) * 100) / 100;

  return {
    emiAmount,
    totalInterest,
    totalPayable,
    schedule
  };
}

module.exports = {
  calculateEMI,
  generateAmortizationSchedule
};
