import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Wifi, 
  Battery, 
  ArrowLeft, 
  HelpCircle, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Phone, 
  User, 
  Eye, 
  EyeOff, 
  Loader2, 
  AlertCircle, 
  Sparkles, 
  CheckCircle2, 
  Zap,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { API_BASE } from '../../utils/apiConfig';
import { GoogleLogin } from '@react-oauth/google';
import PasswordStrengthIndicator from '../AuthModal/PasswordStrengthIndicator';

const AndroidAuthScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login } = useAuth();

  // 'login', 'signup', 'forgot'
  const [activeTab, setActiveTab] = useState(() => {
    if (location.pathname === '/signup') return 'signup';
    if (location.pathname === '/forgot-password') return 'forgot';
    return 'login';
  });

  // Real-time time for Android status bar
  const [currentTime, setCurrentTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Form states
  const [loginData, setLoginData] = useState({ email: '', password: '', rememberMe: true });
  const [signupData, setSignupData] = useState({ name: '', email: '', phone: '', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If user is already authenticated, navigate back or to profile
  useEffect(() => {
    if (user) {
      const redirectPath = location.state?.from?.pathname || location.state?.from || '/profile';
      navigate(redirectPath, { replace: true });
    }
  }, [user, location, navigate]);

  // Keep path synced
  const switchTab = (tab) => {
    setError('');
    setActiveTab(tab);
    if (tab === 'login') navigate('/login', { replace: true });
    else if (tab === 'signup') navigate('/signup', { replace: true });
    else if (tab === 'forgot') navigate('/forgot-password', { replace: true });
  };

  // Google Login Handler
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_BASE}/api/users/google-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Google authentication failed');
      await login(data.token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  // Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      setError('Please enter both email and password');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Invalid email or password');
      await login(data.token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Signup Submit
  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const { name, email, phone, password } = signupData;
    if (!name || !email || !phone || !password) {
      setError('Please fill in all required fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      navigate('/verify-otp', { state: { email: signupData.email } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Submit
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      setError('Please enter your email address');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not send reset link');
      setForgotSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col justify-between select-none touch-manipulation font-sans">
      
      {/* ── 1. ANDROID STATUS BAR (System UI) ─────────────────────────────────── */}
      <div className="bg-white/95 backdrop-blur-md px-5 pt-2 pb-1 flex items-center justify-between text-xs font-semibold text-slate-700 tracking-tight z-50">
        <span className="font-bold text-[13px]">{currentTime}</span>
        <div className="flex items-center gap-2">
          {/* 5G Network Indicator */}
          <div className="flex items-center gap-0.5 text-[10px] font-black uppercase text-slate-600">
            <span>5G</span>
            <div className="flex items-end gap-[1.5px] h-3 ml-0.5">
              <span className="w-[2.5px] h-1.5 bg-slate-700 rounded-2xs" />
              <span className="w-[2.5px] h-2 bg-slate-700 rounded-2xs" />
              <span className="w-[2.5px] h-2.5 bg-slate-700 rounded-2xs" />
              <span className="w-[2.5px] h-3 bg-slate-700 rounded-2xs" />
            </div>
          </div>
          <Wifi size={13} strokeWidth={2.5} className="text-slate-700" />
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold">98%</span>
            <Battery size={15} strokeWidth={2.5} className="text-slate-800" />
          </div>
        </div>
      </div>

      {/* ── 2. ANDROID MATERIAL 3 TOP APP BAR ────────────────────────────────── */}
      <div className="bg-white px-3 py-2 flex items-center justify-between border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sticky top-0 z-40">
        <button
          onClick={() => navigate('/')}
          className="h-10 w-10 rounded-full flex items-center justify-center text-slate-700 active:bg-slate-100 active:scale-90 transition-all cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft size={22} strokeWidth={2.2} />
        </button>

        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center p-1 border border-blue-100">
            <img src="/logo_icon.png" alt="MediQuick Logo" className="h-full w-full object-contain" />
          </div>
          <span className="font-black text-sm tracking-tight uppercase text-slate-900">
            MediQuick App
          </span>
        </div>

        <button
          onClick={() => alert("MediQuick 24/7 Helpline: 1800-MED-QUICK")}
          className="h-10 w-10 rounded-full flex items-center justify-center text-slate-600 active:bg-slate-100 active:scale-90 transition-all"
          title="Help & Support"
        >
          <HelpCircle size={20} strokeWidth={2} />
        </button>
      </div>

      {/* ── 3. MAIN APP BODY CONTAINER ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 max-w-md mx-auto w-full">
        
        {/* App Hero / Brand Banner */}
        <div className="flex items-center gap-3.5 mb-5 bg-gradient-to-r from-blue-600 to-[#0057FF] p-4 rounded-3xl text-white shadow-lg shadow-blue-500/20 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          
          <div className="h-13 w-13 rounded-2xl bg-white p-2 shadow-md shrink-0 flex items-center justify-center">
            <img src="/logo_icon.png" alt="App Icon" className="h-full w-full object-contain" />
          </div>

          <div>
            <div className="inline-flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider mb-1">
              <Zap size={10} className="fill-amber-300 text-amber-300" />
              <span>10-Minute Delivery</span>
            </div>
            <h1 className="text-base font-black leading-tight">
              {activeTab === 'login' ? 'Welcome Back!' : activeTab === 'signup' ? 'Create Your Account' : 'Account Recovery'}
            </h1>
            <p className="text-[11px] text-blue-100 font-medium">
              India's smart pharmacy & health service
            </p>
          </div>
        </div>

        {/* Material 3 Segmented Pill Switcher (Log In / Sign Up) */}
        {activeTab !== 'forgot' && (
          <div className="bg-slate-200/80 p-1 rounded-full flex items-center mb-5 shadow-inner">
            <button
              type="button"
              onClick={() => switchTab('login')}
              className={`flex-1 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-200 ${
                activeTab === 'login'
                  ? 'bg-white text-[#0057FF] shadow-sm scale-100'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => switchTab('signup')}
              className={`flex-1 py-2 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-200 ${
                activeTab === 'signup'
                  ? 'bg-white text-[#0057FF] shadow-sm scale-100'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-xs text-red-600 font-medium animate-fadeIn">
            <AlertCircle size={16} className="shrink-0 text-red-500 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {/* ── A. LOGIN FORM (Android Material 3) ──────────────────────────────── */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            {/* Email Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-11 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1">
              <div className="flex items-center justify-between ml-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchTab('forgot')}
                  className="text-[11px] font-bold text-[#0057FF] hover:underline"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative flex items-center">
                <Lock size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-11 pr-11 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Primary Android Action Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-[#0057FF] text-white font-extrabold text-sm uppercase tracking-wider shadow-md shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ChevronRight size={18} />
                </>
              )}
            </button>

            {/* Google Divider */}
            <div className="relative flex items-center justify-center py-2">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-[#F8FAFC] px-3 text-[10px] font-black uppercase tracking-widest text-slate-400 absolute">
                OR
              </span>
            </div>

            {/* Google Login Component */}
            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google sign-in failed')}
                shape="pill"
                size="large"
                width="340"
                text="continue_with"
              />
            </div>
          </form>
        )}

        {/* ── B. SIGNUP FORM (Android Material 3) ─────────────────────────────── */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-3">
            {/* Full Name */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                Full Name
              </label>
              <div className="relative flex items-center">
                <User size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  required
                  placeholder="Rahul Sharma"
                  value={signupData.name}
                  onChange={(e) => setSignupData({ ...signupData, name: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-2.5 pl-11 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="email"
                  required
                  placeholder="rahul@example.com"
                  value={signupData.email}
                  onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-2.5 pl-11 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
              </div>
            </div>

            {/* Mobile Phone */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                Phone Number
              </label>
              <div className="relative flex items-center">
                <Phone size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={signupData.phone}
                  onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-2.5 pl-11 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                Create Password
              </label>
              <div className="relative flex items-center">
                <Lock size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Min 6 characters"
                  value={signupData.password}
                  onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-2xl py-2.5 pl-11 pr-11 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <PasswordStrengthIndicator password={signupData.password} />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-[#0057FF] text-white font-extrabold text-sm uppercase tracking-wider shadow-md shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account & Verify</span>
                  <ChevronRight size={18} />
                </>
              )}
            </button>

            {/* Google Divider */}
            <div className="relative flex items-center justify-center py-1">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-[#F8FAFC] px-3 text-[10px] font-black uppercase tracking-widest text-slate-400 absolute">
                OR
              </span>
            </div>

            {/* Google Login Component */}
            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google sign-in failed')}
                shape="pill"
                size="large"
                width="340"
                text="signup_with"
              />
            </div>
          </form>
        )}

        {/* ── C. FORGOT PASSWORD (Android Material 3) ─────────────────────────── */}
        {activeTab === 'forgot' && (
          <div className="space-y-4">
            {forgotSuccess ? (
              <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm text-center">
                <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 size={30} />
                </div>
                <h3 className="text-base font-black text-slate-900 mb-1">Check Your Inbox</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  We've dispatched password reset instructions to <strong>{forgotEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="w-full py-3 rounded-2xl bg-[#0057FF] text-white font-black text-xs uppercase tracking-wider"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter your registered email address and we'll send you an encrypted link to reset your password.
                </p>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider ml-1">
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <Mail size={18} className="absolute left-3.5 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-11 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition-all shadow-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-[#0057FF] text-white font-extrabold text-sm uppercase tracking-wider shadow-md shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Sending Link...</span>
                    </>
                  ) : (
                    <span>Send Reset Link</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 text-center"
                >
                  ← Return to Log In
                </button>
              </form>
            )}
          </div>
        )}

        {/* Security badges */}
        <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-500">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>256-Bit SSL Encrypted Healthcare Security</span>
        </div>
      </div>

      {/* ── 4. ANDROID SYSTEM NAVIGATION GESTURE BAR ────────────────────────── */}
      <div className="pt-2 pb-2.5 flex justify-center bg-[#F8FAFC]">
        <div className="w-36 h-1 bg-slate-400/50 rounded-full" />
      </div>
    </div>
  );
};

export default AndroidAuthScreen;
