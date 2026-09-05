import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import {
  User,
  Building,
  DollarSign,
  FileText,
  ShieldCheck,
  Phone,
  Mail,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ExternalLink,
  CreditCard
} from 'lucide-react';

const CustomerDetailPage = () => {
  const { id } = useParams();
  const { role } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCustomerDetails();
  }, [id]);

  const fetchCustomerDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/customers/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDoc = async (docId, status) => {
    const remarks = prompt(`Enter ${status} remarks:`) || '';
    try {
      await api.put(`/customers/${id}/documents/${docId}`, { status, remarks });
      fetchCustomerDetails();
    } catch (err) {
      alert('Document status update failed');
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Retrieving customer credit file..." />;
  }

  const { customer, profile, applications, loans } = data;
  const personal = profile?.personalInfo || {};
  const employment = profile?.employmentInfo || {};
  const financial = profile?.financialInfo || {};

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-900 tracking-tight">{customer.name}</h1>
            <StatusBadge status={profile?.kycStatus || 'incomplete'} size="sm" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Registered: {new Date(customer.createdAt).toLocaleDateString()} • Customer ID: {customer._id}
          </p>
        </div>
      </div>

      {/* Profile Overview 3-column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Personal Information</h3>
          </div>

          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>Email:</span> <strong className="text-slate-900">{customer.email}</strong></div>
            <div className="flex justify-between"><span>Mobile:</span> <strong className="text-slate-900">{customer.phone}</strong></div>
            <div className="flex justify-between"><span>DOB:</span> <strong className="text-slate-900">{personal.dob ? new Date(personal.dob).toLocaleDateString() : 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Gender:</span> <strong className="text-slate-900 capitalize">{personal.gender || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>PAN Number:</span> <strong className="font-mono text-slate-900">{profile?.panNumber || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Address:</span> <strong className="text-slate-900 text-right max-w-[160px] truncate">{personal.address || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>City / State:</span> <strong className="text-slate-900">{personal.city}, {personal.state}</strong></div>
          </div>
        </div>

        {/* Employment & Profession */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Employment & Income</h3>
          </div>

          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>Type:</span> <strong className="text-slate-900 capitalize">{employment.employmentType?.replace('_', ' ') || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Company:</span> <strong className="text-slate-900">{employment.companyName || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Monthly Net:</span> <strong className="text-emerald-700 font-bold">₹{employment.monthlyIncome?.toLocaleString() || 0}</strong></div>
            <div className="flex justify-between"><span>Experience:</span> <strong className="text-slate-900">{employment.workExperienceYears || 0} Years</strong></div>
            <div className="flex justify-between"><span>Existing Liabilities:</span> <strong className="text-rose-600 font-semibold">₹{financial.existingLiabilities?.toLocaleString() || 0}</strong></div>
            <div className="flex justify-between"><span>Credit Score:</span> <strong className="text-brand-600 font-bold">{financial.creditScore || 750} CIBIL</strong></div>
          </div>
        </div>

        {/* Banking Settlement Coordinates */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Bank Coordinates</h3>
          </div>

          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>Bank:</span> <strong className="text-slate-900">{financial.bankName || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Account No:</span> <strong className="font-mono text-slate-900">{financial.accountNumber || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>IFSC Code:</span> <strong className="font-mono text-slate-900">{financial.ifscCode || 'N/A'}</strong></div>
            <div className="flex justify-between"><span>Aadhaar Ref:</span> <strong className="font-mono text-slate-900">{profile?.aadhaarNumber || 'N/A'}</strong></div>
          </div>
        </div>
      </div>

      {/* KYC Documents Verification Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Uploaded KYC Verification Documents</h3>
            <p className="text-xs text-slate-500">Inspect statutory identity and address proof documents</p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {profile?.documents?.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">No documents uploaded yet</div>
          ) : (
            profile?.documents?.map((d) => (
              <div key={d._id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-800">{d.name}</div>
                  <div className="text-[10px] text-slate-400 capitalize">
                    Type: {d.docType} • Uploaded: {new Date(d.uploadDate).toLocaleDateString()}
                  </div>
                  {d.remarks && <div className="text-[11px] text-slate-500 mt-0.5">Remark: {d.remarks}</div>}
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge status={d.status} size="sm" />
                  {(role === 'admin' || role === 'officer') && (
                    <div className="flex items-center gap-1.5 ml-2">
                      <button
                        onClick={() => handleVerifyDoc(d._id, 'verified')}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition-colors"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleVerifyDoc(d._id, 'rejected')}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Customer's Loan Facilities */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900">Credit Facilities Master History ({loans.length})</h3>

        <div className="divide-y divide-slate-100">
          {loans.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">No active or closed loans on record</div>
          ) : (
            loans.map((l) => (
              <div key={l._id} className="py-3.5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-mono text-slate-900">{l.loanNumber}</span>
                    <span className="text-xs font-semibold text-slate-700">{l.loanType?.name}</span>
                    <StatusBadge status={l.status} size="sm" />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Sanctioned: ₹{l.approvedAmount.toLocaleString()} @ {l.interestRate}% • Outstanding: ₹{l.totalOutstanding.toLocaleString()}
                  </div>
                </div>

                <Link
                  to={`/loans/${l._id}`}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 rounded-lg text-xs font-bold"
                >
                  View Amortization
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailPage;
