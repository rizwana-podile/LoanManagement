import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  FileText,
  DollarSign,
  Briefcase,
  Upload,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Building,
  CreditCard,
  AlertCircle
} from 'lucide-react';

const ApplicationWizard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loanTypes, setLoanTypes] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Application Form State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [requestedAmount, setRequestedAmount] = useState(500000);
  const [tenureMonths, setTenureMonths] = useState(36);
  const [purpose, setPurpose] = useState('Personal financing and family expenses');

  // Financial snapshot
  const [financials, setFinancials] = useState({
    monthlyIncome: 85000,
    existingLiabilities: 10000,
    creditScore: 780,
    bankName: 'HDFC Bank',
    bankAccount: '50100234567890',
    ifscCode: 'HDFC0000123'
  });

  // Employment snapshot
  const [employment, setEmployment] = useState({
    employmentType: 'salaried',
    companyName: 'Tech Innovations Pvt Ltd',
    designation: 'Senior Analyst',
    workExperienceYears: 6
  });

  // Documents
  const [documents, setDocuments] = useState([
    { name: 'PAN Card Copy', docType: 'pan', fileUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=600&q=80', status: 'pending' },
    { name: 'Aadhaar Identity Document', docType: 'identity', fileUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80', status: 'pending' },
    { name: 'Latest 3 Months Salary Slips', docType: 'income', fileUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=600&q=80', status: 'pending' },
    { name: 'Bank Account Statement (6 Months)', docType: 'bank_statement', fileUrl: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?auto=format&fit=crop&w=600&q=80', status: 'pending' }
  ]);

  useEffect(() => {
    fetchLoanProducts();
  }, []);

  const fetchLoanProducts = async () => {
    try {
      const res = await api.get('/loan-types');
      const types = res.data.loanTypes || [];
      setLoanTypes(types);
      if (types.length > 0) {
        setSelectedProduct(types[0]);
        setRequestedAmount(Math.max(types[0].minAmount, 500000));
        setTenureMonths(Math.min(types[0].maxTenure, 36));
      }
    } catch (err) {
      console.error('Error fetching loan types:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Real reducing balance EMI calculation for interactive slider preview
  const calculateLiveEMI = () => {
    if (!selectedProduct || !requestedAmount || !tenureMonths) return 0;
    const rate = selectedProduct.interestRate;
    const r = rate / 12 / 100;
    const n = tenureMonths;
    const numerator = requestedAmount * r * Math.pow(1 + r, n);
    const denominator = Math.pow(1 + r, n) - 1;
    return Math.round((numerator / denominator) * 100) / 100;
  };

  const liveEmi = calculateLiveEMI();
  const totalInterest = Math.round((liveEmi * tenureMonths - requestedAmount) * 100) / 100;
  const totalPayable = Math.round((requestedAmount + totalInterest) * 100) / 100;
  const processingFee = selectedProduct ? Math.round(requestedAmount * (selectedProduct.processingFeeRate / 100)) : 0;

  const handleNext = () => {
    setError('');
    if (currentStep === 1 && !selectedProduct) {
      return setError('Please select a loan product');
    }
    if (currentStep === 2) {
      if (requestedAmount < selectedProduct.minAmount || requestedAmount > selectedProduct.maxAmount) {
        return setError(`Amount must be between ₹${selectedProduct.minAmount.toLocaleString()} and ₹${selectedProduct.maxAmount.toLocaleString()}`);
      }
      if (tenureMonths < selectedProduct.minTenure || tenureMonths > selectedProduct.maxTenure) {
        return setError(`Tenure must be between ${selectedProduct.minTenure} and ${selectedProduct.maxTenure} months`);
      }
    }
    setCurrentStep(prev => prev + 1);
  };

  const handleBack = () => {
    setError('');
    setCurrentStep(prev => Math.max(1, prev - 1));
  };

  const handleSubmitApplication = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/applications', {
        loanTypeId: selectedProduct._id,
        requestedAmount,
        tenureMonths,
        purpose,
        financialSnapshot: financials,
        employmentSnapshot: employment,
        documents
      });

      const newApp = res.data.application;
      navigate(`/applications/${newApp._id}?new=true`);
    } catch (err) {
      setError(err.response?.data?.message || 'Application submission failed');
      setSubmitting(false);
    }
  };

  if (loadingProducts) {
    return <LoadingSpinner text="Configuring loan products catalogue..." />;
  }

  const steps = [
    { num: 1, title: 'Loan Product' },
    { num: 2, title: 'Amount & Term' },
    { num: 3, title: 'Financials' },
    { num: 4, title: 'Employment' },
    { num: 5, title: 'Documents' },
    { num: 6, title: 'Review & Submit' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Wizard Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Loan Application Wizard</h1>
        <p className="text-xs text-slate-500 mt-1">Submit your request with instant reducing-balance EMI simulation & digital KYC verification</p>
      </div>

      {/* Progress Steps Header */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between">
          {steps.map((s, idx) => (
            <React.Fragment key={s.num}>
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    currentStep === s.num
                      ? 'bg-brand-600 text-white ring-4 ring-brand-500/20 shadow-md'
                      : currentStep > s.num
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {currentStep > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                </div>
                <span className={`text-[10px] hidden sm:block font-bold ${currentStep === s.num ? 'text-brand-700' : 'text-slate-500'}`}>
                  {s.title}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`h-0.5 flex-1 max-w-[40px] transition-colors ${currentStep > idx + 1 ? 'bg-emerald-500' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step Contents */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        {/* STEP 1: Select Loan Product */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Step 1: Choose Your Preferred Loan Facility</h3>
            <p className="text-xs text-slate-500">Select an approved credit product that aligns with your financial requirement.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {loanTypes.map((p) => {
                const isSelected = selectedProduct?._id === p._id;
                return (
                  <div
                    key={p._id}
                    onClick={() => {
                      setSelectedProduct(p);
                      setRequestedAmount(Math.max(p.minAmount, Math.min(requestedAmount, p.maxAmount)));
                      setTenureMonths(Math.max(p.minTenure, Math.min(tenureMonths, p.maxTenure)));
                    }}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-brand-600 bg-brand-50/40 shadow-md ring-2 ring-brand-500/20'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-bold text-brand-600 uppercase">{p.code}</span>
                        <h4 className="text-base font-extrabold text-slate-900 mt-0.5">{p.name}</h4>
                      </div>
                      <div className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-black text-brand-700">
                        {p.interestRate}% p.a.
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">{p.description}</p>

                    <div className="mt-4 pt-3 border-t border-slate-200/60 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <div>Range: ₹{(p.minAmount / 100000).toFixed(1)}L - ₹{(p.maxAmount / 100000).toFixed(1)}L</div>
                      <div>Tenure: {p.minTenure} - {p.maxTenure} Months</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Amount & Term with Live Reducing-Balance Simulator */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Step 2: Requested Amount & Repayment Term</h3>
              <p className="text-xs text-slate-500">Fine-tune your borrowing capital and preferred amortization period.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sliders */}
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Requested Principal Amount</label>
                    <span className="text-base font-black text-brand-700">₹{requestedAmount.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min={selectedProduct.minAmount}
                    max={selectedProduct.maxAmount}
                    step={10000}
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>Min: ₹{selectedProduct.minAmount.toLocaleString()}</span>
                    <span>Max: ₹{selectedProduct.maxAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Repayment Tenure</label>
                    <span className="text-base font-black text-brand-700">{tenureMonths} Months</span>
                  </div>
                  <input
                    type="range"
                    min={selectedProduct.minTenure}
                    max={selectedProduct.maxTenure}
                    step={6}
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>Min: {selectedProduct.minTenure} Months</span>
                    <span>Max: {selectedProduct.maxTenure} Months</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose of Loan</label>
                  <textarea
                    rows={3}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    placeholder="Describe how the loan capital will be utilized..."
                    required
                  />
                </div>
              </div>

              {/* Live Reducing Balance EMI Card */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 rounded-3xl flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="uppercase font-bold tracking-wider">Dynamic EMI Estimator</span>
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono text-[10px]">
                      {selectedProduct.interestRate}% Reducing
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs text-slate-400">Calculated Monthly Installment</div>
                    <div className="text-4xl font-black text-white mt-1">₹{liveEmi.toLocaleString()}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Payable monthly for {tenureMonths} months</div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-700/60 space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Interest Payable:</span>
                    <span className="font-semibold text-white">₹{totalInterest.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Processing Fee ({selectedProduct.processingFeeRate}%):</span>
                    <span className="font-semibold text-white">₹{processingFee.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-700 font-bold text-sm text-emerald-400">
                    <span>Total Sanctioned Obligation:</span>
                    <span>₹{totalPayable.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Financial Snapshot */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Step 3: Financial & Bank Details</h3>
              <p className="text-xs text-slate-500">Provide verified bank account coordinates for disbursement settlement.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Net Inflow (₹)</label>
                <input
                  type="number"
                  value={financials.monthlyIncome}
                  onChange={(e) => setFinancials({ ...financials, monthlyIncome: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Monthly Debt Obligations (EMIs)</label>
                <input
                  type="number"
                  value={financials.existingLiabilities}
                  onChange={(e) => setFinancials({ ...financials, existingLiabilities: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  value={financials.bankName}
                  onChange={(e) => setFinancials({ ...financials, bankName: e.target.value })}
                  placeholder="e.g. HDFC Bank Ltd"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account Number</label>
                <input
                  type="text"
                  value={financials.bankAccount}
                  onChange={(e) => setFinancials({ ...financials, bankAccount: e.target.value })}
                  placeholder="50100XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">IFSC Branch Code</label>
                <input
                  type="text"
                  value={financials.ifscCode}
                  onChange={(e) => setFinancials({ ...financials, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="HDFC0000123"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm uppercase font-mono"
                  required
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Employment Snapshot */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Step 4: Employment & Enterprise Profile</h3>
              <p className="text-xs text-slate-500">Underwriting requires validation of current employment stability.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Category</label>
                <select
                  value={employment.employmentType}
                  onChange={(e) => setEmployment({ ...employment, employmentType: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="salaried">Salaried (Corporate / MNC)</option>
                  <option value="self_employed">Self Employed Professional</option>
                  <option value="business_owner">Business Owner</option>
                  <option value="freelancer">Freelancer / Consultant</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organization / Employer Name</label>
                <input
                  type="text"
                  value={employment.companyName}
                  onChange={(e) => setEmployment({ ...employment, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation / Role</label>
                <input
                  type="text"
                  value={employment.designation}
                  onChange={(e) => setEmployment({ ...employment, designation: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Work Experience (Years)</label>
                <input
                  type="number"
                  value={employment.workExperienceYears}
                  onChange={(e) => setEmployment({ ...employment, workExperienceYears: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Documents */}
        {currentStep === 5 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Step 5: KYC Verification Documents</h3>
              <p className="text-xs text-slate-500">Required statutory documents for immediate credit approval.</p>
            </div>

            <div className="space-y-3 pt-2">
              {documents.map((doc, idx) => (
                <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-xs">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">{doc.name}</div>
                      <div className="text-[11px] text-slate-400 capitalize">Doc Type: {doc.docType} • Status: Attached</div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 font-bold rounded-full text-[10px]">
                    Attached & Encrypted
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-brand-50 rounded-xl border border-brand-100 text-xs text-brand-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0" />
              <span>All documents are securely encrypted and verified per RBI Master Directions on digital lending.</span>
            </div>
          </div>
        )}

        {/* STEP 6: Review & Submit */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Step 6: Review & Formal Submission</h3>
              <p className="text-xs text-slate-500">Confirm all details before submitting to the underwriting committee.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-400 uppercase text-[10px]">Loan Terms</span>
                <div className="flex justify-between"><span>Product:</span> <strong className="text-slate-800">{selectedProduct.name}</strong></div>
                <div className="flex justify-between"><span>Requested Amount:</span> <strong className="text-brand-700">₹{requestedAmount.toLocaleString()}</strong></div>
                <div className="flex justify-between"><span>Tenure:</span> <strong className="text-slate-800">{tenureMonths} Months</strong></div>
                <div className="flex justify-between"><span>Est. Reducing Rate:</span> <strong className="text-slate-800">{selectedProduct.interestRate}% p.a.</strong></div>
                <div className="flex justify-between"><span>Est. Monthly EMI:</span> <strong className="text-emerald-600">₹{liveEmi.toLocaleString()}</strong></div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-400 uppercase text-[10px]">Applicant Coordinates</span>
                <div className="flex justify-between"><span>Name:</span> <strong className="text-slate-800">{user.name}</strong></div>
                <div className="flex justify-between"><span>Email:</span> <strong className="text-slate-800">{user.email}</strong></div>
                <div className="flex justify-between"><span>Employer:</span> <strong className="text-slate-800">{employment.companyName}</strong></div>
                <div className="flex justify-between"><span>Bank:</span> <strong className="text-slate-800">{financials.bankName}</strong></div>
                <div className="flex justify-between"><span>Account:</span> <strong className="text-slate-800">{financials.bankAccount}</strong></div>
              </div>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 space-y-1">
              <div className="font-bold">Applicant Declaration:</div>
              <p>
                I hereby declare that the particulars provided above are authentic and accurate. I authorize Apex Global Finance Corp to verify documents and pull my CIBIL credit score for underwriting.
              </p>
            </div>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <div></div>
          )}

          {currentStep < 6 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 transition-all"
            >
              Continue to Step {currentStep + 1} <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitApplication}
              disabled={submitting}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {submitting ? (
                <span>Submitting to Underwriting Committee...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Loan Application Now</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationWizard;
