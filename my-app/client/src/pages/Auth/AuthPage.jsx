import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AndroidAuthScreen from '../../components/mobile/AndroidAuthScreen';
import LoginForm from '../../components/AuthModal/LoginForm';
import SignupForm from '../../components/AuthModal/SignupForm';
import ForgotPasswordForm from '../../components/AuthModal/ForgotPasswordForm';
import PromoImagePanel from '../../components/AuthModal/PromoImagePanel';

const AuthPage = () => {
  const { user, authModalView, setAuthModalView } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Screen size check (desktop vs mobile)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Determine view based on route path
  useEffect(() => {
    if (location.pathname === '/signup') {
      setAuthModalView('signup');
    } else if (location.pathname === '/forgot-password') {
      setAuthModalView('forgot-password');
    } else {
      setAuthModalView('login');
    }
  }, [location.pathname, setAuthModalView]);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const redirectPath = location.state?.from?.pathname || location.state?.from || '/profile';
      navigate(redirectPath, { replace: true });
    }
  }, [user, location, navigate]);

  // 1. MOBILE VIEW: Show dedicated Android Native App Login Screen
  if (isMobile) {
    return <AndroidAuthScreen />;
  }

  // 2. DESKTOP / LAPTOP VIEW: Show full desktop website authentication card (with split promo panel)
  return (
    <div className="w-full flex items-center justify-center py-10 px-4 bg-slate-50 min-h-[calc(100vh-140px)]">
      <div 
        className="w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-row border border-slate-200/80 min-h-[620px]"
        style={{
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.04)',
        }}
      >
        {/* Left Panel: Desktop Promotional Branding */}
        <div className="w-[45%] shrink-0 hidden md:block">
          <PromoImagePanel />
        </div>

        {/* Right Panel: Desktop Auth Form */}
        <div className="w-full md:w-[55%] p-8 lg:p-12 flex flex-col justify-center overflow-y-auto">
          {/* View Switcher Tabs on Desktop */}
          <div className="flex items-center gap-6 mb-8 border-b border-slate-100 pb-3">
            <button
              type="button"
              onClick={() => {
                setAuthModalView('login');
                navigate('/login', { replace: true });
              }}
              className={`text-sm font-black uppercase tracking-wider pb-2 border-b-2 transition-all cursor-pointer ${
                authModalView === 'login'
                  ? 'border-[#0057FF] text-[#0057FF]'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthModalView('signup');
                navigate('/signup', { replace: true });
              }}
              className={`text-sm font-black uppercase tracking-wider pb-2 border-b-2 transition-all cursor-pointer ${
                authModalView === 'signup'
                  ? 'border-[#0057FF] text-[#0057FF]'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form Rendering */}
          {authModalView === 'login' && <LoginForm />}
          {authModalView === 'signup' && <SignupForm />}
          {authModalView === 'forgot-password' && <ForgotPasswordForm />}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
