import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import {
  User,
  Building,
  CreditCard,
  Upload,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertCircle
} from 'lucide-react';

const ProfilePage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  // Form states
  const [personal, setPersonal] = useState({
    dob: '',
    gender: 'male',
    address: '',
    city: '',
    state: '',
    pincode: ''
  });

  const [employment, setEmployment] = useState({
    employmentType: 'salaried',
    companyName: '',
    designation: '',
    monthlyIncome: 0,
    workExperienceYears: 0
  });

  const [financial, setFinancial] = useState({
    existingLiabilities: 0,
    creditScore: 750,
    bankName: '',
    accountNumber: '',
    ifscCode: ''
  });

  const [panNumber, setPanNumber] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');

  // Document upload state
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('identity');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers/profile');
      const p = res.data.profile;
      setProfile(p);
      if (p) {
        if (p.personalInfo) setPersonal(p.personalInfo);
        if (p.employmentInfo) setEmployment(p.employmentInfo);
        if (p.financialInfo) setFinancial(p.financialInfo);
        if (p.panNumber) setPanNumber(p.panNumber);
        if (p.aadhaarNumber) setAadhaarNumber(p.aadhaarNumber);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    try {
      const res = await api.put('/customers/profile', {
        personalInfo: personal,
        employmentInfo: employment,
        financialInfo: financial,
        panNumber,
        aadhaarNumber
      });
      setProfile(res.data.profile);
      setSuccess('Profile details successfully updated and synced with underwriting.');
    } catch (err) {
      alert(err.response?.data?.message || 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docName) return;

    setUploadingDoc(true);
    try {
      const res = await api.post('/customers/documents', {
        name: docName,
        docType,
        fileUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=600&q=80',
        fileName: `${docName.toLowerCase().replace(/\s+/g, '_')}.pdf`
      });
      setDocName('');
      fetchProfile();
    } catch (err) {
      alert(err.response?.data?.message || 'Document upload failed');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Retrieving borrower profile..." />;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Borrower Profile & KYC Hub</h1>
        <p className="text-xs text-slate-500 mt-1">
          Maintain statutory KYC compliance, employment verification, and settlement bank coordinates
        </p>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* KYC Status Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-lg">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold text-slate-900">KYC Verification Status</span>
              <StatusBadge status={profile?.kycStatus || 'incomplete'} size="sm" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified accounts unlock instant approvals up to ₹50,00,000 across all lending products.
            </p>
          </div>
        </div>

        <div className="text-right text-xs">
          <div className="text-slate-400 font-bold uppercase text-[10px]">CIBIL Credit Rating</div>
          <div className="text-base font-black text-emerald-600 mt-0.5">{financial.creditScore || 780} • Excellent</div>
        </div>
      </div>

      <form onSubmit={handleProfileSave} className="space-y-6">
        {/* Personal & Address */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">1. Personal & Residential Details</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Full Legal Name</label>
              <input type="text" value={user.name} disabled className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-medium" />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email</label>
              <input type="text" value={user.email} disabled className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-medium" />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Mobile</label>
              <input type="text" value={user.phone} disabled className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-medium" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">Current Residential Address</label>
              <input
                type="text"
                value={personal.address || ''}
                onChange={(e) => setPersonal({ ...personal, address: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">City</label>
              <input
                type="text"
                value={personal.city || ''}
                onChange={(e) => setPersonal({ ...personal, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">State</label>
              <input
                type="text"
                value={personal.state || ''}
                onChange={(e) => setPersonal({ ...personal, state: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Pincode</label>
              <input
                type="text"
                value={personal.pincode || ''}
                onChange={(e) => setPersonal({ ...personal, pincode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">PAN Card Number</label>
              <input
                type="text"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* Employment & Financial */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-brand-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">2. Employment & Bank Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Company / Organization</label>
              <input
                type="text"
                value={employment.companyName || ''}
                onChange={(e) => setEmployment({ ...employment, companyName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Designation</label>
              <input
                type="text"
                value={employment.designation || ''}
                onChange={(e) => setEmployment({ ...employment, designation: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Monthly Net Income (₹)</label>
              <input
                type="number"
                value={employment.monthlyIncome || 0}
                onChange={(e) => setEmployment({ ...employment, monthlyIncome: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-emerald-700"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Disbursement Bank Name</label>
              <input
                type="text"
                value={financial.bankName || ''}
                onChange={(e) => setFinancial({ ...financial, bankName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Account Number</label>
              <input
                type="text"
                value={financial.accountNumber || ''}
                onChange={(e) => setFinancial({ ...financial, accountNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">IFSC Code</label>
              <input
                type="text"
                value={financial.ifscCode || ''}
                onChange={(e) => setFinancial({ ...financial, ifscCode: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 transition-all"
            >
              {saving ? 'Saving...' : 'Update Profile Coordinates'}
            </button>
          </div>
        </div>
      </form>

      {/* KYC Document Uploads */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Upload className="w-4 h-4 text-brand-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">3. Upload KYC Documents</h3>
        </div>

        <form onSubmit={handleUploadDoc} className="flex flex-col sm:flex-row items-end gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="e.g. Current Month Electricity Bill / Rent Agreement"
              required
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="w-full sm:w-48">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
            >
              <option value="identity">Identity Proof</option>
              <option value="address">Address Proof</option>
              <option value="income">Income Proof</option>
              <option value="bank_statement">Bank Statement</option>
              <option value="pan">PAN Card</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={uploadingDoc}
            className="w-full sm:w-auto px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            {uploadingDoc ? 'Encrypting...' : 'Attach & Submit'}
          </button>
        </form>

        <div className="divide-y divide-slate-100 pt-2">
          {profile?.documents?.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No documents uploaded</p>
          ) : (
            profile?.documents?.map((d) => (
              <div key={d._id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-800">{d.name}</div>
                  <div className="text-[10px] text-slate-400 capitalize">
                    {d.docType} • Uploaded {new Date(d.uploadDate).toLocaleDateString()}
                  </div>
                </div>
                <StatusBadge status={d.status} size="sm" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
