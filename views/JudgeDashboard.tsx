
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getInitialData, subscribeToUpdates, calculateJudgeProgress } from '../services/db';
import { Phase } from '../types';

const JudgeDashboard: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState(getInitialData());

  useEffect(() => {
    const handleUpdate = () => setData(getInitialData());
    const unsubscribe = subscribeToUpdates(handleUpdate);
    return () => unsubscribe();
  }, []);

  const assignedEvents = useMemo(() => {
    return data.events
      .map(event => {
        const judge = event.judges.find(j => j.code === code);
        if (!judge) return null;
        
        const progress = calculateJudgeProgress(event, judge.id, data.scores);
        const isLocked = data.scores.some(s => 
          s.eventId === event.id && 
          s.judgeId === judge.id && 
          s.phase === event.currentPhase && 
          s.isLocked
        );

        return {
          event,
          judge,
          progress,
          isLocked
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [data.events, data.scores, code]);

  if (assignedEvents.length === 0) {
    return (
      <div className="text-center py-20 space-y-6">
        <p className="text-gray-500 font-serif text-xl">No assigned events found for this code.</p>
        <button onClick={() => navigate('/judge-login')} className="text-amber-500 font-bold uppercase tracking-widest text-xs">Return to Login</button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-fadeIn pb-20">
      <div className="text-center space-y-4">
        <h2 className="text-10px font-bold text-amber-500 uppercase tracking-[0.4em]">Official Jury Dashboard</h2>
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-white tracking-tight">Active Assignments</h1>
        <p className="text-gray-500 text-sm max-w-md mx-auto">Select a pageant to begin or review your scoring. Locked ballots are available for viewing only.</p>
      </div>

      <div className="grid gap-6">
        {assignedEvents.map(({ event, judge, progress, isLocked }) => (
          <Link 
            key={event.id}
            to={`/judge/${event.id}/${judge.id}`}
            className={`glass p-8 rounded-[2.5rem] border-white/5 transition-all hover:scale-[1.02] flex flex-col md:flex-row items-center justify-between group overflow-hidden relative ${isLocked ? 'hover:border-green-500/20' : 'hover:border-amber-500/30'}`}
          >
            {/* Background progress glow */}
            <div 
              className={`absolute bottom-0 left-0 h-1 transition-all duration-1000 ${isLocked ? 'bg-green-500' : 'bg-amber-500'}`} 
              style={{ width: `${progress}%` }}
            ></div>

            <div className="flex-grow text-center md:text-left mb-6 md:mb-0">
              <div className="flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-4 mb-2">
                <span className={`text-[9px] px-3 py-1 rounded-full font-bold uppercase tracking-widest border ${isLocked ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
                  {isLocked ? 'Ballot Sealed' : 'Entry Open'}
                </span>
                <span className="text-gray-600 text-[9px] font-bold uppercase tracking-widest">{event.date}</span>
              </div>
              <h3 className="text-2xl font-serif font-bold text-white group-hover:text-amber-400 transition-colors">{event.title}</h3>
              <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-2">Judging as: <span className="text-gray-300 ml-1">{judge.name}</span></p>
            </div>

            <div className="flex flex-col items-center md:items-end space-y-4">
              <div className="text-center md:text-right">
                <span className="block text-[8px] text-gray-600 font-bold uppercase tracking-widest mb-1">Phase: {event.currentPhase}</span>
                <div className="text-3xl font-serif font-bold text-white tabular-nums">
                  {progress.toFixed(0)}<span className="text-xs text-gray-500 ml-1">%</span>
                </div>
              </div>
              <div className={`px-6 py-3 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                isLocked 
                  ? 'bg-white/5 text-gray-500 border border-white/10' 
                  : 'bg-amber-500 text-black shadow-lg shadow-amber-500/20 group-hover:bg-amber-400'
              }`}>
                {isLocked ? 'View Recorded Scores' : 'Proceed to Ballot'}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="pt-10 flex justify-center">
        <button 
          onClick={() => navigate('/judge-login')}
          className="text-[10px] font-bold text-gray-600 hover:text-white uppercase tracking-[0.3em] transition-colors"
        >
          Logout Session
        </button>
      </div>
    </div>
  );
};

export default JudgeDashboard;
