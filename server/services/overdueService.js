const EMISchedule = require('../models/EMISchedule');
const Loan = require('../models/Loan');
const { createNotification, notifyRoles } = require('./notificationService');
const { logAudit } = require('./auditService');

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
      const diffMs = now.getTime() - dueDate.getTime();
      const daysOverdue = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

      const loan = emi.loan;
      if (!loan || loan.status === 'closed' || loan.status === 'cancelled') {
        continue;
      }

      const penaltyRate = loan.loanType?.latePaymentPenaltyRate || 2.0; // 2% per month
      // Pro-rated monthly penalty on emiAmount
      const penaltyAmount = Math.round((emi.emiAmount * (penaltyRate / 100) * Math.max(1, daysOverdue / 30)) * 100) / 100;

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
      if (daysOverdue > 90) {
        loan.status = 'defaulted';
      } else if (loan.status === 'active') {
        loan.status = 'overdue';
      }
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

module.exports = { checkOverdueInstallments };
