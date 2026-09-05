import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import PaymentModal from '../../components/payments/PaymentModal';
import ReceiptModal from '../../components/payments/ReceiptModal';
import {
  DollarSign,
  Calendar,
  CreditCard,
  FilePlus,
  HelpCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Percent,
  Receipt
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

const COLORS = ['#10b981', '#0c8de4', '#f59e0b'];

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedEmiForPay, setSelectedEmiForPay] = useState(null);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/customer');
      setData(res.data);
    } catch (err) {
      console.error('Customer dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Retrieving your borrower portfolio..." />;
  }

  const { activeLoan, nextEmi, upcomingEmis, stats, activeApplications, recentTransactions, charts } = data;

  const progressPercent = activeLoan && activeLoan.totalPayable > 0
    ? Math.min(100, Math.round((activeLoan.totalPaid / activeLoan.totalPayable) * 100))
    : 0;

  return (
    <div className="space-y-8">
      {/* Welcome & Credit Health Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">Borrower Portal</span>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Welcome back, {user?.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Account Status: <span className="font-semibold text-emerald-600">KYC Verified & Prime Eligible</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Credit Score</div>
              <div className="text-sm font-black text-slate-800">785 • Excellent</div>
            </div>
          </div>

          <Link
            to="/apply"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all"
          >
            <FilePlus className="w-4 h-4" />
            Apply for New Loan
          </Link>
        </div>
      </div>

      {/* Hero Active Loan Repayment Card (If Active Loan Exists) */}
      {activeLoan ? (
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-8 translate-y-8">
            <DollarSign className="w-80 h-80 text-white" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            {/* Left side: Loan details */}
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-brand-500/20 border border-brand-400/30 text-brand-300 rounded-full text-xs font-bold uppercase tracking-wider">
                  {activeLoan.loanType?.name || 'Active Loan'}
                </span>
                <span className="text-xs text-slate-400 font-mono">{activeLoan.loanNumber}</span>
                <StatusBadge status={activeLoan.status} size="sm" />
              </div>

              <div>
                <div className="text-xs text-slate-400 font-medium">Sanctioned Loan Principal</div>
                <div className="text-3xl sm:text-4xl font-black text-white mt-0.5">
                  ₹{activeLoan.approvedAmount.toLocaleString()}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Repayment Progress: <strong className="text-emerald-400">{progressPercent}%</strong></span>
                  <span>{activeLoan.paidEmiCount} of {activeLoan.emiCount} EMIs Settled</span>
                </div>
                <div className="w-full h-2.5 bg-slate-700/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-brand-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
              </div>

              {/* Key numbers grid */}
              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-700/60 text-xs">
                <div>
                  <div className="text-slate-400">Total Repaid</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">₹{activeLoan.totalPaid.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400">Remaining Balance</div>
                  <div className="text-sm font-bold text-white mt-0.5">₹{activeLoan.totalOutstanding.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400">Interest Rate</div>
                  <div className="text-sm font-bold text-brand-300 mt-0.5">{activeLoan.interestRate}% p.a.</div>
                </div>
              </div>
            </div>

            {/* Right side: Next EMI callout box */}
            {nextEmi ? (
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/15 max-w-sm w-full space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Next Installment Due</span>
                  <StatusBadge status={nextEmi.status} size="sm" />
                </div>

                <div>
                  <div className="text-xs text-slate-300">Installment #{nextEmi.emiNumber} Amount</div>
                  <div className="text-2xl font-black text-white mt-0.5">₹{nextEmi.emiAmount.toLocaleString()}</div>
                  {nextEmi.penaltyAmount > 0 && (
                    <div className="text-xs text-rose-400 font-semibold mt-1">
                      + ₹{nextEmi.penaltyAmount} Late Fee (Overdue by {nextEmi.daysOverdue} days)
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Calendar className="w-4 h-4 text-brand-400" />
                  <span>Due Date: <strong>{new Date(nextEmi.dueDate).toLocaleDateString()}</strong></span>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => setSelectedEmiForPay(nextEmi)}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-900 rounded-xl text-sm font-extrabold shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    Pay Next EMI Now
                  </button>
                  <Link
                    to={`/my-loans/${activeLoan._id}`}
                    className="block text-center text-xs text-slate-300 hover:text-white underline"
                  >
                    View Full Amortization Schedule
                  </Link>
                </div>
              </div>
            ) : (
              <div className="bg-white/10 p-6 rounded-2xl border border-white/15 max-w-sm w-full text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-white">All EMIs Up to Date</div>
                <p className="text-xs text-slate-300">No installments pending payment at this time.</p>
                <Link
                  to={`/my-loans/${activeLoan._id}`}
                  className="inline-block mt-2 text-xs text-brand-300 underline"
                >
                  View Loan Details
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* No active loan hero prompt */
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center max-w-2xl mx-auto space-y-4">
          <div className="w-16 h-16 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center mx-auto">
            <DollarSign className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">You Don't Have an Active Loan Currently</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Get instant approvals on Personal, Home, Vehicle, and Business loans with competitive reducing interest rates.
          </p>
          <Link
            to="/apply"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-500/25 transition-all"
          >
            Apply for a Loan Today <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Quick Action Shortcuts Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { to: '/apply', label: 'Apply Loan', icon: FilePlus, color: 'text-brand-600 bg-brand-50' },
          { to: '/my-loans', label: 'EMI Schedule', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
          { to: '/my-payments', label: 'Receipts & History', icon: Receipt, color: 'text-indigo-600 bg-indigo-50' },
          { to: '/my-applications', label: 'Application Status', icon: FileText, color: 'text-purple-600 bg-purple-50' },
          { to: '/profile', label: 'KYC & Bank Info', icon: ShieldCheck, color: 'text-teal-600 bg-teal-50' },
          { to: '/support', label: 'Support Desk', icon: HelpCircle, color: 'text-amber-600 bg-amber-50' }
        ].map((act) => (
          <Link
            key={act.to}
            to={act.to}
            className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-300 transition-all flex flex-col items-center text-center gap-2"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${act.color}`}>
              <act.icon className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800">{act.label}</span>
          </Link>
        ))}
      </div>

      {/* Upcoming EMIs & Recent Payments Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Installments */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-800">Upcoming Installments</h3>
              <p className="text-xs text-slate-500">Scheduled EMI repayment calendar</p>
            </div>
            {activeLoan && (
              <Link to={`/my-loans/${activeLoan._id}`} className="text-xs font-semibold text-brand-600 hover:underline">
                View All
              </Link>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingEmis.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No upcoming EMIs</div>
            ) : (
              upcomingEmis.map((inst) => (
                <div key={inst._id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                      #{inst.emiNumber}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">
                        {new Date(inst.dueDate).toLocaleDateString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Principal: ₹{inst.principalComponent} • Interest: ₹{inst.interestComponent}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900">₹{inst.emiAmount.toLocaleString()}</div>
                      <StatusBadge status={inst.status} size="sm" />
                    </div>
                    {['due', 'overdue'].includes(inst.status) && (
                      <button
                        onClick={() => setSelectedEmiForPay(inst)}
                        className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold shadow-sm"
                      >
                        Pay
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Repayments */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-800">Recent Payment Receipts</h3>
              <p className="text-xs text-slate-500">Official cleared transactions</p>
            </div>
            <Link to="/my-payments" className="text-xs font-semibold text-brand-600 hover:underline">
              All Receipts
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No repayment receipts found</div>
            ) : (
              recentTransactions.map((p) => (
                <div key={p._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold font-mono text-slate-800">{p.receiptNumber}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(p.paymentDate).toLocaleDateString()} • {p.paymentMethod?.toUpperCase()}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-black text-emerald-700">₹{p.totalPaid.toLocaleString()}</div>
                      <span className="text-[10px] text-emerald-600 font-semibold">Cleared</span>
                    </div>
                    <button
                      onClick={() => setSelectedPaymentForReceipt(p)}
                      className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-50 rounded-lg transition-colors"
                      title="Download / Print Official Receipt"
                    >
                      <Receipt className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Payment Gateway Modal */}
      {selectedEmiForPay && (
        <PaymentModal
          isOpen={!!selectedEmiForPay}
          onClose={() => setSelectedEmiForPay(null)}
          emi={selectedEmiForPay}
          loan={activeLoan}
          onSuccess={() => {
            fetchDashboard();
          }}
        />
      )}

      {/* Receipt Modal */}
      {selectedPaymentForReceipt && (
        <ReceiptModal
          isOpen={!!selectedPaymentForReceipt}
          onClose={() => setSelectedPaymentForReceipt(null)}
          payment={selectedPaymentForReceipt}
        />
      )}
    </div>
  );
};

export default CustomerDashboard;
