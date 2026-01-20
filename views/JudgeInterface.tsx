
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getInitialData, subscribeToUpdates, getSupabase, fetchCloudData } from '../services/db';
import { Score, Phase, Contestant } from '../types';
import ImageModal from '../components/ImageModal';

const JudgeInterface: React.FC = () => {
  const { eventId, judgeId } = useParams<{ eventId: string; judgeId: string }>();
  const [data, setData] = useState(getInitialData());
  const [selectedContestantId, setSelectedContestantId] = useState<string | null>(null);
  const [showConfirmLock, setShowConfirmLock] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [previewImage, setPreviewImage] = useState<Contestant | null>(null);
  const supabase = getSupabase();

  useEffect(() => {
    const handleUpdate = () => setData(getInitialData());
    const unsubscribe = subscribeToUpdates(handleUpdate);
    return () => unsubscribe();
  }, []);

  const event = useMemo(() => data.events.find(e => e.id === eventId), [data, eventId]);
  const judge = useMemo(() => event?.judges.find(j => j.id === judgeId), [event, judgeId]);
  const contestants = useMemo(() => event?.contestants.filter(c => event.currentPhase === Phase.PRELIMINARY || c.isFinalist) || [], [event]);
  const selectedContestant = useMemo(() => contestants.find(c => c.id === selectedContestantId), [contestants, selectedContestantId]);

  const isBallotLocked = useMemo(() => {
    return data.scores.some(s => s.eventId === eventId && s.judgeId === judgeId && s.phase === event?.currentPhase && s.isLocked);
  }, [data.scores, eventId, judgeId, event?.currentPhase]);

  const completionStatus = useMemo(() => {
    const status: Record<string, boolean> = {};
    if (!event) return status;
    contestants.forEach(c => {
      const cScores = data.scores.filter(s => s.contestantId === c.id && s.judgeId === judgeId && s.eventId === eventId && s.phase === event.currentPhase);
      status[c.id] = cScores.length >= event.criteria.length;
    });
    return status;
  }, [contestants, data.scores, judgeId, eventId, event]);

  const scoredCount = Object.values(completionStatus).filter(v => v).length;
  const allCandidatesScored = contestants.length > 0 && scoredCount === contestants.length;

  const handleScoreChange = async (critId: string, val: number) => {
    if (isBallotLocked || !selectedContestantId || !event) return;

    const { error } = await supabase.from('scores').upsert({
      event_id: eventId,
      phase: event.currentPhase,
      judge_id: judgeId,
      contestant_id: selectedContestantId,
      criterion_id: critId,
      value: val,
      is_locked: false
    });

    if (!error) {
      await fetchCloudData();
      setData(getInitialData());
    }
  };

  const finalizeBallot = async () => {
    if (!allCandidatesScored || !event) return;
    setIsTransmitting(true);

    const { error } = await supabase
      .from('scores')
      .update({ is_locked: true })
      .match({ event_id: eventId, judge_id: judgeId, phase: event.currentPhase });

    if (!error) {
      await fetchCloudData();
      setData(getInitialData());
    }
    
    setIsTransmitting(false);
    setShowConfirmLock(false);
  };

  const getScoreValue = (critId: string) => {
    const score = data.scores.find(s => s.eventId === eventId && s.judgeId === judgeId && s.contestantId === selectedContestantId && s.criterionId === critId && s.phase === event?.currentPhase);
    return score ? score.value : 0;
  };

  if (!event || !judge) return <div className="text-white p-8 text-center mt-20 font-serif text-xl">Session expired or invalid.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fadeIn pb-20 px-4">
      {/* Header */}
      <div className="flex justify-between items-center glass p-6 rounded-3xl border-white/10 shadow-2xl">
        <div>
          <h2 className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.4em] mb-1">{event.title}</h2>
          <h3 className="text-2xl font-serif font-bold text-white flex items-center">
            <span className="opacity-40 mr-3">Judge:</span> {judge.name}
          </h3>
        </div>
        <div className="text-right">
           <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Live Phase</span>
           <span className="text-lg font-bold text-white uppercase tracking-tighter bg-white/5 border border-white/10 px-5 py-2 rounded-2xl">{event.currentPhase}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center px-4">
            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Contestants Queue</h4>
            <span className={`text-[9px] font-bold px-3 py-1 rounded-full border transition-all ${allCandidatesScored ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-amber-500/5 border-amber-500/20 text-amber-500/70'}`}>
               {scoredCount} / {contestants.length} SCORED
            </span>
          </div>
          
          <div className="grid gap-3 max-h-[75vh] overflow-y-auto no-scrollbar pr-2 pb-10 px-2">
            {contestants.map(c => {
               const completed = completionStatus[c.id];
               return (
                <div 
                    key={c.id}
                    onClick={() => setSelectedContestantId(c.id)}
                    className={`p-4 rounded-3xl flex items-center space-x-5 transition-all text-left group border relative cursor-pointer ${
                        selectedContestantId === c.id 
                        ? 'bg-amber-500 text-black border-amber-500 shadow-2xl shadow-amber-500/30' 
                        : 'glass border-white/5 hover:bg-white/5 text-white'
                    }`}
                >
                  <div 
                    onClick={(e) => {
                      if (c.avatar) {
                        e.stopPropagation();
                        setPreviewImage(c);
                      }
                    }}
                    className={`w-24 h-34 rounded-2xl flex-shrink-0 flex items-center justify-center font-bold border overflow-hidden relative group/avatar ${
                      selectedContestantId === c.id ? 'bg-black text-amber-500 border-black/10' : 'bg-white/5 text-white border-white/10'
                    }`}
                  >
                    {c.avatar ? (
                      <>
                        <img src={c.avatar} alt="" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>
                      </>
                    ) : c.number}
                  </div>
                  <div className="flex-grow overflow-hidden">
                    <p className="font-bold text-base truncate">{c.name}</p>
                    <p className={`text-[9px] font-bold uppercase tracking-[0.1em] mt-0.5 truncate ${selectedContestantId === c.id ? 'text-black/60' : 'text-gray-500'}`}>
                      {c.location || 'Independent Representation'}
                    </p>
                    <div className="flex items-center mt-2">
                      <div className={`w-2 h-2 rounded-full mr-2 ${completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 'bg-gray-800'}`}></div>
                      <p className={`text-[8px] font-bold uppercase tracking-widest ${selectedContestantId === c.id ? 'text-black/60' : 'text-gray-600'}`}>
                        {completed ? 'Draft Complete' : 'Awaiting Scores'}
                      </p>
                    </div>
                  </div>
                  {c.number && (
                    <div className={`text-[10px] font-black absolute top-4 right-6 opacity-20 ${selectedContestantId === c.id ? 'text-black' : 'text-white'}`}>
                      #{c.number}
                    </div>
                  )}
                </div>
               );
            })}
          </div>

          {allCandidatesScored && !isBallotLocked && (
            <div className="px-2">
              <button onClick={() => setShowConfirmLock(true)} className="w-full py-6 bg-amber-500 hover:bg-amber-600 text-black font-black rounded-3xl shadow-2xl shadow-amber-500/40 transition-all active:scale-95 uppercase tracking-[0.3em] text-[11px]">
                Finalize Official Ballot
              </button>
            </div>
          )}
          
          {isBallotLocked && (
            <div className="px-2">
              <div className="w-full py-4 bg-green-500/10 border border-green-500/20 text-green-500 font-bold rounded-2xl text-center uppercase tracking-widest text-[9px] flex items-center justify-center space-x-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                <span>Ballot Locked & Secured</span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          {selectedContestant ? (
            <div className={`glass p-8 rounded-[2.5rem] border-white/10 space-y-10 animate-scaleIn relative overflow-hidden h-fit ${isBallotLocked ? 'border-green-500/20 bg-green-500/[0.01]' : ''}`}>
               {isBallotLocked && (
                 <div className="w-full bg-green-500/10 border border-green-500/30 rounded-3xl p-6 flex items-center justify-center space-x-4 animate-fadeIn">
                    <div className="w-10 h-10 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                       <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/></svg>
                    </div>
                    <div>
                      <h4 className="text-sm font-serif font-bold text-white uppercase tracking-wider">Official Ballot Vaulted</h4>
                      <p className="text-gray-500 text-[9px] font-bold uppercase tracking-widest">Entry is now in read-only audit mode. Transmission complete.</p>
                    </div>
                 </div>
               )}

               <div className="flex items-center space-x-8 border-b border-white/5 pb-8">
                  <div 
                    onClick={() => selectedContestant.avatar && setPreviewImage(selectedContestant)}
                    className="w-56 h-76 bg-gradient-to-tr from-gray-800 to-black rounded-[2rem] flex items-center justify-center font-bold text-white text-3xl overflow-hidden border border-white/10 cursor-pointer hover:border-amber-500/50 transition-all relative group/hero shadow-2xl"
                  >
                    {selectedContestant.avatar ? (
                      <>
                        <img src={selectedContestant.avatar} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/hero:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-[10px] text-white font-bold uppercase tracking-widest">View Portfolio</span>
                        </div>
                      </>
                    ) : selectedContestant.number}
                  </div>
                  <div className="flex-grow">
                    <h2 className="text-5xl font-serif font-bold text-white tracking-tight leading-none">{selectedContestant.name}</h2>
                    <p className="text-amber-500 font-bold uppercase text-xs tracking-[0.4em] mt-3">CANDIDATE #{selectedContestant.number} • {selectedContestant.location}</p>
                  </div>
               </div>

               <div className="space-y-12">
                  {event.criteria.map(crit => {
                    const currentVal = getScoreValue(crit.id);
                    return (
                      <div key={crit.id} className={`space-y-5 transition-opacity ${isBallotLocked ? 'opacity-80' : ''}`}>
                        <div className="flex justify-between items-end">
                          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">{crit.name} <span className="ml-2 text-gray-800">({crit.weight}%)</span></label>
                          <span className={`text-6xl font-serif font-bold tabular-nums ${isBallotLocked ? 'text-green-500' : 'text-amber-400'}`}>{currentVal.toFixed(1)}</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" 
                          max={crit.maxScore} 
                          step="0.1" 
                          disabled={isBallotLocked} 
                          value={currentVal} 
                          onChange={(e) => handleScoreChange(crit.id, parseFloat(e.target.value))} 
                          className={`w-full h-2.5 rounded-full appearance-none cursor-pointer border border-white/5 ${isBallotLocked ? 'bg-green-500/10 accent-green-500 cursor-not-allowed' : 'bg-white/5 accent-amber-500'}`} 
                        />
                        <div className="flex justify-between text-[8px] text-gray-700 font-bold uppercase tracking-widest px-1">
                          <span>MIN 0.0</span>
                          <span>SCALE LIMIT {crit.maxScore}.0</span>
                        </div>
                      </div>
                    );
                  })}
               </div>
            </div>
          ) : (
            <div className="h-full min-h-[600px] glass rounded-[3rem] flex flex-col items-center justify-center text-center p-12 text-gray-600 border-dashed border-2 border-white/5">
                <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center mb-10 border border-white/5 shadow-inner">
                   <svg className="w-12 h-12 opacity-20 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                </div>
                <h3 className="text-3xl font-serif font-bold text-white/40 mb-4 tracking-tight">Judging Workspace</h3>
                <p className="max-w-xs mx-auto text-[11px] font-bold uppercase tracking-widest leading-loose">Select a contestant to begin scoring. You may return to any entry to adjust values until the final ballot is locked.</p>
            </div>
          )}
        </div>
      </div>

      <ImageModal 
        isOpen={!!previewImage} 
        onClose={() => setPreviewImage(null)} 
        imageUrl={previewImage?.avatar} 
        title={previewImage?.name} 
        subtitle={`${previewImage?.location} • Candidate #${previewImage?.number}`}
      />

      {showConfirmLock && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md">
           <div className="glass w-full max-w-sm p-12 rounded-[3.5rem] border-amber-500/40 text-center space-y-10 shadow-2xl animate-scaleIn">
              {isTransmitting ? (
                <div className="py-10 space-y-8 animate-pulse">
                   <div className="w-20 h-20 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto shadow-[0_0_20px_rgba(245,158,11,0.3)]"></div>
                   <h3 className="text-xl font-serif font-bold text-amber-500 tracking-widest uppercase">Vaulting Official Ballot...</h3>
                </div>
              ) : (
                <>
                  <div className="w-24 h-24 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto shadow-inner border border-amber-500/20">
                     <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-serif font-bold text-white leading-tight tracking-tight">Lock Official Ballot?</h3>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] leading-relaxed">All {contestants.length} scores will be finalized and transmitted. This action is irreversible without administrator intervention.</p>
                  </div>
                  <div className="flex flex-col space-y-4 pt-6">
                     <button onClick={finalizeBallot} className="w-full py-5 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-[1.5rem] shadow-2xl shadow-amber-500/30 uppercase tracking-[0.3em] text-[10px]">VERIFY & SEAL BALLOT</button>
                     <button onClick={() => setShowConfirmLock(false)} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 font-bold rounded-[1.5rem] transition-all uppercase tracking-widest text-[9px]">RETURN TO REVIEW</button>
                  </div>
                </>
              )}
           </div>
        </div>
      )}
    </div>
  );
};

export default JudgeInterface;
