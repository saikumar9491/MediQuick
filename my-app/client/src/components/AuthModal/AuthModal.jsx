import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PromoImagePanel from './PromoImagePanel';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ForgotPasswordForm from './ForgotPasswordForm';

const AuthModal = () => {
  const { showAuthModal, setShowAuthModal, authModalView, setAuthModalView } = useAuth();
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <AnimatePresence>
      {showAuthModal && (
        <div className={`fixed inset-0 z-[100] flex ${isMobile ? 'items-end' : 'items-center justify-center p-4'}`}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAuthModal(false)}
            className="absolute inset-0"
            style={{ background: 'rgba(5, 15, 30, 0.82)', backdropFilter: 'blur(8px)' }}
          />

          {/* ── 1. MOBILE VIEW: ANDROID MATERIAL 3 BOTTOM SHEET ────────────── */}
          {isMobile ? (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full bg-white rounded-t-[32px] overflow-hidden flex flex-col max-h-[92vh] z-10 shadow-2xl"
              style={{
                boxShadow: '0 -10px 40px rgba(0,0,0,0.25)',
              }}
            >
              {/* Android Drag Handle */}
              <div className="pt-3 pb-1 flex justify-center">
                <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
              </div>

              {/* Android Header Bar */}
              <div className="px-5 py-2.5 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-lg bg-blue-50 p-1 flex items-center justify-center">
                    <img src="/logo_icon.png" alt="MediQuick" className="h-full w-full object-contain" />
                  </div>
                  <span className="text-xs font-black tracking-tight uppercase text-slate-800">
                    MediQuick App
                  </span>
                </div>

                {/* Close Button */}
                <button
                  onClick={() => setShowAuthModal(false)}
                  className="h-8 w-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
                >
                  <X size={16} strokeWidth={2.5} />
                </button>
              </div>

              {/* Mobile View Switcher (Material 3 Tabs) */}
              <div className="px-5 pt-3 pb-1">
                <div className="bg-slate-100 p-1 rounded-full flex items-center shadow-inner">
                  <button
                    type="button"
                    onClick={() => setAuthModalView('login')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                      authModalView === 'login'
                        ? 'bg-white text-[#0057FF] shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthModalView('signup')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                      authModalView === 'signup'
                        ? 'bg-white text-[#0057FF] shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              {/* Form Content Area */}
              <div className="overflow-y-auto px-6 py-4 flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={authModalView}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.18 }}
                  >
                    {authModalView === 'login' && <LoginForm />}
                    {authModalView === 'signup' && <SignupForm />}
                    {authModalView === 'forgot-password' && <ForgotPasswordForm />}
                  </motion.div>
                </AnimatePresence>

                <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
                  <ShieldCheck size={12} className="text-emerald-500" />
                  <span>256-Bit SSL Encrypted Healthcare Account</span>
                </div>
              </div>

              {/* Android System Gesture Bar */}
              <div className="pt-1.5 pb-2.5 flex justify-center bg-white">
                <div className="w-32 h-1 bg-slate-300 rounded-full" />
              </div>
            </motion.div>
          ) : (
            /* ── 2. DESKTOP / LAPTOP VIEW: FULL DUAL-PANEL WEBSITE MODAL ───── */
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 30 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl overflow-hidden flex flex-row min-h-[620px]"
              style={{
                borderRadius: '24px',
                boxShadow: '0 40px 120px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
                maxHeight: '92vh',
              }}
            >
              {/* Close Button */}
              <button
                onClick={() => setShowAuthModal(false)}
                className="absolute right-4 top-4 z-50 flex h-8 w-8 items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
                style={{
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.12)',
                  backdropFilter: 'blur(10px)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.15)',
                }}
              >
                <X size={16} strokeWidth={2.5} />
              </button>

              {/* Left Panel - Desktop Promotional Artwork */}
              <div className="w-[44%] shrink-0">
                <PromoImagePanel />
              </div>

              {/* Right Panel - The Form */}
              <div
                className="w-[56%] flex-1 overflow-y-auto"
                style={{ background: '#ffffff' }}
              >
                <div className="flex min-h-full flex-col justify-center px-8 py-10 lg:px-12">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={authModalView}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                    >
                      {authModalView === 'login' && <LoginForm />}
                      {authModalView === 'signup' && <SignupForm />}
                      {authModalView === 'forgot-password' && <ForgotPasswordForm />}
                    </motion.div>
                  </AnimatePresence>

                  {/* Footer */}
                  <div className="mt-8 text-center" style={{ fontSize: '11px', color: '#94a3b8' }}>
                    By continuing, you agree to MediQuick's{' '}
                    <a href="#" style={{ fontWeight: 600, color: '#0057FF' }}>Terms of Service</a>
                    {' '}and{' '}
                    <a href="#" style={{ fontWeight: 600, color: '#0057FF' }}>Privacy Policy</a>.
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
