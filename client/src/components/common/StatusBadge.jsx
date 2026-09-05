import React from 'react';

const StatusBadge = ({ status, size = 'md' }) => {
  if (!status) return null;

  const normalized = String(status).toLowerCase().replace(/[\s-]/g, '_');

  const configs = {
    // Loan Application Statuses
    draft: { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Draft' },
    submitted: { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Submitted' },
    under_review: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Under Review' },
    documents_required: { bg: 'bg-orange-50 text-orange-700 border-orange-200', label: 'Docs Required' },
    verification_pending: { bg: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Verification Pending' },
    approved: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Approved' },
    rejected: { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Rejected' },
    cancelled: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Cancelled' },

    // Loan Statuses
    pending_disbursement: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Pending Disbursement' },
    active: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Active' },
    overdue: { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Overdue' },
    closed: { bg: 'bg-teal-50 text-teal-700 border-teal-200', label: 'Closed' },
    defaulted: { bg: 'bg-red-100 text-red-800 border-red-300 font-semibold', label: 'Defaulted' },

    // EMI Schedule Statuses
    upcoming: { bg: 'bg-sky-50 text-sky-700 border-sky-200', label: 'Upcoming' },
    due: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Due' },
    paid: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Paid' },
    partially_paid: { bg: 'bg-lime-50 text-lime-700 border-lime-200', label: 'Partially Paid' },
    waived: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Waived' },

    // Payment Statuses
    successful: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Successful' },
    initiated: { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Initiated' },
    processing: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Processing' },
    failed: { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Failed' },

    // KYC Statuses
    verified: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Verified' },
    pending: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Pending' },
    incomplete: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Incomplete' },
    resubmit_required: { bg: 'bg-orange-50 text-orange-700 border-orange-200', label: 'Resubmit' },

    // Support Ticket Statuses
    open: { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Open' },
    in_progress: { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'In Progress' },
    waiting_for_customer: { bg: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Waiting for Customer' },
    resolved: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Resolved' }
  };

  const current = configs[normalized] || {
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    label: status.replace(/_/g, ' ')
  };

  const sizeClass = size === 'sm' 
    ? 'px-2 py-0.5 text-xs' 
    : size === 'lg' 
      ? 'px-3.5 py-1.5 text-sm font-semibold' 
      : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${current.bg} ${sizeClass} tracking-wide transition-colors`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70"></span>
      {current.label}
    </span>
  );
};

export default StatusBadge;
