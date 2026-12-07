/**
 * Validate requested amount and tenure against loan product bounds.
 * Guards against NaN / Infinity bypassing `<` and `>` comparisons.
 */
function validateLoanApplicationTerms(requestedAmount, tenureMonths, loanType) {
  const amount = Number(requestedAmount);
  const tenure = Number(tenureMonths);

  if (requestedAmount === undefined || requestedAmount === null || requestedAmount === '' || !Number.isFinite(amount)) {
    return { valid: false, message: 'Requested amount must be a valid finite number' };
  }
  if (tenureMonths === undefined || tenureMonths === null || tenureMonths === '' || !Number.isInteger(tenure)) {
    return { valid: false, message: 'Tenure months must be a valid whole number' };
  }

  if (amount < loanType.minAmount || amount > loanType.maxAmount) {
    return {
      valid: false,
      message: `Requested amount must be between ₹${loanType.minAmount.toLocaleString()} and ₹${loanType.maxAmount.toLocaleString()}`
    };
  }

  if (tenure < loanType.minTenure || tenure > loanType.maxTenure) {
    return {
      valid: false,
      message: `Tenure must be between ${loanType.minTenure} and ${loanType.maxTenure} months`
    };
  }

  return { valid: true, amount, tenure };
}

/**
 * Resolve underwriting approval terms safely, preserving explicit 0% interest rates
 * while rejecting negative, zero, or NaN principal/tenure overrides.
 */
function resolveApprovalTerms({ approvedAmount, interestRate, tenureMonths }, application) {
  const hasAmount = approvedAmount !== undefined && approvedAmount !== null && approvedAmount !== '';
  const hasRate = interestRate !== undefined && interestRate !== null && interestRate !== '';
  const hasTenure = tenureMonths !== undefined && tenureMonths !== null && tenureMonths !== '';

  const finalAmount = hasAmount ? Number(approvedAmount) : application.requestedAmount;
  const finalRate = hasRate ? Number(interestRate) : application.loanType.interestRate;
  const finalTenure = hasTenure ? Number(tenureMonths) : application.tenureMonths;

  if (!Number.isFinite(finalAmount) || finalAmount <= 0) {
    return { valid: false, message: 'Approved amount must be greater than 0' };
  }
  if (!Number.isFinite(finalRate) || finalRate < 0) {
    return { valid: false, message: 'Interest rate cannot be negative' };
  }
  if (!Number.isInteger(finalTenure) || finalTenure <= 0) {
    return { valid: false, message: 'Tenure months must be a positive integer' };
  }

  return { valid: true, finalAmount, finalRate, finalTenure };
}

function escapeRegex(input, maxLength = 100) {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLength).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clampPagination(page, limit, maxLimit = 100) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(maxLimit, Math.max(1, Number.parseInt(limit, 10) || 10));
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}

module.exports = {
  validateLoanApplicationTerms,
  resolveApprovalTerms,
  escapeRegex,
  clampPagination
};
