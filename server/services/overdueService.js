const EMISchedule = require('../models/EMISchedule');
const Loan = require('../models/Loan');
const { createNotification, notifyRoles } = require('./notificationService');
const { logAudit } = require('./auditService');

/**
 * Compute days overdue and pro-rated monthly penalty amount for an installment.
 * Preserves explicit 0% penaltyRate instead of falling back to the 2% default.
 */
function computeOverduePenalty(emiAmount, dueDateInput, nowInput = new Date(), penaltyRate = 2.0) {
  const dueDate = new Date(dueDateInput);
  const now = new Date(nowInput);

  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(now.getTime())) {
    throw new Error('Invalid dueDate or reference date');
  }

  const amount = Number(emiAmount);
  const rate = Number(penaltyRate ?? 2.0);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('EMI amount must be a non-negative finite number');
  }
  if (!Number.isFinite(rate) || rate < 0) {
    throw new Error('Penalty rate must be a non-negative finite number');
  }

  const diffMs = now.getTime() - dueDate.getTime();
  if (diffMs <= 0) {
    return { daysOverdue: 0, penaltyAmount: 0 };
  }

  const daysOverdue = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const penaltyAmount = Math.round((amount * (rate / 100) * Math.max(1, daysOverdue / 30)) * 100) / 100;

  return { daysOverdue, penaltyAmount };
}

function deriveOverdueLoanStatus(currentStatus, daysOverdue) {
  if (daysOverdue > 90) return 'defaulted';
  if (currentStatus === 'active') return 'overdue';
  return currentStatus;
}

const checkOverdueInstallments = async () => {
  try {
    const now = new Date();
    // Find installments whose due date has passed and are not paid or waived
    const dueInstallments = await EMISchedule.find({
      dueDate: { $lt: now },
      status: { $in: ['upcoming', 'due', 'overdue'] }
    }).populate({
      path: 'loan',
      populate: { path: 'loanType customer' }
    });

    let updatedCount = 0;

    for (const emi of dueInstallments) {
      const dueDate = new Date(emi.dueDate);
      const loan = emi.loan;
      if (!loan || loan.status === 'closed' || loan.status === 'cancelled') {
        continue;
      }

      const penaltyRate = loan.loanType?.latePaymentPenaltyRate ?? 2.0;
      const { daysOverdue, penaltyAmount } = computeOverduePenalty(emi.emiAmount, dueDate, now, penaltyRate);

      const prevStatus = emi.status;
      emi.status = 'overdue';
      emi.daysOverdue = daysOverdue;
      emi.penaltyAmount = penaltyAmount;
      await emi.save();

      // Check loan overdue count & status
      const allOverdueForLoan = await EMISchedule.find({
        loan: loan._id,
        status: 'overdue'
      });

      loan.overdueEmiCount = allOverdueForLoan.length;
      loan.status = deriveOverdueLoanStatus(loan.status, daysOverdue);
      await loan.save();

      // Only notify if it wasn't already marked overdue before
      if (prevStatus !== 'overdue') {
        // Notify Customer
        await createNotification({
          recipient: emi.customer,
          type: 'emi_overdue',
          title: `EMI Payment Overdue (Installment #${emi.emiNumber})`,
          message: `Your EMI #${emi.emiNumber} of ₹${emi.emiAmount.toLocaleString()} for Loan ${loan.loanNumber} was due on ${dueDate.toLocaleDateString()}. A late penalty of ₹${penaltyAmount} has been applied. Please pay immediately to avoid legal escalation.`,
          link: `/loans/${loan._id}`
        });

        // Notify Admin & Finance
        await notifyRoles(['admin', 'finance'], {
          type: 'emi_overdue',
          title: `Overdue Alert: Loan ${loan.loanNumber}`,
          message: `Customer ${loan.customer?.name} missed installment #${emi.emiNumber}. Days overdue: ${daysOverdue}. Penalty: ₹${penaltyAmount}.`,
          link: `/loans/${loan._id}`
        });

        await logAudit({
          user: null,
          userName: 'System Cron',
          role: 'system',
          action: 'OVERDUE_PENALTY_APPLIED',
          entity: 'EMISchedule',
          entityId: emi._id,
          description: `Applied late penalty ₹${penaltyAmount} to installment #${emi.emiNumber} (${daysOverdue} days overdue)`
        });
      }

      updatedCount++;
    }

    return { success: true, processed: updatedCount };
  } catch (err) {
    console.error('[OverdueService] Error processing overdue checks:', err);
    return { success: false, error: err.message };
  }
};

module.exports = {
  checkOverdueInstallments,
  computeOverduePenalty,
  deriveOverdueLoanStatus
};
