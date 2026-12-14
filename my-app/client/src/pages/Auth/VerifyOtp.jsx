import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { API_BASE } from '../../utils/apiConfig';
import { 
  ArrowLeft, 
  ShieldCheck, 
  Wifi, 
  Battery, 
  HelpCircle, 
  Loader2, 
  Mail, 
  CheckCircle2, 
  KeyRound 
} from 'lucide-react';
import Navbar from '../../components/common/Navbar';
import Footer from '../../components/common/Footer';

const VerifyOtp = () => {
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const inputRefs = useRef([]);

  // Check mobile screen
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Time for mobile status bar
  const [currentTime, setCurrentTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  });

  // Get email from previous signup step
  const email = location.state?.email || "your email";

  // 1. Timer Logic
  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    } else {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timer]);

  // Handle individual digit input change
  const handleDigitChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.slice(-1);
    setOtpValues(newOtp);
    setError('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) return;

    const newOtp = [...otpValues];
    for (let i = 0; i < pasteData.length; i++) {
      newOtp[i] = pasteData[i];
    }
    setOtpValues(newOtp);
    const focusIndex = Math.min(pasteData.length, 5);
    inputRefs.current[focusIndex]?.focus();
  };

  const fullOtp = otpValues.join('');

  // 2. Handle OTP Submission
  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the verification code');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: fullOtp }),
      });
      const data = await res.json();

      if (res.ok) {
        await login(data.token, data.user);
        navigate('/', { replace: true });
      } else {
        setError(data.message || "Invalid OTP code. Please try again.");
      }
    } catch (err) {
      setError("Verification failed. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Handle Resend Request
  const handleResend = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setTimer(60);
        setCanResend(false);
        setOtpValues(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        setError("Could not resend OTP. Please try again later.");
      }
    } catch (err) {
      setError("Could not resend OTP. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  // ── 1. MOBILE VIEW: ANDROID NATIVE APP OTP SCREEN ───────────────────────────
  if (isMobile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between select-none touch-manipulation font-sans">
        
        {/* Android Status Bar */}
        <div className="bg-white/95 backdrop-blur-md px-5 pt-2 pb-1 flex items-center justify-between text-xs font-semibold text-slate-700 tracking-tight z-50">
          <span className="font-bold text-[13px]">{currentTime}</span>
          <div className="flex items-center gap-2">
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

        {/* Android Top App Bar */}
        <div className="bg-white px-3 py-2 flex items-center justify-between border-b border-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sticky top-0 z-40">
          <button
            onClick={() => navigate('/login')}
            className="h-10 w-10 rounded-full flex items-center justify-center text-slate-700 active:bg-slate-100 active:scale-90 transition-all cursor-pointer"
          >
            <ArrowLeft size={22} strokeWidth={2.2} />
          </button>

          <span className="font-black text-sm tracking-tight uppercase text-slate-900">
            Account Verification
          </span>

          <button
            onClick={() => alert("MediQuick Verification Help: Check spam or junk folder.")}
            className="h-10 w-10 rounded-full flex items-center justify-center text-slate-600 active:bg-slate-100 active:scale-90 transition-all"
          >
            <HelpCircle size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Android Screen Body */}
        <div className="flex-1 px-5 py-6 max-w-md mx-auto w-full flex flex-col justify-center">
          
          {/* Animated Verification Badge */}
          <div className="text-center mb-6">
            <div className="h-16 w-16 rounded-3xl bg-blue-50 border border-blue-100 text-[#0057FF] flex items-center justify-center mx-auto mb-3 shadow-sm">
              <KeyRound size={32} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Enter 6-Digit OTP
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-[280px] mx-auto leading-relaxed">
              We've sent a one-time verification code to:
            </p>
            <p className="text-xs font-bold text-[#0057FF] mt-0.5 break-all">
              {email}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-600 font-medium text-center animate-fadeIn">
              {error}
            </div>
          )}

          {/* 6 Digit Square Boxes (Android Native App Style) */}
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="flex justify-center gap-2 xs:gap-3" onPaste={handlePaste}>
              {otpValues.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`w-11 h-13 xs:w-12 xs:h-14 bg-white border-2 rounded-2xl text-center text-xl font-black text-slate-900 outline-none transition-all shadow-xs ${
                    digit
                      ? 'border-[#0057FF] bg-blue-50/30'
                      : 'border-slate-200 focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10'
                  }`}
                />
              ))}
            </div>

            {/* Android Primary Action Button */}
            <button
              type="submit"
              disabled={loading || fullOtp.length < 6}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-[#0057FF] text-white font-extrabold text-sm uppercase tracking-wider shadow-md shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify & Proceed</span>
                  <CheckCircle2 size={18} />
                </>
              )}
            </button>
          </form>

          {/* Resend Section */}
          <div className="mt-6 text-center">
            {canResend ? (
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="text-xs font-black uppercase tracking-wider text-[#0057FF] hover:underline cursor-pointer"
              >
                Resend New Code
              </button>
            ) : (
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                Resend code in <span className="text-[#0057FF] font-black">{timer}s</span>
              </p>
            )}
          </div>
        </div>

        {/* Android Gesture Bar */}
        <div className="pt-2 pb-2.5 flex justify-center bg-[#F8FAFC]">
          <div className="w-36 h-1 bg-slate-400/50 rounded-full" />
        </div>
      </div>
    );
  }

  // ── 2. DESKTOP / LAPTOP VIEW: FULL WEBSITE EXPERIENCE ───────────────────────
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="bg-white w-full max-w-md p-10 shadow-2xl rounded-3xl border border-slate-200/80 text-center">
          <div className="h-16 w-16 rounded-2xl bg-blue-50 text-[#0057FF] flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-sm">
            <KeyRound size={32} />
          </div>

          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Verify Your Account</h2>
          <p className="text-xs text-slate-500 mt-2">
            We sent a verification code to <span className="font-bold text-[#0057FF]">{email}</span>
          </p>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="mt-6 space-y-6">
            <div className="flex justify-center gap-2.5" onPaste={handlePaste}>
              {otpValues.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`w-12 h-14 bg-white border-2 rounded-xl text-center text-xl font-black text-slate-900 outline-none transition-all ${
                    digit
                      ? 'border-[#0057FF] bg-blue-50/20'
                      : 'border-slate-200 focus:border-[#0057FF]'
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || fullOtp.length < 6}
              className="w-full py-3.5 rounded-xl bg-[#0057FF] text-white font-black uppercase text-xs tracking-wider shadow-md hover:bg-blue-700 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Verifying..." : "Confirm Verification"}
            </button>
          </form>

          <div className="mt-6 text-center">
            {canResend ? (
              <button
                type="button"
                onClick={handleResend}
                className="text-xs font-black uppercase tracking-wider text-[#0057FF] hover:underline cursor-pointer"
              >
                Resend New Code
              </button>
            ) : (
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                Resend available in <span className="text-[#0057FF]">{timer}s</span>
              </p>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default VerifyOtp;
