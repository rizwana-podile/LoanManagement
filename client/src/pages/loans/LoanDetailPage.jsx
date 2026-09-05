import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import PaymentModal from '../../components/payments/PaymentModal';
import ReceiptModal from '../../components/payments/ReceiptModal';
import NocModal from '../../components/loans/NocModal';
import {
  DollarSign,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Award,
  Printer,
  Send,
  ArrowLeft,
  Receipt,
  FileCheck,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

const LoanDetailPage = () => {
  const { id } = useParams();
  const { role, user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [selectedEmiForPay, setSelectedEmiForPay] = useState(null);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState(null);
  const [nocModalOpen, setNocModalOpen] = useState(false);
  const [nocData, setNocData] = useState(null);

  // Disbursal modal state
  const [disburseModalOpen, setDisburseModalOpen] = useState(false);
  const [disbRef, setDisbRef] = useState('');
  const [disbursing, setDisbursing] = useState(false);
  const [overdueChecking, setOverdueChecking] = useState(false);

  useEffect(() => {
    fetchLoanDetails();
  }, [id]);

  const fetchLoanDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/loans/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisburse = async (e) => {
    e.preventDefault();
    setDisbursing(true);
    try {
      await api.post(`/loans/${id}/disburse`, {
        disbursementRef: disbRef || `DISB-NEFT-${Date.now()}`,
        disbursementDate: new Date()
      });
      setDisburseModalOpen(false);
      fetchLoanDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Disbursement failed');
    } finally {
      setDisbursing(false);
    }
  };

  const handleOpenNoc = async () => {
    try {
      const res = await api.get(`/loans/${id}/closure-summary`);
      setNocData(res.data.closureCertificate);
      setNocModalOpen(true);
    } catch (err) {
      alert('Could not fetch closure certificate');
    }
  };

  const handleRunOverdueCheck = async () => {
    setOverdueChecking(true);
    try {
      await api.post('/loans/check-overdue');
      await fetchLoanDetails();
      alert('Overdue check engine completed successfully. Installments & penalties refreshed.');
    } catch (err) {
      alert('Overdue check failed');
    } finally {
      setOverdueChecking(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Loading loan amortization ledger..." />;
  }

  const { loan, customerProfile, emiSchedule } = data;
  const borrower = loan.customer || {};
  const loanType = loan.loanType || {};

  const canDisburse = (role === 'admin' || role === 'finance') && loan.status === 'approved';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">{loan.loanNumber}</h1>
              <StatusBadge status={loan.status} size="sm" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Borrower: <strong className="text-slate-800">{borrower.name}</strong> • Product: {loanType.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Overdue check manual runner (For testing late fees / penalties on demand) */}
          {(role === 'admin' || role === 'finance') && (
            <button
              onClick={handleRunOverdueCheck}
              disabled={overdueChecking}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
              title="Recalculate overdue days and apply late penalties across database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${overdueChecking ? 'animate-spin' : ''}`} />
              Check Overdue / Penalties
            </button>
          )}

          {canDisburse && (
            <button
              onClick={() => {
                setDisbRef(`DISB-NEFT-${Math.floor(100000 + Math.random() * 900000)}`);
                setDisburseModalOpen(true);
              }}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all"
            >
              <Send className="w-4 h-4" />
              Disburse Capital (₹{loan.netDisbursementAmount?.toLocaleString()})
            </button>
          )}

          {loan.status === 'closed' && (
            <button
              onClick={handleOpenNoc}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all"
            >
              <Award className="w-4 h-4" />
              View No Dues Certificate (NOC)
            </button>
          )}
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Sanctioned Principal</span>
          <div className="text-xl font-black text-slate-900 mt-1">₹{loan.approvedAmount.toLocaleString()}</div>
          <span className="text-[10px] text-slate-500">{loan.tenureMonths} Months Term</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Reducing Interest Rate</span>
          <div className="text-xl font-black text-brand-600 mt-1">{loan.interestRate}% p.a.</div>
          <span className="text-[10px] text-slate-500">Monthly Reducing</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Monthly EMI</span>
          <div className="text-xl font-black text-slate-800 mt-1">₹{loan.emiAmount.toLocaleString()}</div>
          <span className="text-[10px] text-slate-500">Fixed Monthly Obligation</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Outstanding</span>
          <div className="text-xl font-black text-brand-700 mt-1">₹{loan.totalOutstanding.toLocaleString()}</div>
          <span className="text-[10px] text-slate-400">Principal + Interest Balance</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Amount Repaid</span>
          <div className="text-xl font-black text-emerald-600 mt-1">₹{loan.totalPaid.toLocaleString()}</div>
          <span className="text-[10px] text-emerald-600 font-semibold">{loan.paidEmiCount} of {loan.emiCount} EMIs Paid</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Disbursement Ref</span>
          <div className="text-xs font-mono font-bold text-slate-800 mt-1 truncate">
            {loan.disbursementRef || 'Pending Disbursal'}
          </div>
          <span className="text-[10px] text-slate-400">
            {loan.disbursementDate ? new Date(loan.disbursementDate).toLocaleDateString() : 'Awaiting transfer'}
          </span>
        </div>
      </div>

      {/* Reducing-Balance Amortization Schedule Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">EMI Amortization Repayment Schedule</h3>
            <p className="text-xs text-slate-500">
              Computed mathematically with reducing-balance formula: P × r × (1+r)^n / ((1+r)^n - 1)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Paid</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Due</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Overdue</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Upcoming</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider">
              <tr>
                <th className="py-3 px-3.5">EMI #</th>
                <th className="py-3 px-3.5">Due Date</th>
                <th className="py-3 px-3.5">EMI Amount</th>
                <th className="py-3 px-3.5">Principal</th>
                <th className="py-3 px-3.5">Interest</th>
                <th className="py-3 px-3.5">Remaining Balance</th>
                <th className="py-3 px-3.5">Late Fee</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {emiSchedule.map((inst) => (
                <tr key={inst._id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3.5 font-bold font-mono text-slate-900">
                    #{inst.emiNumber}
                  </td>
                  <td className="py-3 px-3.5 font-medium text-slate-800">
                    {new Date(inst.dueDate).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-3.5 font-bold text-slate-900">
                    ₹{inst.emiAmount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 text-slate-600">
                    ₹{inst.principalComponent.toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 text-slate-600">
                    ₹{inst.interestComponent.toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-slate-800">
                    ₹{inst.remainingBalance.toLocaleString()}
                  </td>
                  <td className="py-3 px-3.5">
                    {inst.penaltyAmount > 0 ? (
                      <span className="text-rose-600 font-bold font-mono">
                        +₹{inst.penaltyAmount.toLocaleString()} ({inst.daysOverdue}d)
                      </span>
                    ) : (
                      <span className="text-slate-400">₹0</span>
                    )}
                  </td>
                  <td className="py-3 px-3.5">
                    <StatusBadge status={inst.status} size="sm" />
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {['due', 'overdue'].includes(inst.status) ? (
                      <button
                        onClick={() => setSelectedEmiForPay(inst)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all"
                      >
                        Pay EMI
                      </button>
                    ) : inst.status === 'paid' ? (
                      <button
                        onClick={() => setSelectedPaymentForReceipt(inst.paymentRef || {
                          receiptNumber: `RCP-PAID-${inst.emiNumber}`,
                          transactionId: `TXN-PAID-${inst.emiNumber}`,
                          customer: borrower,
                          loan,
                          emiSchedule: inst,
                          amount: inst.emiAmount,
                          lateFee: inst.penaltyAmount,
                          totalPaid: inst.paidAmount || inst.emiAmount,
                          paymentMethod: 'net_banking',
                          paymentDate: inst.paymentDate || inst.dueDate
                        })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors"
                      >
                        <Receipt className="w-3 h-3" /> Receipt
                      </button>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Scheduled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disburse Modal */}
      {disburseModalOpen && (
        <Modal
          isOpen={disburseModalOpen}
          onClose={() => setDisburseModalOpen(false)}
          title={`Disburse Loan: ${loan.loanNumber}`}
          subtitle={`Borrower: ${borrower.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleDisburse} className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between"><span>Principal Sanctioned:</span> <strong className="text-slate-900">₹{loan.approvedAmount?.toLocaleString()}</strong></div>
              <div className="flex justify-between text-slate-500"><span>Processing Fee:</span> <span>-₹{loan.processingFee?.toLocaleString()}</span></div>
              <div className="flex justify-between font-bold text-sm text-brand-700 pt-1 border-t border-slate-200">
                <span>Net Transfer Amount:</span>
                <span>₹{loan.netDisbursementAmount?.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Banking UTR / Reference</label>
              <input
                type="text"
                value={disbRef}
                onChange={(e) => setDisbRef(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDisburseModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={disbursing}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20"
              >
                {disbursing ? 'Transferring...' : 'Confirm Disbursal'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Payment Gateway Modal */}
      {selectedEmiForPay && (
        <PaymentModal
          isOpen={!!selectedEmiForPay}
          onClose={() => setSelectedEmiForPay(null)}
          emi={selectedEmiForPay}
          loan={loan}
          onSuccess={() => {
            fetchLoanDetails();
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

      {/* NOC Modal */}
      {nocModalOpen && (
        <NocModal
          isOpen={nocModalOpen}
          onClose={() => setNocModalOpen(false)}
          closureData={nocData}
        />
      )}
    </div>
  );
};

export default LoanDetailPage;
