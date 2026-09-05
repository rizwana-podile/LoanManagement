import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ReceiptModal from '../../components/payments/ReceiptModal';
import {
  CreditCard,
  Search,
  Receipt,
  Download,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const PaymentsLedgerPage = () => {
  const { role } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedPayment, setSelectedPayment] = useState(null);

  useEffect(() => {
    fetchPayments();
  }, [search, paymentMethod, page]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      if (role === 'customer') {
        const res = await api.get('/payments/my-history');
        setPayments(res.data.payments || []);
        setTotalCount(res.data.payments?.length || 0);
        setTotalPages(1);
      } else {
        const params = new URLSearchParams({ page, limit: 12 });
        if (search) params.append('search', search);
        if (paymentMethod !== 'all') params.append('paymentMethod', paymentMethod);

        const res = await api.get(`/payments?${params.toString()}`);
        setPayments(res.data.payments || []);
        setTotalPages(res.data.pages || 1);
        setTotalCount(res.data.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          {role === 'customer' ? 'My Repayment Transactions' : 'Repayments & Transaction Ledger'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Complete verified record of EMI clearing, gateway transaction IDs, and official bank receipts
        </p>
      </div>

      {/* Filter Bar for Staff */}
      {role !== 'customer' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Transaction ID (TXN-...) or Receipt Number (RCP-...)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white"
            />
          </div>

          <select
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="all">All Payment Channels</option>
            <option value="upi">UPI / QR</option>
            <option value="net_banking">Net Banking</option>
            <option value="debit_card">Debit Cards</option>
            <option value="bank_transfer">Bank Transfer / NEFT</option>
          </select>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <LoadingSpinner text="Reading transaction settlement logs..." />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No transactions found"
          description="No payment records match your query."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Receipt #</th>
                  <th className="py-3.5 px-4">Transaction ID</th>
                  {role !== 'customer' && <th className="py-3.5 px-4">Customer</th>}
                  <th className="py-3.5 px-4">Loan Account</th>
                  <th className="py-3.5 px-4">Base EMI</th>
                  <th className="py-3.5 px-4">Late Fee</th>
                  <th className="py-3.5 px-4">Total Paid</th>
                  <th className="py-3.5 px-4">Channel</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Payment Timestamp</th>
                  <th className="py-3.5 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                      {p.transactionId}
                    </td>
                    {role !== 'customer' && (
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {p.customer?.name}
                      </td>
                    )}
                    <td className="py-3.5 px-4 font-mono text-brand-700 font-medium">
                      {p.loan?.loanNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      ₹{p.amount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-rose-600 font-semibold">
                      {p.lateFee > 0 ? `+₹${p.lateFee?.toLocaleString()}` : '₹0'}
                    </td>
                    <td className="py-3.5 px-4 font-black text-emerald-700">
                      ₹{p.totalPaid?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 uppercase font-semibold text-[10px] text-slate-500">
                      {p.paymentMethod?.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {new Date(p.paymentDate).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedPayment(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                      >
                        <Receipt className="w-3 h-3" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {role !== 'customer' && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Showing {payments.length} of {totalCount} records</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-semibold text-slate-700">Page {page} of {totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedPayment && (
        <ReceiptModal
          isOpen={!!selectedPayment}
          onClose={() => setSelectedPayment(null)}
          payment={selectedPayment}
        />
      )}
    </div>
  );
};

export default PaymentsLedgerPage;
