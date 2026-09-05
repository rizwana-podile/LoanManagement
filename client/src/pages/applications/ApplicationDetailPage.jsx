import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  FileText,
  User,
  Building,
  DollarSign,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Send,
  MessageSquare,
  ArrowLeft,
  ChevronRight,
  HelpCircle,
  UserCheck
} from 'lucide-react';

const ApplicationDetailPage = () => {
  const { id } = useParams();
  const { role, user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [requestDocsModalOpen, setRequestDocsModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // Form states
  const [approvedAmount, setApprovedAmount] = useState(0);
  const [interestRate, setInterestRate] = useState(0);
  const [tenureMonths, setTenureMonths] = useState(0);
  const [approvalRemarks, setApprovalRemarks] = useState('');

  const [rejectionReason, setRejectionReason] = useState('');
  const [docRequestDetails, setDocRequestDetails] = useState('');
  const [selectedOfficerId, setSelectedOfficerId] = useState('');
  const [newNote, setNewNote] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchApplicationDetails();
    if (role === 'admin' || role === 'officer') {
      fetchOfficers();
    }
  }, [id]);

  const fetchApplicationDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/applications/${id}`);
      setData(res.data);
      const app = res.data.application;
      setApprovedAmount(app.requestedAmount);
      setInterestRate(app.loanType?.interestRate || 12.0);
      setTenureMonths(app.tenureMonths);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOfficers = async () => {
    try {
      // In seed/production, officers are users with role 'officer' or 'admin'
      const res = await api.get('/customers?page=1&limit=50');
      // fetch staff
    } catch (err) {
      // ignore
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await api.post(`/applications/${id}/approve`, {
        approvedAmount: Number(approvedAmount),
        interestRate: Number(interestRate),
        tenureMonths: Number(tenureMonths),
        remarks: approvalRemarks
      });
      setApproveModalOpen(false);
      fetchApplicationDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post(`/applications/${id}/reject`, {
        reason: rejectionReason
      });
      setRejectModalOpen(false);
      fetchApplicationDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Rejection failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestDocs = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post(`/applications/${id}/request-documents`, {
        details: docRequestDetails
      });
      setRequestDocsModalOpen(false);
      fetchApplicationDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Request failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyDocument = async (docId, status, remarks = '') => {
    try {
      await api.put(`/applications/${id}/documents/${docId}`, {
        status,
        remarks
      });
      fetchApplicationDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Document status update failed');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote) return;
    try {
      await api.post(`/applications/${id}/notes`, { note: newNote });
      setNewNote('');
      fetchApplicationDetails();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not add note');
    }
  };

  if (loading || !data) {
    return <LoadingSpinner text="Loading loan application underwriting dossier..." />;
  }

  const { application, customerProfile, existingLoans } = data;
  const applicant = application.customer || {};
  const loanType = application.loanType || {};

  const canUnderwrite = role === 'admin' || role === 'officer';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Back button & Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                {application.applicationNumber}
              </h1>
              <StatusBadge status={application.status} size="sm" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Submitted on {new Date(application.createdAt).toLocaleString()} by {applicant.name}
            </p>
          </div>
        </div>

        {/* Action Buttons for Underwriters */}
        {canUnderwrite && !['approved', 'rejected', 'cancelled'].includes(application.status) && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setRequestDocsModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition-colors"
            >
              Request Documents
            </button>
            <button
              onClick={() => setRejectModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
            >
              Reject File
            </button>
            <button
              onClick={() => setApproveModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve & Create Loan
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Application Overview & Customer Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Loan Request & Documents */}
        <div className="lg:col-span-2 space-y-6">
          {/* Facility Details Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider text-[11px] text-brand-600">
              Loan Request Parameters
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Product</span>
                <div className="text-sm font-bold text-slate-800 mt-0.5">{loanType.name}</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Requested Capital</span>
                <div className="text-base font-black text-brand-700 mt-0.5">
                  ₹{application.requestedAmount.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Tenure</span>
                <div className="text-sm font-bold text-slate-800 mt-0.5">{application.tenureMonths} Months</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Base Rate</span>
                <div className="text-sm font-bold text-slate-800 mt-0.5">{loanType.interestRate}% p.a.</div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs">
              <span className="text-slate-400 font-bold uppercase text-[10px]">Declared Purpose:</span>
              <p className="text-slate-700 mt-0.5">{application.purpose}</p>
            </div>
          </div>

          {/* Uploaded Documents Verification Center */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800">Attached KYC & Financial Documents</h3>
                <p className="text-xs text-slate-500">Underwriting verification of applicant documentation</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full">
                {application.documents?.length || 0} Files
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {application.documents?.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No documents attached to this application</div>
              ) : (
                application.documents.map((doc) => (
                  <div key={doc._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{doc.name}</div>
                        <div className="text-[10px] text-slate-400 capitalize">
                          Type: {doc.docType} • Uploaded: {new Date(doc.uploadDate).toLocaleDateString()}
                        </div>
                        {doc.remarks && (
                          <div className="text-[11px] text-slate-500 italic mt-0.5">Remark: {doc.remarks}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.status} size="sm" />

                      {canUnderwrite && (
                        <div className="flex items-center gap-1.5 ml-2">
                          <button
                            onClick={() => handleVerifyDocument(doc._id, 'verified', 'Document authentic')}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-bold transition-colors"
                          >
                            Verify
                          </button>
                          <button
                            onClick={() => {
                              const rem = prompt('Enter rejection remark:');
                              if (rem) handleVerifyDocument(doc._id, 'rejected', rem);
                            }}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-bold transition-colors"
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

          {/* Underwriter Internal Notes */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <MessageSquare className="w-5 h-5 text-brand-600" />
              <h3 className="text-base font-bold text-slate-800">Verification Notes & Underwriter Commentary</h3>
            </div>

            <div className="space-y-3">
              {application.verificationNotes?.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No verification notes recorded yet.</p>
              ) : (
                application.verificationNotes.map((n, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 text-xs">
                    <div className="flex justify-between items-center text-slate-500 mb-1">
                      <span className="font-bold text-slate-800">{n.officer?.name || 'Officer'}</span>
                      <span className="text-[10px]">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700">{n.note}</p>
                  </div>
                ))
              )}
            </div>

            {canUnderwrite && (
              <form onSubmit={handleAddNote} className="pt-2 flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record underwriting note, CIBIL check result, or phone call remarks..."
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" /> Post Note
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Col: Applicant Profile & Timeline */}
        <div className="space-y-6">
          {/* Applicant Coordinates Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 font-black flex items-center justify-center text-base">
                {applicant.name?.charAt(0)}
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">{applicant.name}</h4>
                <div className="text-[11px] text-slate-400">{applicant.email}</div>
                <div className="text-[11px] text-slate-400">{applicant.phone}</div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Credit Score:</span>
                <span className="font-bold text-emerald-600">
                  {customerProfile?.financialInfo?.creditScore || 750} • CIBIL
                </span>
              </div>
              <div className="flex justify-between">
                <span>Monthly Income:</span>
                <span className="font-bold text-slate-800">
                  ₹{customerProfile?.employmentInfo?.monthlyIncome?.toLocaleString() || application.financialSnapshot?.monthlyIncome?.toLocaleString() || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Employer:</span>
                <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                  {customerProfile?.employmentInfo?.companyName || application.employmentSnapshot?.companyName || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>PAN Number:</span>
                <span className="font-mono font-bold text-slate-800">
                  {customerProfile?.panNumber || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Settlement Bank:</span>
                <span className="font-semibold text-slate-800">
                  {customerProfile?.financialInfo?.bankName || application.financialSnapshot?.bankName || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Underwriting Timeline */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Application Timeline</h4>
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {application.timeline?.map((t, idx) => (
                <div key={idx} className="relative text-xs">
                  <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-brand-500 ring-4 ring-white" />
                  <div className="font-bold text-slate-800 capitalize">{t.status.replace('_', ' ')}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{t.note}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{new Date(t.timestamp).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* APPROVE MODAL */}
      {approveModalOpen && (
        <Modal
          isOpen={approveModalOpen}
          onClose={() => setApproveModalOpen(false)}
          title="Approve Loan Application"
          subtitle={`Applicant: ${applicant.name} • Product: ${loanType.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleApprove} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Approved Principal Capital (₹)</label>
              <input
                type="number"
                value={approvedAmount}
                onChange={(e) => setApprovedAmount(e.target.value)}
                required
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-brand-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Interest Rate (% p.a.)</label>
                <input
                  type="number"
                  step="0.1"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tenure (Months)</label>
                <input
                  type="number"
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Approval Remarks / Sanction Conditions</label>
              <textarea
                rows={2}
                value={approvalRemarks}
                onChange={(e) => setApprovalRemarks(e.target.value)}
                placeholder="Subject to submission of final ECS mandate..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setApproveModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
              >
                {actionLoading ? 'Sanctioning...' : 'Sanction & Issue Loan ID'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* REJECT MODAL */}
      {rejectModalOpen && (
        <Modal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title="Reject Loan Application"
          subtitle={`Applicant: ${applicant.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleReject} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Formal Reason for Decline</label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="High Debt-to-Income ratio or unverified income documents..."
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20"
              >
                Confirm Decline
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* REQUEST DOCS MODAL */}
      {requestDocsModalOpen && (
        <Modal
          isOpen={requestDocsModalOpen}
          onClose={() => setRequestDocsModalOpen(false)}
          title="Request Additional Documentation"
          subtitle={`Applicant: ${applicant.name}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleRequestDocs} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Documents Description</label>
              <textarea
                rows={3}
                value={docRequestDetails}
                onChange={(e) => setDocRequestDetails(e.target.value)}
                placeholder="Please upload 6-month bank statement stamped by bank branch and utility bill..."
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRequestDocsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20"
              >
                Dispatch Request
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default ApplicationDetailPage;
