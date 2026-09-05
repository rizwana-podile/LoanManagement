import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Layers,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';

const COLORS = ['#0c8de4', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#ef4444'];

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');

  useEffect(() => {
    fetchDashboard(period);
  }, [period]);

  const fetchDashboard = async (selectedPeriod) => {
    setLoading(true);
    try {
      const res = await api.get(`/dashboard/admin?period=${selectedPeriod}`);
      setData(res.data);
    } catch (err) {
      console.error('Error fetching admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Computing real-time executive dashboard..." />;
  }

  const { stats, charts, recent } = data;

  return (
    <div className="space-y-8">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Executive Operations Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">Real-time credit underwriting metrics, financial portfolio, and system health</p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200 shadow-sm text-xs font-semibold">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: 'year', label: 'This Year' },
            { id: 'all', label: 'All Time' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPeriod(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                period === tab.id
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Metrics Grid (12 Key Indicators) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {/* Total Customers */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Customers</span>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><Users className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalCustomers}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> Active Borrowers
          </div>
        </div>

        {/* Total Applications */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Applications</span>
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600"><FileText className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalApplications}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1">
            Submitted to Pipeline
          </div>
        </div>

        {/* Pending Review */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pending Review</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600"><Clock className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-amber-600">{stats.pendingApplications}</div>
          <div className="text-[10px] text-amber-600 font-semibold mt-1">Awaiting Underwriter</div>
        </div>

        {/* Approved Loans */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Approved</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-emerald-600">{stats.approvedLoans}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">Ready or Disbursed</div>
        </div>

        {/* Rejected */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Rejected</span>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600"><XCircle className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-rose-600">{stats.rejectedApplications}</div>
          <div className="text-[10px] text-slate-400 font-semibold mt-1">Failed Underwriting</div>
        </div>

        {/* Active Loans */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Loans</span>
            <div className="p-1.5 rounded-lg bg-teal-50 text-teal-600"><TrendingUp className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.activeLoans}</div>
          <div className="text-[10px] text-teal-600 font-semibold mt-1">Live Portfolios</div>
        </div>

        {/* Disbursed Capital */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow md:col-span-2">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Capital Disbursed</span>
            <div className="p-1.5 rounded-lg bg-brand-50 text-brand-600"><DollarSign className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-brand-700">₹{stats.totalDisbursed.toLocaleString()}</div>
          <div className="text-[10px] text-slate-500 font-semibold mt-1">Principal Capital Advanced</div>
        </div>

        {/* Total Collected */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow md:col-span-2">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Recoveries Collected</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle className="w-4 h-4" /></div>
          </div>
          <div className="text-2xl font-black text-emerald-700">₹{stats.totalCollected.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1">Principal + Interest Collected</div>
        </div>

        {/* Outstanding Balance */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Outstanding</span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600"><DollarSign className="w-4 h-4" /></div>
          </div>
          <div className="text-xl font-extrabold text-slate-800">₹{stats.outstandingAmount.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 font-semibold mt-1">Future Receivables</div>
        </div>

        {/* Overdue / Defaulters */}
        <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-rose-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Overdue Risk</span>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600"><AlertTriangle className="w-4 h-4" /></div>
          </div>
          <div className="text-xl font-extrabold text-rose-600">₹{stats.overdueAmount.toLocaleString()}</div>
          <div className="text-[10px] text-rose-500 font-semibold mt-1">
            {stats.defaulters} Defaulter Accounts
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Monthly Trend Area Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">Disbursements vs Collections Trend</h3>
              <p className="text-xs text-slate-500">6-Month financial throughput (INR)</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">Monthly View</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrends}>
                <defs>
                  <linearGradient id="colorDisb" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0c8de4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#0c8de4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorColl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                <Legend />
                <Area type="monotone" dataKey="disbursements" name="Disbursed" stroke="#0c8de4" fillOpacity={1} fill="url(#colorDisb)" strokeWidth={2} />
                <Area type="monotone" dataKey="collections" name="Collected" stroke="#10b981" fillOpacity={1} fill="url(#colorColl)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Loan Products Distribution Pie */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Portfolio by Loan Product</h3>
            <p className="text-xs text-slate-500">Disbursed amount distribution</p>
          </div>
          <div className="h-64 flex items-center justify-center">
            {charts.loanTypeDistribution.length === 0 ? (
              <div className="text-xs text-slate-400">No active products yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.loanTypeDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="amount"
                  >
                    {charts.loanTypeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-2 space-y-1.5 max-h-24 overflow-y-auto">
            {charts.loanTypeDistribution.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                  {item.name}
                </span>
                <span className="font-semibold text-slate-900">₹{item.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-800">Recent Applications</h3>
              <p className="text-xs text-slate-500">Latest loan requests received</p>
            </div>
            <Link to="/applications" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recent.applications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No applications recorded</div>
            ) : (
              recent.applications.map((app) => (
                <div key={app._id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                      {app.customer?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">{app.customer?.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{app.applicationNumber} • {app.loanType?.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900">₹{app.requestedAmount.toLocaleString()}</div>
                    <StatusBadge status={app.status} size="sm" />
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
              <h3 className="text-base font-bold text-slate-800">Recent EMI Collections</h3>
              <p className="text-xs text-slate-500">Live verified repayments</p>
            </div>
            <Link to="/payments" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
              View Ledger <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recent.payments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No payments received yet</div>
            ) : (
              recent.payments.map((p) => (
                <div key={p._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-800">{p.customer?.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {p.receiptNumber} • {p.paymentMethod?.toUpperCase()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-emerald-700 font-mono">
                      +₹{p.totalPaid.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {new Date(p.paymentDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
