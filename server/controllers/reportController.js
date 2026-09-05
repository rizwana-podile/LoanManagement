const Loan = require('../models/Loan');
const LoanApplication = require('../models/LoanApplication');
const Payment = require('../models/Payment');
const EMISchedule = require('../models/EMISchedule');
const User = require('../models/User');
const CustomerProfile = require('../models/CustomerProfile');

// @desc    Get dynamic reports data
// @route   GET /api/reports/:reportType
// @access  Private (Admin, Finance, Officer)
const getReport = async (req, res) => {
  try {
    const { reportType } = req.params;
    const { fromDate, toDate, status, loanType, exportCsv } = req.query;

    const dateFilter = {};
    if (fromDate || toDate) {
      if (fromDate) dateFilter.$gte = new Date(fromDate);
      if (toDate) dateFilter.$lte = new Date(new Date(toDate).setHours(23, 59, 59, 999));
    }

    let reportData = [];
    let reportTitle = '';
    let columns = [];

    switch (reportType) {
      case 'customers': {
        reportTitle = 'Customer Summary Report';
        const users = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
        reportData = await Promise.all(
          users.map(async (u) => {
            const profile = await CustomerProfile.findOne({ user: u._id });
            const loans = await Loan.find({ customer: u._id });
            const totalOutstanding = loans.reduce((acc, l) => acc + (l.totalOutstanding || 0), 0);
            return {
              customerId: u._id,
              name: u.name,
              email: u.email,
              phone: u.phone,
              city: profile?.personalInfo?.city || 'N/A',
              employmentType: profile?.employmentInfo?.employmentType || 'N/A',
              income: profile?.employmentInfo?.monthlyIncome || 0,
              kycStatus: profile?.kycStatus || 'incomplete',
              totalLoans: loans.length,
              totalOutstanding,
              joinedDate: u.createdAt.toISOString().split('T')[0]
            };
          })
        );
        columns = ['name', 'email', 'phone', 'city', 'income', 'kycStatus', 'totalLoans', 'totalOutstanding', 'joinedDate'];
        break;
      }

      case 'applications': {
        reportTitle = 'Loan Applications Report';
        const query = {};
        if (Object.keys(dateFilter).length) query.createdAt = dateFilter;
        if (status && status !== 'all') query.status = status;
        if (loanType && loanType !== 'all') query.loanType = loanType;

        const apps = await LoanApplication.find(query)
          .populate('customer', 'name email phone')
          .populate('loanType', 'name')
          .populate('assignedOfficer', 'name')
          .sort({ createdAt: -1 });

        reportData = apps.map(a => ({
          applicationNumber: a.applicationNumber,
          customerName: a.customer?.name || 'N/A',
          customerEmail: a.customer?.email || 'N/A',
          loanType: a.loanType?.name || 'N/A',
          requestedAmount: a.requestedAmount,
          tenureMonths: a.tenureMonths,
          status: a.status.toUpperCase(),
          assignedOfficer: a.assignedOfficer?.name || 'Unassigned',
          createdDate: a.createdAt.toISOString().split('T')[0]
        }));
        columns = ['applicationNumber', 'customerName', 'loanType', 'requestedAmount', 'tenureMonths', 'status', 'assignedOfficer', 'createdDate'];
        break;
      }

      case 'disbursements': {
        reportTitle = 'Loan Disbursement Report';
        const query = { status: { $in: ['active', 'overdue', 'closed', 'defaulted'] } };
        if (Object.keys(dateFilter).length) query.disbursementDate = dateFilter;
        if (loanType && loanType !== 'all') query.loanType = loanType;

        const loans = await Loan.find(query)
          .populate('customer', 'name email phone')
          .populate('loanType', 'name')
          .populate('disbursedBy', 'name')
          .sort({ disbursementDate: -1 });

        reportData = loans.map(l => ({
          loanNumber: l.loanNumber,
          customerName: l.customer?.name || 'N/A',
          loanType: l.loanType?.name || 'N/A',
          approvedAmount: l.approvedAmount,
          interestRate: `${l.interestRate}%`,
          tenureMonths: l.tenureMonths,
          processingFee: l.processingFee,
          netDisbursed: l.netDisbursementAmount,
          disbursementRef: l.disbursementRef,
          disbursedBy: l.disbursedBy?.name || 'Staff',
          disbursementDate: l.disbursementDate ? l.disbursementDate.toISOString().split('T')[0] : 'N/A',
          status: l.status.toUpperCase()
        }));
        columns = ['loanNumber', 'customerName', 'loanType', 'approvedAmount', 'interestRate', 'processingFee', 'netDisbursed', 'disbursementRef', 'disbursementDate', 'status'];
        break;
      }

      case 'collections': {
        reportTitle = 'EMI Repayments & Collections Report';
        const query = { status: 'successful' };
        if (Object.keys(dateFilter).length) query.paymentDate = dateFilter;

        const payments = await Payment.find(query)
          .populate('customer', 'name email')
          .populate('loan', 'loanNumber')
          .populate('emiSchedule', 'emiNumber')
          .sort({ paymentDate: -1 });

        reportData = payments.map(p => ({
          transactionId: p.transactionId,
          receiptNumber: p.receiptNumber,
          customerName: p.customer?.name || 'N/A',
          loanNumber: p.loan?.loanNumber || 'N/A',
          installmentNumber: p.emiSchedule?.emiNumber || 1,
          baseAmount: p.amount,
          lateFee: p.lateFee,
          totalPaid: p.totalPaid,
          paymentMethod: p.paymentMethod.toUpperCase(),
          paymentDate: p.paymentDate.toISOString().split('T')[0]
        }));
        columns = ['transactionId', 'receiptNumber', 'customerName', 'loanNumber', 'installmentNumber', 'baseAmount', 'lateFee', 'totalPaid', 'paymentMethod', 'paymentDate'];
        break;
      }

      case 'outstanding': {
        reportTitle = 'Outstanding Balances Report';
        const query = { status: { $in: ['active', 'overdue', 'defaulted'] } };
        if (loanType && loanType !== 'all') query.loanType = loanType;

        const loans = await Loan.find(query)
          .populate('customer', 'name email phone')
          .populate('loanType', 'name')
          .sort({ totalOutstanding: -1 });

        reportData = loans.map(l => ({
          loanNumber: l.loanNumber,
          customerName: l.customer?.name || 'N/A',
          loanType: l.loanType?.name || 'N/A',
          principalApproved: l.approvedAmount,
          outstandingPrincipal: l.outstandingPrincipal,
          outstandingInterest: l.outstandingInterest,
          totalOutstanding: l.totalOutstanding,
          totalPaid: l.totalPaid,
          paidEmis: `${l.paidEmiCount}/${l.emiCount}`,
          status: l.status.toUpperCase()
        }));
        columns = ['loanNumber', 'customerName', 'loanType', 'principalApproved', 'outstandingPrincipal', 'outstandingInterest', 'totalOutstanding', 'totalPaid', 'paidEmis', 'status'];
        break;
      }

      case 'overdue': {
        reportTitle = 'Overdue Loans & Installments Report';
        const overdueInstallments = await EMISchedule.find({ status: 'overdue' })
          .populate({
            path: 'loan',
            populate: { path: 'customer loanType' }
          })
          .sort({ daysOverdue: -1 });

        reportData = overdueInstallments.map(inst => ({
          loanNumber: inst.loan?.loanNumber || 'N/A',
          customerName: inst.loan?.customer?.name || 'N/A',
          customerPhone: inst.loan?.customer?.phone || 'N/A',
          installmentNumber: inst.emiNumber,
          dueDate: inst.dueDate.toISOString().split('T')[0],
          emiAmount: inst.emiAmount,
          daysOverdue: inst.daysOverdue,
          penaltyAmount: inst.penaltyAmount,
          totalPayable: Math.round((inst.emiAmount + inst.penaltyAmount) * 100) / 100,
          loanStatus: inst.loan?.status.toUpperCase() || 'N/A'
        }));
        columns = ['loanNumber', 'customerName', 'customerPhone', 'installmentNumber', 'dueDate', 'emiAmount', 'daysOverdue', 'penaltyAmount', 'totalPayable', 'loanStatus'];
        break;
      }

      case 'defaulters': {
        reportTitle = 'Defaulters & High-Risk Accounts Report';
        const defaulters = await Loan.find({
          $or: [{ status: 'defaulted' }, { overdueEmiCount: { $gte: 2 } }]
        })
          .populate('customer', 'name email phone')
          .populate('loanType', 'name')
          .sort({ overdueEmiCount: -1 });

        reportData = defaulters.map(d => ({
          loanNumber: d.loanNumber,
          customerName: d.customer?.name || 'N/A',
          customerEmail: d.customer?.email || 'N/A',
          customerPhone: d.customer?.phone || 'N/A',
          approvedAmount: d.approvedAmount,
          totalOutstanding: d.totalOutstanding,
          overdueEmis: d.overdueEmiCount,
          totalLateFeePaid: d.totalLateFeePaid,
          status: d.status.toUpperCase()
        }));
        columns = ['loanNumber', 'customerName', 'customerPhone', 'approvedAmount', 'totalOutstanding', 'overdueEmis', 'status'];
        break;
      }

      case 'revenue': {
        reportTitle = 'Financial Revenue & Collections Summary';
        const loans = await Loan.find({ status: { $in: ['active', 'closed', 'overdue', 'defaulted'] } });
        const payments = await Payment.find({ status: 'successful' });

        const totalDisbursed = loans.reduce((acc, l) => acc + (l.approvedAmount || 0), 0);
        const totalProcessingFees = loans.reduce((acc, l) => acc + (l.processingFee || 0), 0);
        const totalCollected = payments.reduce((acc, p) => acc + (p.totalPaid || 0), 0);
        const totalLateFees = payments.reduce((acc, p) => acc + (p.lateFee || 0), 0);
        const totalOutstanding = loans.reduce((acc, l) => acc + (l.totalOutstanding || 0), 0);

        reportData = [
          { metric: 'Total Capital Disbursed', value: totalDisbursed },
          { metric: 'Total Collections Received', value: totalCollected },
          { metric: 'Processing Fee Revenue', value: totalProcessingFees },
          { metric: 'Late Payment Penalties Collected', value: totalLateFees },
          { metric: 'Current Outstanding Portfolio', value: totalOutstanding },
          { metric: 'Net Realized Platform Yield', value: totalCollected - totalDisbursed + totalOutstanding }
        ];
        columns = ['metric', 'value'];
        break;
      }

      default:
        return res.status(400).json({ success: false, message: 'Invalid report type requested' });
    }

    // CSV Export option
    if (exportCsv === 'true') {
      const header = columns.join(',');
      const rows = reportData.map(row =>
        columns.map(col => `"${String(row[col] ?? '').replace(/"/g, '""')}"`).join(',')
      );
      const csv = [header, ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${reportType}_report_${Date.now()}.csv`);
      return res.status(200).send(csv);
    }

    res.json({
      success: true,
      reportType,
      title: reportTitle,
      count: reportData.length,
      columns,
      data: reportData
    });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getReport };
