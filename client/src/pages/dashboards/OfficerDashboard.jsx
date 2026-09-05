import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  FileCheck,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckSquare,
  ChevronRight,
  Search
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

const OfficerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/officer');
      setData(res.data);
    } catch (err) {
      console.error('Officer dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Loading Underwriter Workbench..." />;
  }

  const { stats, assignedApplications, pendingVerificationQueue, unassignedQueue, activeLoansUnderOfficer, charts } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Loan Officer Underwriting Workbench</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review borrower submissions, verify KYC documentation, inspect credit parameters, and record underwriting decisions.
        </p>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Assigned Files</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalAssigned}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Total in your portfolio</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-100 shadow-sm">
          <div className="text-[11px] font-bold text-amber-500 uppercase">Verification Pending</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{stats.pendingVerification}</div>
          <div className="text-[10px] text-amber-600 mt-0.5">Require your review</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-orange-100 shadow-sm">
          <div className="text-[11px] font-bold text-orange-500 uppercase">Docs Requested</div>
          <div className="text-2xl font-black text-orange-600 mt-1">{stats.documentsPending}</div>
          <div className="text-[10px] text-orange-600 mt-0.5">Waiting on customer</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-500 uppercase">Approved by You</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{stats.approvedCount}</div>
          <div className="text-[10px] text-emerald-600 mt-0.5">Passed underwriting</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm">
          <div className="text-[11px] font-bold text-rose-500 uppercase">Rejected</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{stats.rejectedCount}</div>
          <div className="text-[10px] text-rose-600 mt-0.5">Declined criteria</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-sm">
          <div className="text-[11px] font-bold text-blue-500 uppercase">Active Portfolio</div>
          <div className="text-2xl font-black text-blue-600 mt-1">{stats.activeLoansCount}</div>
          <div className="text-[10px] text-blue-600 mt-0.5">Performing loans</div>
        </div>
      </div>

      {/* Task List: Priority Underwriting Action Queue */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-brand-600" />
            <h3 className="text-base font-bold text-slate-800">Priority Verification Task List</h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full">
            {pendingVerificationQueue.length} Pending Actions
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {pendingVerificationQueue.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No files currently pending verification in your assigned queue. Great job!
            </div>
          ) : (
            pendingVerificationQueue.map((app) => (
              <div key={app._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 font-bold flex items-center justify-center text-sm shrink-0 mt-0.5">
                    {app.customer?.name?.charAt(0) || 'B'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-800">{app.customer?.name}</span>
                      <span className="text-xs font-mono text-slate-400">({app.applicationNumber})</span>
                      <StatusBadge status={app.status} size="sm" />
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Product: <strong>{app.loanType?.name}</strong> • Amount: <strong>₹{app.requestedAmount.toLocaleString()}</strong> • Submitted: {new Date(app.createdAt).toLocaleDateString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Purpose: {app.purpose}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <Link
                    to={`/applications/${app._id}`}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-brand-500/20 flex items-center gap-1.5 transition-all"
                  >
                    Open Review Workbench <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Grid: Unassigned System Queue & Underwriting Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unassigned Submissions Queue */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800">Unassigned Applications Queue</h3>
              <p className="text-xs text-slate-500">Incoming loan requests needing an underwriter</p>
            </div>
            <Link to="/applications" className="text-xs font-semibold text-brand-600 hover:underline">
              View All
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {unassignedQueue.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No unassigned applications</div>
            ) : (
              unassignedQueue.map((app) => (
                <div key={app._id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-800">{app.customer?.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {app.applicationNumber} • {app.loanType?.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-900">₹{app.requestedAmount.toLocaleString()}</div>
                      <StatusBadge status={app.status} size="sm" />
                    </div>
                    <Link
                      to={`/applications/${app._id}`}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pipeline Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Your Underwriting Pipeline</h3>
            <p className="text-xs text-slate-500">Distribution of assigned application states</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.pipeline}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#0c8de4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficerDashboard;
