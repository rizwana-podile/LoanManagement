import React from 'react';
import Modal from '../common/Modal';
import { Printer, Download, CheckCircle2, ShieldCheck } from 'lucide-react';

const ReceiptModal = ({ isOpen, onClose, payment }) => {
  if (!payment) return null;

  const handlePrint = () => {
    window.print();
  };

  const borrower = payment.customer || {};
  const loan = payment.loan || {};
  const emi = payment.emiSchedule || {};

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Payment Acknowledgment Receipt"
      subtitle={`Generated on ${new Date(payment.paymentDate || Date.now()).toLocaleString()}`}
      maxWidth="max-w-2xl"
    >
      <div id="printable-receipt" className="p-6 bg-white border border-slate-200 rounded-2xl space-y-6">
        {/* Receipt Header */}
        <div className="flex justify-between items-start border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white font-bold flex items-center justify-center text-sm">
                AG
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Apex Global Finance Corp</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">Licensed Non-Banking Financial Company (NBFC-ND-SI)</p>
            <p className="text-xs text-slate-500">Cyber City, Financial District, India</p>
          </div>
          <div className="text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Official Receipt</span>
            <div className="text-base font-bold font-mono text-brand-700 mt-0.5">{payment.receiptNumber}</div>
            <div className="text-xs text-slate-500 font-mono mt-0.5">{payment.transactionId}</div>
          </div>
        </div>

        {/* Borrower & Loan Details Grid */}
        <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl text-xs text-slate-600">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Borrower Details</span>
            <div className="text-sm font-bold text-slate-800 mt-1">{borrower.name || 'Valued Customer'}</div>
            <div>Email: {borrower.email || 'N/A'}</div>
            <div>Mobile: {borrower.phone || 'N/A'}</div>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Loan Account Details</span>
            <div className="text-sm font-bold text-slate-800 mt-1">{loan.loanNumber || 'N/A'}</div>
            <div>Installment: #{emi.emiNumber || 'N/A'}</div>
            <div>Due Date: {emi.dueDate ? new Date(emi.dueDate).toLocaleDateString() : 'N/A'}</div>
          </div>
        </div>

        {/* Financial Breakdown Table */}
        <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
            <tr>
              <th className="py-2.5">Item Description</th>
              <th className="py-2.5 text-center">Status</th>
              <th className="py-2.5 text-right">Amount (INR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            <tr>
              <td className="py-3 font-medium">Monthly Installment (Principal + Interest)</td>
              <td className="py-3 text-center">
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold rounded-full text-[10px]">Settled</span>
              </td>
              <td className="py-3 text-right font-mono">₹{payment.amount?.toLocaleString()}</td>
            </tr>
            {payment.lateFee > 0 && (
              <tr>
                <td className="py-3 font-medium text-rose-600">Overdue Delay Surcharge / Penalty</td>
                <td className="py-3 text-center">
                  <span className="px-2 py-0.5 bg-rose-50 text-rose-700 font-semibold rounded-full text-[10px]">Overdue Fee</span>
                </td>
                <td className="py-3 text-right font-mono text-rose-600">₹{payment.lateFee?.toLocaleString()}</td>
              </tr>
            )}
            <tr className="bg-slate-50 font-bold text-slate-900 text-sm">
              <td className="py-3 px-3">Total Amount Received</td>
              <td className="py-3 text-center font-normal text-xs text-slate-500">
                via {payment.paymentMethod?.toUpperCase()}
              </td>
              <td className="py-3 px-3 text-right font-mono text-brand-700">
                ₹{payment.totalPaid?.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Verification Footer & Digital Seal */}
        <div className="flex justify-between items-center pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <div className="font-semibold text-slate-700">Digitally Verified & Ledger Synced</div>
              <div className="text-[10px] text-slate-400">Ref: {payment.gatewayReference || 'GW-AUTO-SYC'}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="inline-block px-3 py-1.5 border-2 border-emerald-600 text-emerald-700 rounded-lg text-xs font-extrabold uppercase tracking-widest rotate-[-4deg]">
              PAID IN FULL
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 mt-6 no-print">
        <button
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
        >
          Close
        </button>
        <button
          onClick={handlePrint}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-md shadow-brand-500/20 flex items-center gap-2 transition-all"
        >
          <Printer className="w-4 h-4" />
          Print Receipt
        </button>
      </div>
    </Modal>
  );
};

export default ReceiptModal;
