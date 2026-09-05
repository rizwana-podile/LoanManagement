import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import {
  FileText,
  Search,
  Filter,
  ArrowRight,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  PlusCircle
} from 'lucide-react';

const ApplicationsListPage = () => {
  const { role } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loanTypes, setLoanTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchLoanTypes();
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [search, status, selectedType, page]);

  const fetchLoanTypes = async () => {
    try {
      const res = await api.get('/loan-types');
      setLoanTypes(res.data.loanTypes || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 10
      });
      if (search) params.append('search', search);
      if (status !== 'all') params.append('status', status);
      if (selectedType !== 'all') params.append('loanType', selectedType);

      const res = await api.get(`/applications?${params.toString()}`);
      setApplications(res.data.applications || []);
      setTotalPages(res.data.pages || 1);
      setTotalCount(res.data.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {role === 'customer' ? 'My Loan Applications' : 'Loan Applications Directory'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {role === 'customer'
              ? 'Track progress and status of your credit underwriting submissions'
              : 'Underwriting queue and customer submissions across all credit tiers'}
          </p>
        </div>

        {role === 'customer' && (
          <Link
            to="/apply"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 self-start sm:self-auto transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Apply for Loan
          </Link>
        )}
      </div>

      {/* Filter Bar */}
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
            placeholder="Search by application number or purpose..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="documents_required">Docs Required</option>
            <option value="verification_pending">Verification Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          >
            <option value="all">All Products</option>
            {loanTypes.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Applications Data Table */}
      {loading ? (
        <LoadingSpinner text="Fetching applications records..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description={
            role === 'customer'
              ? "You haven't submitted any loan applications yet. Get started in minutes!"
              : 'No applications match your selected filter criteria.'
          }
          action={
            role === 'customer' ? (
              <Link
                to="/apply"
                className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
              >
                Apply for Loan
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Application ID</th>
                  {role !== 'customer' && <th className="py-3.5 px-4">Borrower</th>}
                  <th className="py-3.5 px-4">Loan Product</th>
                  <th className="py-3.5 px-4">Requested Capital</th>
                  <th className="py-3.5 px-4">Tenure</th>
                  <th className="py-3.5 px-4">Status</th>
                  {role !== 'customer' && <th className="py-3.5 px-4">Assigned Underwriter</th>}
                  <th className="py-3.5 px-4">Submission Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {app.applicationNumber}
                    </td>

                    {role !== 'customer' && (
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{app.customer?.name}</div>
                        <div className="text-[10px] text-slate-400">{app.customer?.phone}</div>
                      </td>
                    )}

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">{app.loanType?.name}</span>
                      <div className="text-[10px] text-slate-400">{app.loanType?.interestRate}% p.a.</div>
                    </td>

                    <td className="py-3.5 px-4 font-black text-slate-900">
                      ₹{app.requestedAmount.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">{app.tenureMonths} Mos</td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={app.status} size="sm" />
                    </td>

                    {role !== 'customer' && (
                      <td className="py-3.5 px-4 text-slate-500">
                        {app.assignedOfficer?.name || (
                          <span className="text-amber-600 font-semibold italic">Unassigned</span>
                        )}
                      </td>
                    )}

                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/applications/${app._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-bold transition-all"
                      >
                        {role === 'customer' ? 'View' : 'Review'} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {applications.length} of {totalCount} applications
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-700">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationsListPage;
