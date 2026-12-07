const LOAN_TYPE_UPDATABLE_FIELDS = [
  'name',
  'code',
  'description',
  'minAmount',
  'maxAmount',
  'interestRate',
  'interestType',
  'minTenure',
  'maxTenure',
  'processingFeeRate',
  'latePaymentPenaltyRate',
  'requiredDocuments',
  'eligibilityCriteria',
  'isActive'
];

const SYSTEM_SETTING_ALLOWED_FIELDS = [
  'companyName',
  'tagline',
  'currency',
  'currencySymbol',
  'defaultInterestRate',
  'defaultPenaltyRate',
  'defaultProcessingFeeRate',
  'emiReminderDays',
  'emailNotifications',
  'contactEmail',
  'contactPhone',
  'address'
];

function pickAllowedFields(source, allowedFields) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  const result = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
}

function escapeRegex(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateLoanTypeBounds(candidate) {
  const numericChecks = [
    ['minAmount', candidate.minAmount, true],
    ['maxAmount', candidate.maxAmount, true],
    ['minTenure', candidate.minTenure, true],
    ['maxTenure', candidate.maxTenure, true],
    ['interestRate', candidate.interestRate, false],
    ['processingFeeRate', candidate.processingFeeRate, false],
    ['latePaymentPenaltyRate', candidate.latePaymentPenaltyRate, false]
  ];

  for (const [label, val, mustBePositive] of numericChecks) {
    if (val === undefined) continue;
    const num = Number(val);
    if (!Number.isFinite(num) || (mustBePositive ? num <= 0 : num < 0)) {
      return `${label} must be a valid ${mustBePositive ? 'positive' : 'non-negative'} number`;
    }
  }

  if (
    candidate.minAmount !== undefined &&
    candidate.maxAmount !== undefined &&
    Number(candidate.minAmount) > Number(candidate.maxAmount)
  ) {
    return 'minAmount cannot exceed maxAmount';
  }

  if (
    candidate.minTenure !== undefined &&
    candidate.maxTenure !== undefined &&
    Number(candidate.minTenure) > Number(candidate.maxTenure)
  ) {
    return 'minTenure cannot exceed maxTenure';
  }

  if (candidate.interestType !== undefined && !['reducing', 'fixed'].includes(candidate.interestType)) {
    return `Invalid interestType: ${candidate.interestType}`;
  }

  return null;
}

function validateSettingsPayload(body) {
  const updates = pickAllowedFields(body, SYSTEM_SETTING_ALLOWED_FIELDS);
  const nonNegativeFields = [
    'defaultInterestRate',
    'defaultPenaltyRate',
    'defaultProcessingFeeRate',
    'emiReminderDays'
  ];

  for (const field of nonNegativeFields) {
    if (updates[field] !== undefined) {
      const num = Number(updates[field]);
      if (!Number.isFinite(num) || num < 0) {
        return { error: `${field} must be a valid non-negative number` };
      }
      updates[field] = num;
    }
  }

  return { updates };
}

module.exports = {
  LOAN_TYPE_UPDATABLE_FIELDS,
  SYSTEM_SETTING_ALLOWED_FIELDS,
  pickAllowedFields,
  escapeRegex,
  validateLoanTypeBounds,
  validateSettingsPayload
};
