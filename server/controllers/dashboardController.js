const User = require('../models/User');
const LoanApplication = require('../models/LoanApplication');
const Loan = require('../models/Loan');
const EMISchedule = require('../models/EMISchedule');
const Payment = require('../models/Payment');
const LoanType = require('../models/LoanType');
const AuditLog = require('../models/AuditLog');

// Helper to calculate date boundaries
const getDateBoundary = (period) => {
  if (period === 'today') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return start;
  } else if (period === '7d') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d;
  } else if (period === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d;
  } else if (period === 'year') {
    return new Date(new Date().getFullYear(), 0, 1);
  }
  return null;
};

// @desc    Admin Dashboard Metrics & Charts
// @route   GET /api/dashboard/admin
// @access  Private (Admin)
const getAdminDashboard = async (req, res) => {
  try {
    const { period = 'all' } = req.query;
    const boundary = getDateBoundary(period);
    const dateQuery = boundary ? { createdAt: { $gte: boundary } } : {};

    // Counts
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalApplications = await LoanApplication.countDocuments(dateQuery);
    const pendingApplications = await LoanApplication.countDocuments({
      ...dateQuery,
      status: { $in: ['submitted', 'under_review', 'documents_required', 'verification_pending'] }
    });
    const approvedApplications = await LoanApplication.countDocuments({ ...dateQuery, status: 'approved' });
    const rejectedApplications = await LoanApplication.countDocuments({ ...dateQuery, status: 'rejected' });

    const activeLoans = await Loan.countDocuments({ status: 'active' });
    const closedLoans = await Loan.countDocuments({ status: 'closed' });
    const overdueLoansCount = await Loan.countDocuments({ status: { $in: ['overdue', 'defaulted'] } });
    const defaultersCount = await Loan.countDocuments({
      $or: [{ status: 'defaulted' }, { overdueEmiCount: { $gte: 2 } }]
    });

    // Financial aggregations
    const loansFinancials = await Loan.aggregate([
      {
        $group: {
          _id: null,
          totalDisbursed: { $sum: '$approvedAmount' },
          totalOutstanding: { $sum: '$totalOutstanding' },
          outstandingPrincipal: { $sum: '$outstandingPrincipal' },
          outstandingInterest: { $sum: '$outstandingInterest' }
        }
      }
    ]);

    const paymentsFinancials = await Payment.aggregate([
      { $match: { status: 'successful' } },
      {
        $group: {
          _id: null,
          totalCollected: { $sum: '$totalPaid' },
          totalLateFees: { $sum: '$lateFee' }
        }
      }
    ]);

    // Overdue amount
    const overdueAgg = await EMISchedule.aggregate([
      { $match: { status: 'overdue' } },
      {
        $group: {
          _id: null,
          totalOverdue: { $sum: { $add: ['$emiAmount', '$penaltyAmount'] } }
        }
      }
    ]);

    const stats = {
      totalCustomers,
      totalApplications,
      pendingApplications,
      approvedLoans: approvedApplications,
      rejectedApplications,
      activeLoans,
      closedLoans,
      overdueLoans: overdueLoansCount,
      defaulters: defaultersCount,
      totalDisbursed: loansFinancials[0]?.totalDisbursed || 0,
      totalCollected: paymentsFinancials[0]?.totalCollected || 0,
      outstandingAmount: loansFinancials[0]?.totalOutstanding || 0,
      overdueAmount: overdueAgg[0]?.totalOverdue || 0,
      penaltiesCollected: paymentsFinancials[0]?.totalLateFees || 0
    };

    // Chart 1: Application Status Distribution
    const statusDistributionRaw = await LoanApplication.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const statusDistribution = statusDistributionRaw.map(s => ({
      name: String(s._id || 'unknown').replace(/_/g, ' ').toUpperCase(),
      value: s.count
    }));

    // Chart 2: Loan Types Distribution
    const loanTypeDistRaw = await Loan.aggregate([
      {
        $lookup: {
          from: 'loantypes',
          localField: 'loanType',
          foreignField: '_id',
          as: 'typeDoc'
        }
      },
      { $unwind: '$typeDoc' },
      {
        $group: {
          _id: '$typeDoc.name',
          count: { $sum: 1 },
          amount: { $sum: '$approvedAmount' }
        }
      }
    ]);
    const loanTypeDistribution = loanTypeDistRaw.map(t => ({
      name: t._id,
      count: t.count,
      amount: t.amount
    }));

    // Chart 3: Monthly Applications & Approvals (Past 6 months)
    const monthlyTrends = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
      const monthLabel = monthStart.toLocaleString('default', { month: 'short' });

      const appCount = await LoanApplication.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd }
      });
      const approvedCount = await LoanApplication.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd },
        status: 'approved'
      });
      const rejectedCount = await LoanApplication.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd },
        status: 'rejected'
      });

      // Collections in month
      const collectionAgg = await Payment.aggregate([
        {
          $match: {
            status: 'successful',
            paymentDate: { $gte: monthStart, $lte: monthEnd }
          }
        },
        { $group: { _id: null, total: { $sum: '$totalPaid' } } }
      ]);

      // Disbursements in month
      const disbAgg = await Loan.aggregate([
        {
          $match: {
            disbursementDate: { $gte: monthStart, $lte: monthEnd }
          }
        },
        { $group: { _id: null, total: { $sum: '$approvedAmount' } } }
      ]);

      monthlyTrends.push({
        month: monthLabel,
        applications: appCount,
        approved: approvedCount,
        rejected: rejectedCount,
        collections: collectionAgg[0]?.total || 0,
        disbursements: disbAgg[0]?.total || 0
      });
    }

    // Recent activity streams
    const recentApplications = await LoanApplication.find()
      .populate('customer', 'name email avatar')
      .populate('loanType', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    const recentPayments = await Payment.find({ status: 'successful' })
      .populate('customer', 'name email')
      .populate('loan', 'loanNumber')
      .sort({ paymentDate: -1 })
      .limit(5);

    const recentCustomers = await User.find({ role: 'customer' })
      .select('name email phone createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    const recentAuditLogs = await AuditLog.find()
      .sort({ timestamp: -1 })
      .limit(6);

    res.json({
      success: true,
      stats,
      charts: {
        statusDistribution,
        loanTypeDistribution,
        monthlyTrends
      },
      recent: {
        applications: recentApplications,
        payments: recentPayments,
        customers: recentCustomers,
        auditLogs: recentAuditLogs
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Customer Dashboard Metrics
// @route   GET /api/dashboard/customer
// @access  Private (Customer)
const getCustomerDashboard = async (req, res) => {
  try {
    const customerId = req.user._id;

    // Get active loan or most recent loan
    const activeLoan = await Loan.findOne({
      customer: customerId,
      status: { $in: ['active', 'overdue', 'approved'] }
    }).populate('loanType');

    // Next EMI
    let nextEmi = null;
    let upcomingEmis = [];
    let paidEmis = [];

    if (activeLoan) {
      nextEmi = await EMISchedule.findOne({
        loan: activeLoan._id,
        status: { $in: ['due', 'overdue', 'upcoming'] }
      }).sort({ emiNumber: 1 });

      upcomingEmis = await EMISchedule.find({
        loan: activeLoan._id,
        status: { $in: ['upcoming', 'due', 'overdue'] }
      }).sort({ emiNumber: 1 }).limit(5);

      paidEmis = await EMISchedule.find({
        loan: activeLoan._id,
        status: 'paid'
      }).sort({ emiNumber: -1 }).limit(5);
    }

    // Overall customer stats
    const allLoans = await Loan.find({ customer: customerId });
    const totalBorrowed = allLoans.reduce((acc, l) => acc + (Number.isFinite(l.approvedAmount) ? l.approvedAmount : 0), 0);
    const totalPaid = allLoans.reduce((acc, l) => acc + (Number.isFinite(l.totalPaid) ? l.totalPaid : 0), 0);
    const totalOutstanding = allLoans.reduce((acc, l) => acc + (Number.isFinite(l.totalOutstanding) ? l.totalOutstanding : 0), 0);

    const activeApplications = await LoanApplication.find({
      customer: customerId,
      status: { $in: ['submitted', 'under_review', 'documents_required', 'verification_pending'] }
    }).populate('loanType');

    const recentTransactions = await Payment.find({ customer: customerId })
      .populate('loan', 'loanNumber')
      .sort({ paymentDate: -1 })
      .limit(5);

    // Chart data: Principal vs Interest vs Paid
    const loanBreakdown = activeLoan ? [
      { name: 'Total Paid', value: activeLoan.totalPaid },
      { name: 'Principal Balance', value: activeLoan.outstandingPrincipal },
      { name: 'Interest Balance', value: activeLoan.outstandingInterest }
    ] : [];

    res.json({
      success: true,
      activeLoan,
      nextEmi,
      upcomingEmis,
      paidEmis,
      stats: {
        totalLoans: allLoans.length,
        activeLoansCount: allLoans.filter(l => ['active', 'overdue'].includes(l.status)).length,
        totalBorrowed,
        totalPaid,
        totalOutstanding,
        paidEmiCount: activeLoan?.paidEmiCount || 0,
        remainingEmiCount: activeLoan ? (activeLoan.emiCount - activeLoan.paidEmiCount) : 0
      },
      activeApplications,
      recentTransactions,
      charts: {
        loanBreakdown
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Loan Officer Dashboard
// @route   GET /api/dashboard/officer
// @access  Private (Officer, Admin)
const getOfficerDashboard = async (req, res) => {
  try {
    const officerId = req.user._id;

    // Assigned applications
    const assignedApps = await LoanApplication.find({ assignedOfficer: officerId })
      .populate('customer', 'name email phone avatar')
      .populate('loanType', 'name');

    const pendingVerification = assignedApps.filter(a =>
      ['submitted', 'under_review', 'verification_pending'].includes(a.status)
    );
    const docsPending = assignedApps.filter(a => a.status === 'documents_required');
    const approved = assignedApps.filter(a => a.status === 'approved');
    const rejected = assignedApps.filter(a => a.status === 'rejected');

    // Unassigned applications queue in the system
    const unassignedQueue = await LoanApplication.find({
      assignedOfficer: null,
      status: { $in: ['submitted', 'under_review'] }
    })
      .populate('customer', 'name email')
      .populate('loanType', 'name')
      .sort({ createdAt: 1 })
      .limit(5);

    // Active loans under this officer's verified applications
    const approvedAppIds = approved.map(a => a._id);
    const activeLoansUnderOfficer = await Loan.find({
      application: { $in: approvedAppIds },
      status: { $in: ['active', 'overdue'] }
    }).populate('customer', 'name').populate('loanType', 'name');

    const stats = {
      totalAssigned: assignedApps.length,
      pendingVerification: pendingVerification.length,
      documentsPending: docsPending.length,
      approvedCount: approved.length,
      rejectedCount: rejected.length,
      activeLoansCount: activeLoansUnderOfficer.length,
      unassignedInQueue: unassignedQueue.length
    };

    // Pipeline status distribution
    const pipeline = [
      { name: 'Pending Review', count: pendingVerification.length },
      { name: 'Docs Required', count: docsPending.length },
      { name: 'Approved', count: approved.length },
      { name: 'Rejected', count: rejected.length }
    ];

    res.json({
      success: true,
      stats,
      assignedApplications: assignedApps.slice(0, 10),
      pendingVerificationQueue: pendingVerification.slice(0, 5),
      unassignedQueue,
      activeLoansUnderOfficer: activeLoansUnderOfficer.slice(0, 5),
      charts: {
        pipeline
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Finance Dashboard
// @route   GET /api/dashboard/finance
// @access  Private (Finance, Admin)
const getFinanceDashboard = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    // Disbursements aggregate
    const loansFinancials = await Loan.aggregate([
      {
        $group: {
          _id: null,
          totalDisbursed: { $sum: '$approvedAmount' },
          outstandingPrincipal: { $sum: '$outstandingPrincipal' },
          outstandingInterest: { $sum: '$outstandingInterest' },
          totalOutstanding: { $sum: '$totalOutstanding' }
        }
      }
    ]);

    // Collections aggregations
    const allCollections = await Payment.aggregate([
      { $match: { status: 'successful' } },
      {
        $group: {
          _id: null,
          totalCollected: { $sum: '$totalPaid' },
          penaltiesCollected: { $sum: '$lateFee' }
        }
      }
    ]);

    const todayCollections = await Payment.aggregate([
      {
        $match: {
          status: 'successful',
          paymentDate: { $gte: todayStart }
        }
      },
      { $group: { _id: null, total: { $sum: '$totalPaid' } } }
    ]);

    const monthlyCollections = await Payment.aggregate([
      {
        $match: {
          status: 'successful',
          paymentDate: { $gte: monthStart }
        }
      },
      { $group: { _id: null, total: { $sum: '$totalPaid' } } }
    ]);

    // Overdue aggregate
    const overdueAgg = await EMISchedule.aggregate([
      { $match: { status: 'overdue' } },
      {
        $group: {
          _id: null,
          totalOverdue: { $sum: { $add: ['$emiAmount', '$penaltyAmount'] } },
          totalPenalties: { $sum: '$penaltyAmount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Pending disbursement queue
    const pendingDisbursements = await Loan.find({
      status: 'approved'
    })
      .populate('customer', 'name email phone')
      .populate('loanType', 'name')
      .sort({ createdAt: -1 });

    const activeLoansCount = await Loan.countDocuments({ status: 'active' });
    const defaultersCount = await Loan.countDocuments({
      $or: [{ status: 'defaulted' }, { overdueEmiCount: { $gte: 2 } }]
    });

    const stats = {
      totalDisbursed: loansFinancials[0]?.totalDisbursed || 0,
      totalCollected: allCollections[0]?.totalCollected || 0,
      todayCollection: todayCollections[0]?.total || 0,
      monthlyCollection: monthlyCollections[0]?.total || 0,
      outstandingPrincipal: loansFinancials[0]?.outstandingPrincipal || 0,
      outstandingInterest: loansFinancials[0]?.outstandingInterest || 0,
      totalOutstanding: loansFinancials[0]?.totalOutstanding || 0,
      overdueAmount: overdueAgg[0]?.totalOverdue || 0,
      penaltiesCollected: allCollections[0]?.penaltiesCollected || 0,
      activeLoansCount,
      defaultersCount,
      pendingDisbursementsCount: pendingDisbursements.length
    };

    // 7-day collection trends
    const collectionTrends = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0);
      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 23, 59, 59);
      const dayLabel = dayStart.toLocaleDateString('default', { weekday: 'short', month: 'numeric', day: 'numeric' });

      const dayPayment = await Payment.aggregate([
        {
          $match: {
            status: 'successful',
            paymentDate: { $gte: dayStart, $lte: dayEnd }
          }
        },
        { $group: { _id: null, total: { $sum: '$totalPaid' } } }
      ]);

      collectionTrends.push({
        date: dayLabel,
        collection: dayPayment[0]?.total || 0
      });
    }

    // Recent payments
    const recentPayments = await Payment.find({ status: 'successful' })
      .populate('customer', 'name email')
      .populate('loan', 'loanNumber')
      .sort({ paymentDate: -1 })
      .limit(6);

    res.json({
      success: true,
      stats,
      pendingDisbursements,
      recentPayments,
      charts: {
        collectionTrends,
        disbursementVsCollection: [
          { name: 'Disbursed', amount: stats.totalDisbursed },
          { name: 'Collected', amount: stats.totalCollected },
          { name: 'Outstanding', amount: stats.totalOutstanding }
        ]
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAdminDashboard,
  getCustomerDashboard,
  getOfficerDashboard,
  getFinanceDashboard
};
