import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { Users, Search, ArrowRight, ShieldCheck, Phone, Mail, ChevronLeft, ChevronRight } from 'lucide-react';

const CustomersListPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kycStatus, setKycStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchCustomers();
  }, [search, kycStatus, page]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search) params.append('search', search);
      if (kycStatus !== 'all') params.append('kycStatus', kycStatus);

      const res = await api.get(`/customers?${params.toString()}`);
      setCustomers(res.data.customers || []);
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
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer & Borrower Directory</h1>
        <p className="text-xs text-slate-500 mt-1">
          Master registry of registered borrowers, identity profiles, employment parameters, and active debt
        </p>
      </div>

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
            placeholder="Search customers by full name, email, or mobile..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white"
          />
        </div>

        <select
          value={kycStatus}
          onChange={(e) => {
            setKycStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30"
        >
          <option value="all">All KYC Statuses</option>
          <option value="verified">KYC Verified</option>
          <option value="pending">KYC Pending</option>
          <option value="incomplete">Incomplete</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner text="Querying customer directory..." />
      ) : customers.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="No customer profiles match your search criteria." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">City / State</th>
                  <th className="py-3.5 px-4">Employer / Profession</th>
                  <th className="py-3.5 px-4">Monthly Income</th>
                  <th className="py-3.5 px-4">KYC Status</th>
                  <th className="py-3.5 px-4">Active Facilities</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {customers.map((c) => {
                  const u = c.user || {};
                  const p = c.profile || {};
                  const stats = c.loanStats || {};

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 font-bold flex items-center justify-center text-xs">
                            {u.name?.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{u.name}</div>
                            <div className="text-[10px] text-slate-400">ID: {u._id?.substring(18)}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-slate-700">{u.email}</div>
                        <div className="text-[10px] text-slate-400">{u.phone}</div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {p.personalInfo?.city || 'N/A'}{p.personalInfo?.state ? `, ${p.personalInfo.state}` : ''}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 truncate max-w-[140px]">
                          {p.employmentInfo?.companyName || 'Not Provided'}
                        </div>
                        <div className="text-[10px] text-slate-400 capitalize">
                          {p.employmentInfo?.employmentType?.replace('_', ' ') || 'Salaried'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        ₹{p.employmentInfo?.monthlyIncome?.toLocaleString() || '0'}
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={p.kycStatus || 'incomplete'} size="sm" />
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800">{stats.activeLoans || 0}</span>
                        <span className="text-slate-400"> of {stats.totalLoans || 0} loans</span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/customers/${u._id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-bold transition-all"
                        >
                          Profile <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {customers.length} of {totalCount} borrowers</span>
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
        </div>
      )}
    </div>
  );
};

export default CustomersListPage;
