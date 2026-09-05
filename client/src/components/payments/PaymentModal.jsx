import React, { useState } from 'react';
import Modal from '../common/Modal';
import api from '../../services/api';
import { CreditCard, Smartphone, Building, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

const PaymentModal = ({ isOpen, onClose, emi, loan, onSuccess }) => {
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [selectedBank, setSelectedBank] = useState('HDFC');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [cardNumber, setCardNumber] = useState('4532 8910 2345 6789');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('789');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState(0);
  const [error, setError] = useState('');
  const [completedPayment, setCompletedPayment] = useState(null);

  if (!emi) return null;

  const baseAmount = emi.emiAmount || 0;
  const lateFee = emi.penaltyAmount || 0;
  const totalPayable = Math.round((baseAmount + lateFee) * 100) / 100;

  const handlePayNow = async (e) => {
    e.preventDefault();
    setError('');
    setIsProcessing(true);
    setProcessStep(1); // "Connecting to Secure Gateway..."

    try {
      // Step 1: Initiate payment session
      await api.post('/payments/initiate', {
        emiId: emi._id,
        paymentMethod
      });

      // Simulate gateway authorization steps
      setTimeout(() => setProcessStep(2), 700); // "Authorizing bank transfer..."
      setTimeout(async () => {
        setProcessStep(3); // "Settling installment ledger..."
        try {
          const res = await api.post('/payments/confirm', {
            emiId: emi._id,
            paymentMethod,
            status: 'successful',
            gatewayReference: `GW-${paymentMethod.toUpperCase()}-${Date.now()}`
          });

          setIsProcessing(false);
          setCompletedPayment(res.data.payment);
          if (onSuccess) onSuccess(res.data);
        } catch (confirmErr) {
          setIsProcessing(false);
          setError(confirmErr.response?.data?.message || 'Payment processing failed');
        }
      }, 1500);
    } catch (initErr) {
      setIsProcessing(false);
      setError(initErr.response?.data?.message || 'Could not initiate payment session');
    }
  };

  const handleModalClose = () => {
    if (isProcessing) return;
    setCompletedPayment(null);
    setProcessStep(0);
    setError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title={completedPayment ? 'Payment Successful!' : `Pay EMI Installment #${emi.emiNumber}`}
      subtitle={completedPayment ? 'Transaction settled and receipt generated' : `Loan: ${loan?.loanNumber || ''} • Due Date: ${new Date(emi.dueDate).toLocaleDateString()}`}
      maxWidth="max-w-xl"
    >
      {completedPayment ? (
        <div className="py-6 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h4 className="text-xl font-bold text-slate-800 mb-1">₹{totalPayable.toLocaleString()} Paid Successfully</h4>
          <p className="text-sm text-slate-500 mb-6">
            Transaction ID: <span className="font-mono font-medium text-slate-800">{completedPayment.transactionId}</span>
            <br />
            Receipt Number: <span className="font-mono font-medium text-slate-800">{completedPayment.receiptNumber}</span>
          </p>

          <div className="w-full bg-slate-50 rounded-xl p-4 border border-slate-100 mb-6 text-left text-xs text-slate-600 space-y-2">
            <div className="flex justify-between">
              <span>Installment Number:</span>
              <span className="font-semibold text-slate-800">#{emi.emiNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment Mode:</span>
              <span className="font-semibold text-slate-800">{paymentMethod.toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment Timestamp:</span>
              <span className="font-semibold text-slate-800">{new Date().toLocaleString()}</span>
            </div>
          </div>

          <button
            onClick={handleModalClose}
            className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-semibold shadow-lg shadow-brand-500/20 transition-all"
          >
            Done
          </button>
        </div>
      ) : isProcessing ? (
        <div className="py-12 flex flex-col items-center text-center space-y-4">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-slate-100 border-t-brand-600 animate-spin flex items-center justify-center"></div>
            <ShieldCheck className="w-8 h-8 text-brand-600 absolute inset-0 m-auto" />
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-800">
              {processStep === 1 && 'Connecting to Banking Gateway...'}
              {processStep === 2 && 'Authenticating & Authorizing Funds...'}
              {processStep === 3 && 'Recording Repayment & Updating Balances...'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">Please do not close or refresh this window</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handlePayNow} className="space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Amount Summary Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-md">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs text-slate-400 uppercase tracking-wider">Total Repayment Amount</span>
                <div className="text-3xl font-extrabold text-white mt-1">₹{totalPayable.toLocaleString()}</div>
              </div>
              <div className="bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs px-2.5 py-1 rounded-full font-medium">
                Installment #{emi.emiNumber}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-700/60 grid grid-cols-2 gap-4 text-xs text-slate-300">
              <div>
                <span className="text-slate-400">Base EMI:</span> ₹{baseAmount.toLocaleString()}
              </div>
              {lateFee > 0 ? (
                <div className="text-rose-400 font-semibold">
                  <span className="text-slate-400">Late Fee Penalty:</span> +₹{lateFee.toLocaleString()}
                </div>
              ) : (
                <div className="text-emerald-400">
                  <span className="text-slate-400">Late Fee:</span> ₹0 (On Time)
                </div>
              )}
            </div>
          </div>

          {/* Payment Method Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              Select Payment Gateway Mode
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Smartphone className="w-5 h-5 mb-1 text-current" />
                UPI / QR
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('net_banking')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === 'net_banking'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Building className="w-5 h-5 mb-1 text-current" />
                Net Banking
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('debit_card')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all ${
                  paymentMethod === 'debit_card'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CreditCard className="w-5 h-5 mb-1 text-current" />
                Cards
              </button>
            </div>
          </div>

          {/* Conditional Method Inputs */}
          {paymentMethod === 'upi' && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Virtual Payment Address (VPA / UPI ID)</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="username@bank"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                required
              />
              <div className="flex items-center gap-3 text-slate-400 text-xs pt-1">
                <span>Google Pay</span> • <span>PhonePe</span> • <span>Paytm</span> • <span>BHIM</span>
              </div>
            </div>
          )}

          {paymentMethod === 'net_banking' && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Select Bank</label>
              <div className="grid grid-cols-3 gap-2">
                {['HDFC', 'ICICI', 'SBI', 'Axis', 'Kotak', 'Others'].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBank(b)}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium ${
                      selectedBank === b
                        ? 'border-brand-600 bg-brand-50 text-brand-700 font-semibold'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {b} Bank
                  </button>
                ))}
              </div>
            </div>
          )}

          {paymentMethod === 'debit_card' && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry (MM/YY)</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    maxLength={4}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>256-Bit SSL Encrypted Sandbox Gateway. Instant confirmation.</span>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleModalClose}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2"
            >
              Pay ₹{totalPayable.toLocaleString()}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default PaymentModal;
