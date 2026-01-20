
import React, { useState, useEffect } from 'react';
import { getInitialData } from '../services/db';

interface AdminGuardProps {
  children: React.ReactNode;
}

const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(
    sessionStorage.getItem('ct_admin_session') === 'true'
  );
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const data = getInitialData();

  const handleLogin = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input === data.adminPasskey) {
      sessionStorage.setItem('ct_admin_session', 'true');
      setIsAuthenticated(true);
      setError(false);
    } else {
      setError(true);
      setInput('');
      // Vibrate if mobile
      if (window.navigator.vibrate) window.navigator.vibrate(200);
      setTimeout(() => setError(false), 500);
    }
  };

  const handleKeypad = (num: string) => {
    if (input.length < 8) {
        const newVal = input + num;
        setInput(newVal);
        // Auto-submit if length matches typical key length? Or just wait for OK
    }
  };

  if (isAuthenticated) return <>{children}</>;

  return (
    <div className="fixed inset-0 z-[1000] bg-black flex items-center justify-center p-6 overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-500/5 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-yellow-500/5 rounded-full blur-[100px]"></div>
      </div>

      <div className={`glass max-w-sm w-full p-10 rounded-[3rem] border-amber-500/20 text-center relative z-10 transition-transform duration-300 ${error ? 'translate-x-2 animate-bounce' : ''}`}>
        <div className="w-20 h-20 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-8 border border-amber-500/20 shadow-[0_0_30px_rgba(245,158,11,0.1)]">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        <h2 className="text-3xl font-serif font-bold text-white mb-2">Command Authorization</h2>
        <p className="text-gray-500 text-[10px] font-bold uppercase tracking-[0.3em] mb-10">Restricted Admin Access</p>

        <div className="space-y-8">
          <div className="flex justify-center space-x-3">
             {[...Array(Math.max(input.length, 4))].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                    i < input.length 
                      ? 'bg-amber-500 border-amber-500 scale-110 shadow-[0_0_10px_rgba(245,158,11,0.5)]' 
                      : 'border-white/10'
                  }`}
                ></div>
             ))}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {['1','2','3','4','5','6','7','8','9','CLR','0','OK'].map((btn) => (
              <button
                key={btn}
                onClick={() => {
                  if (btn === 'CLR') setInput('');
                  else if (btn === 'OK') handleLogin();
                  else handleKeypad(btn);
                }}
                className={`h-16 rounded-2xl flex items-center justify-center text-xl font-bold transition-all active:scale-90 ${
                  btn === 'OK' 
                    ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' 
                    : btn === 'CLR'
                      ? 'bg-white/5 text-gray-500 text-xs'
                      : 'glass border-white/5 text-white hover:bg-white/10'
                }`}
              >
                {btn}
              </button>
            ))}
          </div>

          <p className={`text-[9px] font-bold uppercase tracking-widest transition-opacity ${error ? 'text-red-500' : 'text-gray-700 opacity-50'}`}>
            {error ? 'Invalid Authorization Key' : 'Enter Secure Access Code'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminGuard;
