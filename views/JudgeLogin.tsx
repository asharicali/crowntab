
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInitialData } from '../services/db';

const JudgeLogin: React.FC = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const data = getInitialData();
    let found = false;
    
    // Check if the code exists in any event
    for (const event of data.events) {
      if (event.judges.some(j => j.code === code)) {
        found = true;
        break;
      }
    }

    if (found) {
      navigate(`/judge-portal/${code}`);
    } else {
      setError('Invalid Access Code. Please check with the administrator.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <div className="glass w-full max-w-sm p-10 rounded-[2.5rem] border-amber-500/20 text-center shadow-2xl">
        <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
           <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>
        <h2 className="text-2xl font-serif font-bold text-white mb-2">Judge Access</h2>
        <p className="text-gray-500 text-sm mb-8">Enter your secure 4-digit code provided by the organizer.</p>

        <form onSubmit={handleLogin} className="space-y-6">
          <input 
            type="text" 
            maxLength={4}
            value={code}
            onChange={e => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                setCode(val);
                setError('');
            }}
            placeholder="0000"
            className="w-full bg-white/5 border border-white/10 text-center text-4xl tracking-[1rem] py-4 rounded-2xl text-amber-400 font-bold focus:outline-none focus:border-amber-500/50"
          />
          {error && <p className="text-red-400 text-xs font-bold">{error}</p>}
          <button 
            type="submit"
            className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-2xl transition-all shadow-lg shadow-amber-500/20"
          >
            Authenticate
          </button>
        </form>
      </div>
    </div>
  );
};

export default JudgeLogin;
