import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import {
  DollarSign,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Receipt
} from 'lucide-react';

const LoansListPage = () => {
  const { role } = useAuth();
  const [loans, setLoans] = useState([]);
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
    fetchLoans();
  }, [search, status, selectedType, page]);

  const fetchLoanTypes = async () => {
    try {
      const res = await api.get('/loan-types');
      setLoanTypes(res.data.loanTypes || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 10
      });
      if (search) params.append('search', search);
      if (status !== 'all') params.append('status', status);
      if (selectedType !== 'all') params.append('loanType', selectedType);

      const res = await api.get(`/loans?${params.toString()}`);
      setLoans(res.data.loans || []);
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
            {role === 'customer' ? 'My Loans & Credit Facilities' : 'Loans Portfolio Master Registry'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Active credit facilities, reducing balance amortization schedules, and repayment trackers
          </p>
        </div>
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
            placeholder="Search by loan ID (LN-2026-XXXXXX)..."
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
            <option value="approved">Pending Disbursement</option>
            <option value="active">Active</option>
            <option value="overdue">Overdue</option>
            <option value="closed">Closed / Paid</option>
            <option value="defaulted">Defaulted</option>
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

      {/* Loans Table */}
      {loading ? (
        <LoadingSpinner text="Querying loan registry ledger..." />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title="No loans found"
          description={
            role === 'customer'
              ? 'You currently have no active or historical loans.'
              : 'No loan records match your search criteria.'
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Loan ID</th>
                  {role !== 'customer' && <th className="py-3.5 px-4">Borrower</th>}
                  <th className="py-3.5 px-4">Facility Type</th>
                  <th className="py-3.5 px-4">Sanctioned Principal</th>
                  <th className="py-3.5 px-4">Outstanding Balance</th>
                  <th className="py-3.5 px-4">EMI Installment</th>
                  <th className="py-3.5 px-4">Repayment Progress</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loans.map((l) => {
                  const progress = l.emiCount > 0 ? Math.round((l.paidEmiCount / l.emiCount) * 100) : 0;
                  return (
                    <tr key={l._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {l.loanNumber}
                      </td>

                      {role !== 'customer' && (
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">{l.customer?.name}</div>
                          <div className="text-[10px] text-slate-400">{l.customer?.email}</div>
                        </td>
                      )}

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{l.loanType?.name}</span>
                        <div className="text-[10px] text-slate-400">{l.interestRate}% • {l.tenureMonths} Mos</div>
                      </td>

                      <td className="py-3.5 px-4 font-black text-slate-900">
                        ₹{l.approvedAmount.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-extrabold text-brand-700">
                          ₹{l.totalOutstanding.toLocaleString()}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          Paid: ₹{l.totalPaid.toLocaleString()}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        ₹{l.emiAmount.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-slate-500">
                            {l.paidEmiCount}/{l.emiCount}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={l.status} size="sm" />
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={role === 'customer' ? `/my-loans/${l._id}` : `/loans/${l._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-bold transition-all"
                        >
                          Details <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {loans.length} of {totalCount} loans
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

export default LoansListPage;
