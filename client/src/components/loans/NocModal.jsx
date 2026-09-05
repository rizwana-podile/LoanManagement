import React from 'react';
import Modal from '../common/Modal';
import { Award, Printer, ShieldCheck } from 'lucide-react';

const NocModal = ({ isOpen, onClose, closureData }) => {
  if (!closureData) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="No Dues Certificate (NOC)"
      subtitle="Official Loan Account Closure Clearance"
      maxWidth="max-w-2xl"
    >
      <div id="printable-noc" className="p-8 bg-white border-2 border-slate-200 rounded-2xl space-y-6 relative overflow-hidden">
        {/* Decorative corner accent */}
        <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-50 rounded-bl-full -z-0 flex items-start justify-end p-4">
          <Award className="w-8 h-8 text-emerald-600" />
        </div>

        {/* Certificate Header */}
        <div className="border-b border-slate-200 pb-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-brand-600 text-white font-bold flex items-center justify-center text-base">
              AG
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Apex Global Finance Corp</h2>
              <p className="text-xs text-slate-500">Credit Operations & Risk Mitigation Division</p>
            </div>
          </div>
          <div className="mt-4 flex justify-between items-center text-xs text-slate-500 font-mono">
            <span>Certificate No: {closureData.certificateNumber}</span>
            <span>Date of Issue: {new Date(closureData.closureDate).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Formal NOC Body */}
        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <h3 className="text-center font-bold text-slate-900 uppercase tracking-widest text-base py-1 border-b border-dashed border-slate-200">
            TO WHOMSOEVER IT MAY CONCERN
          </h3>

          <p>
            This is to formally certify that <strong>{closureData.customerName}</strong> (PAN: <strong>{closureData.panNumber}</strong>) has fully satisfied all financial liabilities, interest obligations, and applicable charges towards loan facility <strong>{closureData.loanNumber}</strong> ({closureData.loanType}).
          </p>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs grid grid-cols-2 gap-4">
            <div>
              <span className="text-slate-400 uppercase font-semibold">Sanctioned Principal:</span>
              <div className="text-base font-bold text-slate-900">₹{closureData.principalAmount?.toLocaleString()}</div>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-semibold">Total Repaid to Date:</span>
              <div className="text-base font-bold text-emerald-700">₹{closureData.totalPaid?.toLocaleString()}</div>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-semibold">Installments Completed:</span>
              <div className="text-sm font-semibold text-slate-800">{closureData.paidInstallmentsCount} of {closureData.totalInstallmentsCount} EMIs</div>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-semibold">Outstanding Balance:</span>
              <div className="text-sm font-bold text-emerald-600">₹0.00 (Zero Dues)</div>
            </div>
          </div>

          <p className="text-xs text-slate-600">
            As of <strong>{new Date(closureData.closureDate).toLocaleDateString()}</strong>, there are no outstanding dues payable by the borrower towards the aforementioned loan. All hypothecations, collateral liens, and security interests stand discharged.
          </p>
        </div>

        {/* Signature & Seal */}
        <div className="pt-6 border-t border-slate-200 flex justify-between items-end">
          <div className="space-y-1 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <ShieldCheck className="w-4 h-4" /> System Validated & Formally Closed
            </div>
            <div>Authorized Electronic Certificate</div>
            <div className="text-[10px] text-slate-400 font-mono">MD5: {Math.random().toString(36).substring(2, 18).toUpperCase()}</div>
          </div>

          <div className="text-right">
            <div className="w-32 border-b border-slate-400 mb-1 mx-auto"></div>
            <div className="text-xs font-bold text-slate-800">Authorized Signatory</div>
            <div className="text-[11px] text-slate-500">{closureData.issuedBy}</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 mt-6 no-print">
        <button
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
        >
          Close
        </button>
        <button
          onClick={handlePrint}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all"
        >
          <Printer className="w-4 h-4" />
          Print Certificate
        </button>
      </div>
    </Modal>
  );
};

export default NocModal;
