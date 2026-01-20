
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getInitialData, subscribeToUpdates, calculateRanking } from '../services/db';
import { Phase, Contestant } from '../types';
import ImageModal from '../components/ImageModal';

const PublicScoreboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const [data, setData] = useState(getInitialData());
  const [showEventSelector, setShowEventSelector] = useState(false);
  const [previewImage, setPreviewImage] = useState<Contestant | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToUpdates(() => setData(getInitialData()));
    return () => unsubscribe();
  }, []);

  const event = useMemo(() => {
    if (eventId) return data.events.find(e => e.id === eventId);
    return data.events[0]; 
  }, [data, eventId]);

  const rankings = useMemo(() => {
    if (!event) return [];
    return calculateRanking(event, data.scores, event.currentPhase);
  }, [event, data.scores]);

  const selectEvent = (id: string) => {
    setSearchParams({ eventId: id });
    setShowEventSelector(false);
  };

  if (data.events.length === 0) return <div className="text-center py-32 text-gray-500 font-serif text-xl">No active pageant records found in the cloud.</div>;

  if (!event && eventId) return (
    <div className="text-center py-32 space-y-6">
      <p className="text-gray-400">Event not found.</p>
      <button onClick={() => setSearchParams({})} className="text-amber-500 font-bold uppercase tracking-widest text-xs">Return to Main Board</button>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-fadeIn pb-20 px-4">
      {/* Header & Selector */}
      <div className="text-center space-y-8">
        <div className="flex justify-center">
            <button 
              onClick={() => setShowEventSelector(!showEventSelector)}
              className="glass px-6 py-3 rounded-2xl border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center space-x-3 hover:bg-amber-500/5 transition-all"
            >
              <span>{event?.title || 'Switch Event'}</span>
              <svg className={`w-3 h-3 transition-transform ${showEventSelector ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg>
            </button>
        </div>

        {showEventSelector && (
          <div className="glass p-4 rounded-3xl border-white/5 animate-scaleIn grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {data.events.map(e => (
              <button 
                key={e.id}
                onClick={() => selectEvent(e.id)}
                className={`p-4 rounded-2xl text-left transition-all border ${e.id === eventId ? 'bg-amber-500 text-black border-amber-500' : 'glass border-white/5 text-gray-400 hover:text-white'}`}
              >
                <h4 className="font-bold text-sm truncate">{e.title}</h4>
                <p className={`text-[8px] font-bold uppercase mt-1 tracking-widest ${e.id === eventId ? 'text-black/60' : 'text-gray-600'}`}>{e.date}</p>
              </button>
            ))}
          </div>
        )}

        {event && (
          <div className="space-y-4">
            <h1 className="text-4xl md:text-7xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500 tracking-tight leading-tight">
              {event.title}
            </h1>
            <div className="flex items-center justify-center space-x-6">
                <span className="px-5 py-2 bg-amber-500 text-black font-black rounded-full text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-amber-500/20">{event.currentPhase} RESULTS</span>
                <div className="flex items-center space-x-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,1)]"></div>
                    <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Global Live Feed</span>
                </div>
            </div>
            {event.description && (
              <p className="max-w-xl mx-auto text-gray-500 text-sm italic font-serif leading-relaxed px-4">"{event.description}"</p>
            )}
          </div>
        )}
      </div>

      {event && (
        <div className="grid gap-6">
          {rankings.map((result, index) => {
              const isTop3 = index < 3;
              return (
                  <div 
                      key={result.id} 
                      className={`glass p-8 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between border-white/5 transition-all hover:scale-[1.01] relative overflow-hidden group ${
                          index === 0 ? 'border-amber-500/40 bg-amber-500/[0.03] shadow-[0_0_40px_rgba(245,158,11,0.1)]' : ''
                      }`}
                  >
                      {isTop3 && (
                        <div className="absolute -right-8 -bottom-8 text-[120px] font-black text-white/[0.02] select-none pointer-events-none group-hover:text-white/[0.04] transition-colors">
                          {index + 1}
                        </div>
                      )}

                      <div className="flex flex-col md:flex-row items-center md:space-x-10 text-center md:text-left mb-6 md:mb-0">
                          <div 
                            onClick={() => result.avatar && setPreviewImage(result)}
                            className={`w-36 h-48 rounded-[2rem] flex items-center justify-center font-serif text-4xl font-bold border-2 shadow-2xl relative overflow-hidden cursor-pointer group/avatar ${
                              index === 0 ? 'bg-amber-500 text-black border-amber-400' : 
                              index === 1 ? 'bg-gray-300 text-black border-gray-200' : 
                              index === 2 ? 'bg-amber-800 text-white border-amber-700' : 'bg-white/5 text-gray-500 border-white/10'
                          }`}>
                              {result.avatar ? (
                                <>
                                  <img src={result.avatar} className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center">
                                     <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                                  </div>
                                </>
                              ) : index + 1}
                          </div>
                          <div className="mt-4 md:mt-0">
                              <div className="flex flex-col md:flex-row items-center md:space-x-4">
                                  <h3 className="text-3xl font-bold text-white tracking-tight">{result.name}</h3>
                                  <span className="text-amber-500/50 font-black text-sm mt-1 md:mt-0 tracking-widest uppercase">#{result.number}</span>
                              </div>
                              <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.3em] mt-2 flex items-center justify-center md:justify-start">
                                {index === 0 && <span className="mr-2">👑</span>}
                                {index === 0 ? 'Title Leader' : result.location || 'Independent Representation'}
                                {result.isFinalist && index >= 3 && <span className="ml-3 text-green-500 bg-green-500/10 px-2 py-0.5 rounded">Finalist</span>}
                              </p>
                          </div>
                      </div>
                      
                      <div className="text-center md:text-right relative z-10">
                          <span className="block text-[10px] text-gray-600 font-black uppercase tracking-widest mb-1">Official Weighted Score</span>
                          <div className="text-5xl font-serif font-black text-amber-500 tabular-nums">
                              {result.totalWeightedScore.toFixed(2)}
                              <span className="text-sm text-gray-700 ml-1.5 font-sans">%</span>
                          </div>
                          <div className="inline-flex items-center space-x-3 mt-3 px-4 py-1.5 bg-white/5 border border-white/5 rounded-full">
                              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                                  Aggregate: <span className="text-white ml-1">{result.totalRawScore.toFixed(1)}</span>
                              </span>
                          </div>
                      </div>
                  </div>
              );
          })}
        </div>
      )}

      <ImageModal 
        isOpen={!!previewImage} 
        onClose={() => setPreviewImage(null)} 
        imageUrl={previewImage?.avatar} 
        title={previewImage?.name} 
        subtitle={`${previewImage?.location} • Candidate #${previewImage?.number}`}
      />

      {rankings.length === 0 && (
         <div className="text-center py-32 glass rounded-[3rem] mx-4 border-dashed border-2 border-white/5">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8">
               <svg className="w-10 h-10 text-gray-800 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
            </div>
            <p className="text-gray-600 font-black uppercase tracking-[0.4em] text-[10px] px-8">Calculating scores in the cloud... Results will be broadcast shortly.</p>
         </div>
      )}
    </div>
  );
};

export default PublicScoreboard;
