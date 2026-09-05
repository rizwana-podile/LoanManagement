import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

const LoginPage = () => {
  const { login, quickSwitchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchParams = new URLSearchParams(location.search);
  const isExpired = searchParams.get('expired');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClick = async (role) => {
    setLoading(true);
    try {
      await quickSwitchRole(role);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Welcome Back</h2>
        <p className="text-xs text-slate-500 mt-1">Sign in to access your loan portfolio and financial console</p>
      </div>

      {isExpired && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Your previous session has expired. Please sign in again.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              required
              className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Account Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Sign In to LMS</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Instant Demo Accounts Selector */}
      <div className="pt-4 border-t border-slate-100">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center mb-3">
          Instant Demo Sign-in (1-Click)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDemoClick('admin')}
            className="p-2 border border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 rounded-xl text-left transition-colors"
          >
            <div className="text-xs font-bold text-purple-900">Administrator</div>
            <div className="text-[10px] text-purple-600 truncate">admin@example.com</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoClick('officer')}
            className="p-2 border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 rounded-xl text-left transition-colors"
          >
            <div className="text-xs font-bold text-blue-900">Loan Officer</div>
            <div className="text-[10px] text-blue-600 truncate">officer.sarah@example.com</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoClick('finance')}
            className="p-2 border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 rounded-xl text-left transition-colors"
          >
            <div className="text-xs font-bold text-emerald-900">Finance Officer</div>
            <div className="text-[10px] text-emerald-600 truncate">finance.robert@example.com</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoClick('customer')}
            className="p-2 border border-amber-200 bg-amber-50/50 hover:bg-amber-100/70 rounded-xl text-left transition-colors"
          >
            <div className="text-xs font-bold text-amber-900">Customer</div>
            <div className="text-[10px] text-amber-600 truncate">customer.rajesh@example.com</div>
          </button>
        </div>
      </div>

      <div className="text-center pt-2">
        <p className="text-xs text-slate-500">
          Don't have a borrower account yet?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:underline">
            Register for Loan
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
