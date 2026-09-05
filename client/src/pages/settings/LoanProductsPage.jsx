import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import {
  Layers,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Percent,
  Calendar,
  DollarSign,
  Edit2,
  Trash2
} from 'lucide-react';

const LoanProductsPage = () => {
  const [loanTypes, setLoanTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    minAmount: 50000,
    maxAmount: 1500000,
    interestRate: 11.5,
    minTenure: 12,
    maxTenure: 60,
    processingFeeRate: 1.5,
    latePaymentPenaltyRate: 2.0,
    requiredDocuments: 'Aadhaar Card, PAN Card, Salary Slip, Bank Statement',
    eligibilityCriteria: 'Age 21-60, Minimum Income 25000'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchLoanTypes();
  }, []);

  const fetchLoanTypes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/loan-types');
      setLoanTypes(res.data.loanTypes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await api.delete(`/loan-types/${id}`);
      fetchLoanTypes();
    } catch (err) {
      alert('Could not update loan product status');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/loan-types', {
        ...formData,
        requiredDocuments: formData.requiredDocuments.split(',').map(s => s.trim()),
        eligibilityCriteria: formData.eligibilityCriteria.split(',').map(s => s.trim())
      });
      setCreateModalOpen(false);
      setFormData({
        name: '',
        code: '',
        description: '',
        minAmount: 50000,
        maxAmount: 1500000,
        interestRate: 11.5,
        minTenure: 12,
        maxTenure: 60,
        processingFeeRate: 1.5,
        latePaymentPenaltyRate: 2.0,
        requiredDocuments: '',
        eligibilityCriteria: ''
      });
      fetchLoanTypes();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create loan product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Retrieving loan product catalogue..." />;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Loan Products Catalogue</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure credit products, benchmark reducing interest rates, tenure brackets, and penalty policies
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20 flex items-center gap-1.5 self-start sm:self-auto transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Add New Loan Product
        </button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loanTypes.map((p) => (
          <div
            key={p._id}
            className={`bg-white rounded-3xl border p-6 flex flex-col justify-between shadow-sm transition-all ${
              p.isActive ? 'border-slate-200/80 hover:shadow-md' : 'border-slate-200 bg-slate-50/70 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider">{p.code}</span>
                  <h3 className="text-lg font-black text-slate-900 mt-0.5">{p.name}</h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">{p.description}</p>

              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Interest Rate</span>
                  <div className="text-base font-black text-brand-700 mt-0.5">{p.interestRate}% p.a.</div>
                  <span className="text-[10px] text-slate-400 capitalize">{p.interestType} reducing</span>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Tenure Range</span>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">{p.minTenure} - {p.maxTenure} Mos</div>
                  <span className="text-[10px] text-slate-400">Monthly schedule</span>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Capital Limits</span>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">
                    ₹{(p.minAmount / 1000).toFixed(0)}k - ₹{(p.maxAmount / 100000).toFixed(1)}L
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Processing Fee</span>
                  <div className="text-xs font-bold text-slate-800 mt-0.5">{p.processingFeeRate}%</div>
                  <span className="text-[10px] text-rose-500 font-semibold">{p.latePaymentPenaltyRate}% late penalty</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {p.requiredDocuments?.length || 0} Required Docs
              </span>

              <button
                onClick={() => handleToggleActive(p._id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  p.isActive
                    ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                {p.isActive ? 'Deactivate' : 'Activate Product'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE MODAL */}
      {createModalOpen && (
        <Modal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Create New Loan Facility Product"
          subtitle="Configure lending rules and parameters"
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Solar Energy Loan"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="SOLAR"
                  required
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs uppercase font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Product description and market focus..."
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min Principal (₹)</label>
                <input
                  type="number"
                  value={formData.minAmount}
                  onChange={(e) => setFormData({ ...formData, minAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Principal (₹)</label>
                <input
                  type="number"
                  value={formData.maxAmount}
                  onChange={(e) => setFormData({ ...formData, maxAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min Tenure (M)</label>
                <input
                  type="number"
                  value={formData.minTenure}
                  onChange={(e) => setFormData({ ...formData, minTenure: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Tenure (M)</label>
                <input
                  type="number"
                  value={formData.maxTenure}
                  onChange={(e) => setFormData({ ...formData, maxTenure: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Interest Rate (% p.a.)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.interestRate}
                  onChange={(e) => setFormData({ ...formData, interestRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Processing Fee (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.processingFeeRate}
                  onChange={(e) => setFormData({ ...formData, processingFeeRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Penalty (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.latePaymentPenaltyRate}
                  onChange={(e) => setFormData({ ...formData, latePaymentPenaltyRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Documents (Comma-separated)</label>
              <input
                type="text"
                value={formData.requiredDocuments}
                onChange={(e) => setFormData({ ...formData, requiredDocuments: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20"
              >
                {saving ? 'Saving...' : 'Deploy Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default LoanProductsPage;
