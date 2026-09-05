import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  Send,
  Calendar,
  CheckCircle2,
  Receipt,
  FileText,
  Building,
  ArrowUpRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area } from 'recharts';

const FinanceDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLoanForDisbursal, setSelectedLoanForDisbursal] = useState(null);
  const [disbursementRef, setDisbursementRef] = useState('');
  const [disbursing, setDisbursing] = useState(false);
  const [disbursedSuccess, setDisbursedSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/finance');
      setData(res.data);
    } catch (err) {
      console.error('Finance dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisburseSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLoanForDisbursal) return;

    setDisbursing(true);
    try {
      const res = await api.post(`/loans/${selectedLoanForDisbursal._id}/disburse`, {
        disbursementRef: disbursementRef || `DISB-NEFT-${Date.now()}`,
        disbursementDate: new Date()
      });

      setDisbursedSuccess(`Successfully disbursed ₹${selectedLoanForDisbursal.netDisbursementAmount.toLocaleString()} to ${selectedLoanForDisbursal.customer?.name}. Full reducing-balance EMI schedule generated!`);
      setSelectedLoanForDisbursal(null);
      setDisbursementRef('');
      fetchDashboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Disbursement failed');
    } finally {
      setDisbursing(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Connecting to Treasury & Financial Accounting..." />;
  }

  const { stats, pendingDisbursements, recentPayments, charts } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Finance & Treasury Operations</h1>
          <p className="text-xs text-slate-500 mt-1">
            Capital disbursements, live collection reconciliations, amortization balances, and penalty ledger
          </p>
        </div>

        <Link
          to="/reports"
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md shadow-slate-900/20 flex items-center gap-1.5 self-start sm:self-auto transition-all"
        >
          <FileText className="w-4 h-4" />
          Export Financial Reports
        </Link>
      </div>

      {disbursedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{disbursedSuccess}</span>
          </div>
          <button onClick={() => setDisbursedSuccess('')} className="text-emerald-700 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Financial Primary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Disbursed Capital</div>
          <div className="text-2xl font-black text-brand-700 mt-1.5">₹{stats.totalDisbursed.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-1">Across all approved loans</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Recoveries Collected</div>
          <div className="text-2xl font-black text-emerald-700 mt-1.5">₹{stats.totalCollected.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">Principal + Interest Realized</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Today's Collections</div>
          <div className="text-2xl font-black text-emerald-600 mt-1.5">₹{stats.todayCollection.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-1">Real-time ledger updates</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">This Month's Inflow</div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">₹{stats.monthlyCollection.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 mt-1">Current monthly collections</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm">
          <div className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">Overdue Delinquency</div>
          <div className="text-2xl font-black text-rose-600 mt-1.5">₹{stats.overdueAmount.toLocaleString()}</div>
          <div className="text-[10px] text-rose-600 font-semibold mt-1">
            Penalties: ₹{stats.penaltiesCollected.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Pending Disbursement Queue (One-Click Disbursal Action) */}
      <div className="bg-white p-6 rounded-2xl border border-brand-200/80 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-xl">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Pending Capital Disbursement Queue</h3>
              <p className="text-xs text-slate-500">Loans sanctioned by underwriter awaiting fund transfer & schedule initiation</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-brand-50 text-brand-700 text-xs font-bold rounded-full">
            {pendingDisbursements.length} Ready to Disburse
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {pendingDisbursements.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No approved loans currently waiting in disbursement queue.
            </div>
          ) : (
            pendingDisbursements.map((loan) => (
              <div key={loan._id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">{loan.customer?.name}</span>
                    <span className="text-xs font-mono text-slate-400">({loan.loanNumber})</span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md">
                      {loan.loanType?.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Borrower Phone: {loan.customer?.phone} • Email: {loan.customer?.email}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 flex items-center gap-3">
                    <span>Sanctioned: <strong>₹{loan.approvedAmount?.toLocaleString()}</strong></span>
                    <span>Fee Deduction: <strong>-₹{loan.processingFee?.toLocaleString()}</strong></span>
                    <span className="text-brand-700 font-bold">Net Payout: ₹{loan.netDisbursementAmount?.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setSelectedLoanForDisbursal(loan);
                      setDisbursementRef(`DISB-NEFT-${Math.floor(100000 + Math.random() * 900000)}`);
                    }}
                    className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Disburse Net ₹{loan.netDisbursementAmount?.toLocaleString()}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Collections Area Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Daily Collections Run-Rate</h3>
            <p className="text-xs text-slate-500">Past 7 days incoming EMI clearing volume (INR)</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.collectionTrends}>
                <defs>
                  <linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                <Area type="monotone" dataKey="collection" stroke="#10b981" fillOpacity={1} fill="url(#colorDaily)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Capital Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Portfolio Capital Status</h3>
            <p className="text-xs text-slate-500">Disbursed vs Recovered vs Outstanding</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.disbursementVsCollection}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${(v/100000).toFixed(0)}L`} />
                <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                <Bar dataKey="amount" fill="#0c8de4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Disbursal Confirmation Modal */}
      {selectedLoanForDisbursal && (
        <Modal
          isOpen={!!selectedLoanForDisbursal}
          onClose={() => setSelectedLoanForDisbursal(null)}
          title={`Disburse Loan Funds: ${selectedLoanForDisbursal.loanNumber}`}
          subtitle={`Beneficiary: ${selectedLoanForDisbursal.customer?.name} • Amount: ₹${selectedLoanForDisbursal.approvedAmount?.toLocaleString()}`}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleDisburseSubmit} className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span>Sanctioned Principal:</span>
                <span className="font-bold text-slate-800">₹{selectedLoanForDisbursal.approvedAmount?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Processing Fee ({selectedLoanForDisbursal.loanType?.processingFeeRate || 1.5}%):</span>
                <span>-₹{selectedLoanForDisbursal.processingFee?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-sm text-brand-700">
                <span>Net Outflow:</span>
                <span>₹{selectedLoanForDisbursal.netDisbursementAmount?.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bank Transfer / UTR Transaction Reference
              </label>
              <input
                type="text"
                value={disbursementRef}
                onChange={(e) => setDisbursementRef(e.target.value)}
                placeholder="e.g. UTR-HDFC-987654321"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-blue-600" />
              <span>Confirming will immediately activate this loan, generate the full {selectedLoanForDisbursal.tenureMonths}-month reducing balance EMI amortization schedule, and notify the customer.</span>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedLoanForDisbursal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={disbursing}
                className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 disabled:opacity-50 flex items-center gap-1.5"
              >
                {disbursing ? 'Processing Ledger...' : 'Confirm & Disburse Funds'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default FinanceDashboard;
