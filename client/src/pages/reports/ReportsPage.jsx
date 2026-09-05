import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import {
  FileText,
  Download,
  Printer,
  Filter,
  Calendar,
  Layers,
  ChevronRight
} from 'lucide-react';

const reportTypes = [
  { id: 'disbursements', label: 'Loan Disbursements', desc: 'Disbursed capital, UTR refs, and net payouts' },
  { id: 'collections', label: 'EMI Repayments', desc: 'All incoming installment collections & clearing' },
  { id: 'outstanding', label: 'Outstanding Portfolios', desc: 'Active principal and interest future receivables' },
  { id: 'overdue', label: 'Overdue & Late Fees', desc: 'Delinquent installments with applied late penalties' },
  { id: 'defaulters', label: 'Defaulters & Risk', desc: 'High-risk non-performing assets (>90 days)' },
  { id: 'applications', label: 'Applications Pipeline', desc: 'Summary of all underwriting submissions' },
  { id: 'customers', label: 'Customer Master', desc: 'Borrower credit profiles and KYC verification states' },
  { id: 'revenue', label: 'Revenue & Earnings', desc: 'Interest yield, processing fees, and penalties collected' }
];

const ReportsPage = () => {
  const [selectedReport, setSelectedReport] = useState('disbursements');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    fetchReportData();
  }, [selectedReport, fromDate, toDate, status]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.append('fromDate', fromDate);
      if (toDate) params.append('toDate', toDate);
      if (status !== 'all') params.append('status', status);

      const res = await api.get(`/reports/${selectedReport}?${params.toString()}`);
      setReportData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const params = new URLSearchParams();
    if (fromDate) params.append('fromDate', fromDate);
    if (toDate) params.append('toDate', toDate);
    if (status !== 'all') params.append('status', status);
    params.append('exportCsv', 'true');

    // Trigger direct browser download
    const downloadUrl = `/api/reports/${selectedReport}?${params.toString()}`;
    window.open(downloadUrl, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Institutional Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate and export regulatory, accounting, collection, and portfolio performance statements
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" /> Print View
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all"
          >
            <Download className="w-4 h-4" /> Export to CSV
          </button>
        </div>
      </div>

      {/* Report Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 no-print">
        {reportTypes.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedReport(r.id)}
            className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
              selectedReport === r.id
                ? 'border-brand-600 bg-brand-50/70 text-brand-800 ring-2 ring-brand-500/20 shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="text-xs font-extrabold line-clamp-1">{r.label}</span>
            <span className="text-[10px] text-slate-400 mt-1 line-clamp-1">{r.desc}</span>
          </button>
        ))}
      </div>

      {/* Date Range & Status Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-4 text-xs no-print">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-600">From Date:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600">To Date:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
        </div>

        {(fromDate || toDate) && (
          <button
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="text-xs text-rose-600 font-semibold hover:underline"
          >
            Reset Dates
          </button>
        )}
      </div>

      {/* Report Table Display */}
      {loading ? (
        <LoadingSpinner text={`Generating ${selectedReport} statement...`} />
      ) : !reportData || reportData.data?.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No records in this report"
          description="Try broadening the date filter or selecting a different report."
        />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">{reportData.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total Rows: <strong>{reportData.count}</strong> • Generated on {new Date().toLocaleString()}
              </p>
            </div>
            <div className="text-right text-xs font-mono text-slate-400">
              Institution: Apex Global Finance Corp
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-extrabold tracking-wider">
                <tr>
                  {reportData.columns?.map((col) => (
                    <th key={col} className="py-3 px-3.5 capitalize">
                      {col.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {reportData.data?.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-slate-50/70 transition-colors">
                    {reportData.columns?.map((col) => {
                      const val = row[col];
                      const isNum = typeof val === 'number';
                      return (
                        <td key={col} className="py-3 px-3.5">
                          {isNum ? (
                            col.toLowerCase().includes('amount') || col.toLowerCase().includes('paid') || col.toLowerCase().includes('outstanding') || col.toLowerCase().includes('income') || col.toLowerCase().includes('fee') || col.toLowerCase().includes('penalty')
                              ? `₹${val.toLocaleString()}`
                              : val
                          ) : (
                            String(val ?? 'N/A')
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
