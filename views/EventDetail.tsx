
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageantEvent, Criterion, Contestant, Judge, Gender, Phase } from '../types';
import { getInitialData, subscribeToUpdates, cloudMutations, fetchCloudData, calculateJudgeProgress } from '../services/db';
import ImageModal from '../components/ImageModal';

type ModalType = 'contestant' | 'judge' | 'criterion' | null;

const EventDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState(getInitialData());
  const [activeTab, setActiveTab] = useState<'contestants' | 'judges' | 'criteria' | 'settings'>('contestants');
  
  const [modalType, setModalType] = useState<ModalType>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<Contestant | null>(null);
  
  const [formName, setFormName] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formNumber, setFormNumber] = useState('');
  const [formAvatar, setFormAvatar] = useState('');
  const [formWeight, setFormWeight] = useState('25');
  const [formMaxScore, setFormMaxScore] = useState('10');

  const event = data.events.find(e => e.id === id);

  useEffect(() => {
    const unsubscribe = subscribeToUpdates(() => setData(getInitialData()));
    return () => unsubscribe();
  }, []);

  if (!event) return <div className="text-white p-20 text-center font-serif text-xl">Event not found.</div>;

  const handleSave = async () => {
    if (!formName || !id) return;
    setIsSaving(true);
    setSyncError(null);

    try {
      let response;
      if (modalType === 'contestant') {
        const contestant: Contestant = {
          id: editingId || Math.random().toString(36).substr(2, 9),
          number: parseInt(formNumber) || (event.contestants.length + 1),
          name: formName,
          location: formLocation,
          gender: Gender.NONE,
          isFinalist: editingId ? event.contestants.find(c => c.id === editingId)?.isFinalist || false : false,
          avatar: formAvatar || undefined
        };
        response = await cloudMutations.upsertContestant(id, contestant);
      } else if (modalType === 'judge') {
        const judge: Judge = {
          id: editingId || Math.random().toString(36).substr(2, 9),
          name: formName,
          code: editingId ? event.judges.find(j => j.id === editingId)?.code || '' : Math.floor(1000 + Math.random() * 9000).toString(),
          isActive: true
        };
        response = await cloudMutations.upsertJudge(id, judge);
      } else if (modalType === 'criterion') {
        const criterion: Criterion = {
          id: editingId || Math.random().toString(36).substr(2, 9),
          name: formName,
          weight: parseInt(formWeight) || 0,
          maxScore: parseInt(formMaxScore) || 10
        };
        response = await cloudMutations.upsertCriterion(id, criterion);
      }
      
      if (response?.error) {
        throw response.error;
      }

      await fetchCloudData();
      resetForm();
    } catch (err: any) {
      console.error("Save failed:", err);
      setSyncError(err.message || "A cloud synchronization error occurred. Check your database quota.");
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setModalType(null);
    setEditingId(null);
    setFormName('');
    setFormLocation('');
    setFormNumber('');
    setFormAvatar('');
    setFormWeight('25');
    setFormMaxScore('10');
    setSyncError(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB Limit for UI warnings
        alert("Image is too large. This might cause Quota Exceeded errors. Please use a compressed portrait photo.");
      }
      const reader = new FileReader();
      reader.onloadend = () => setFormAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const openEditCriterion = (crit: Criterion) => {
    setModalType('criterion');
    setEditingId(crit.id);
    setFormName(crit.name);
    setFormWeight(crit.weight.toString());
    setFormMaxScore(crit.maxScore.toString());
  };

  const openEditContestant = (c: Contestant) => {
    setModalType('contestant');
    setEditingId(c.id);
    setFormName(c.name);
    setFormLocation(c.location);
    setFormNumber(c.number.toString());
    setFormAvatar(c.avatar || '');
  };

  const openEditJudge = (j: Judge) => {
    setModalType('judge');
    setEditingId(j.id);
    setFormName(j.name);
  };

  const togglePhase = async () => {
    const nextPhase = event.currentPhase === Phase.PRELIMINARY ? Phase.FINALS : Phase.PRELIMINARY;
    if (window.confirm(`Switch to ${nextPhase}? This will reset progress tracking to the new phase requirements.`)) {
        await cloudMutations.updateEvent(event.id, { currentPhase: nextPhase });
        await fetchCloudData();
    }
  };

  const deleteItem = async (type: 'contestant' | 'judge' | 'criterion', itemId: string) => {
    if (!window.confirm(`Permanently remove this ${type}?`)) return;
    try {
      if (type === 'contestant') await cloudMutations.deleteContestant(itemId);
      else if (type === 'judge') await cloudMutations.deleteJudge(itemId);
      else if (type === 'criterion') await cloudMutations.deleteCriterion(itemId);
      await fetchCloudData();
    } catch (err) {
      alert("Failed to delete. Cloud storage may be locked.");
    }
  };

  return (
    <div className="space-y-10 animate-fadeIn max-w-7xl mx-auto px-4 lg:px-0">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end space-y-6 lg:space-y-0 pb-6 border-b border-white/5">
        <div>
          <button onClick={() => navigate('/admin')} className="text-amber-500 text-[10px] font-bold uppercase tracking-[0.3em] mb-4 flex items-center group">
            <span className="group-hover:-translate-x-1 transition-transform mr-1">←</span> Return to Dashboard
          </button>
          <h2 className="text-5xl font-serif font-bold text-white tracking-tight">{event.title}</h2>
          <div className="flex items-center space-x-4 mt-3">
            <span className="text-[9px] bg-amber-500 text-black px-3 py-1 rounded-full font-bold uppercase tracking-widest">{event.currentPhase}</span>
            <span className="text-gray-700 text-xs font-medium tracking-widest uppercase">{event.date}</span>
          </div>
        </div>
        <div className="flex space-x-4 w-full lg:w-auto">
          <button onClick={togglePhase} className="flex-1 lg:flex-none px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-white text-xs font-bold uppercase tracking-widest transition-all">
            Go to {event.currentPhase === Phase.PRELIMINARY ? 'Finals' : 'Prelims'}
          </button>
          <button onClick={() => navigate(`/public?eventId=${event.id}`)} className="flex-1 lg:flex-none px-8 py-4 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold rounded-2xl transition-all shadow-xl shadow-amber-500/20 uppercase tracking-widest">
            Live Feed
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0">
        {(['contestants', 'judges', 'criteria', 'settings'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-8 py-5 text-[10px] font-bold uppercase tracking-[0.2em] transition-all relative whitespace-nowrap ${activeTab === tab ? 'text-amber-500' : 'text-gray-500 hover:text-white'}`}>
            {tab}
            {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber-500 shadow-[0_-5px_15px_rgba(245,158,11,0.5)]"></div>}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="mt-4">
        {activeTab === 'contestants' && (
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-serif font-bold text-white">Entry Roster</h3>
              <button onClick={() => setModalType('contestant')} className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 border border-amber-500/20 rounded-xl text-[10px] font-bold text-black uppercase tracking-widest transition-all shadow-lg shadow-amber-500/20">+ Add Candidate</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {event.contestants.map(c => (
                <div key={c.id} className="glass p-5 rounded-3xl flex items-center space-x-5 border border-white/5 group relative overflow-hidden h-fit transition-all hover:border-amber-500/30">
                  {/* Portrait Thumbnail */}
                  <div 
                    onClick={() => c.avatar && setPreviewImage(c)}
                    className="w-28 h-40 rounded-2xl bg-gradient-to-br from-gray-800 to-black flex items-center justify-center font-bold text-white text-xl border border-white/10 overflow-hidden shadow-2xl flex-shrink-0 cursor-pointer relative group/avatar"
                  >
                    {c.avatar ? (
                      <>
                        <img src={c.avatar} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center">
                           <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>
                      </>
                    ) : c.number}
                  </div>

                  {/* Info Area */}
                  <div className="flex-grow min-w-0 pr-2">
                    <p className="font-bold text-white text-xl tracking-tight truncate">{c.name}</p>
                    <p className="text-[10px] text-amber-500 uppercase font-bold tracking-[0.1em] mt-0.5 truncate">#{c.number} • {c.location || 'Independent'}</p>
                    <div className="mt-4 flex items-center">
                       <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-1 rounded-md ${c.isFinalist ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'bg-white/5 text-gray-600 border border-white/5'}`}>
                         {c.isFinalist ? 'OFFICIAL FINALIST' : 'PRELIM RANK'}
                       </span>
                    </div>
                  </div>

                  {/* Actions Overlay - Always visible on hover with a smooth transition */}
                  <div className="absolute inset-0 bg-black/90 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center space-y-4 p-6 z-10">
                    <div className="flex space-x-3 w-full">
                       <button 
                        onClick={() => openEditContestant(c)} 
                        className="flex-1 py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all border border-white/10 flex items-center justify-center space-x-2"
                       >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                         <span>Modify</span>
                       </button>
                       <button 
                        onClick={() => deleteItem('contestant', c.id)} 
                        className="flex-1 py-4 bg-red-500/10 hover:bg-red-500/30 text-red-500 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all border border-red-500/20 flex items-center justify-center space-x-2"
                       >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                         <span>Purge</span>
                       </button>
                    </div>
                    <button 
                      onClick={async () => {
                        try {
                          await cloudMutations.upsertContestant(event.id, { ...c, isFinalist: !c.isFinalist });
                          await fetchCloudData();
                        } catch (err) {
                          alert("Failed to update finalist status. Quota limit may be reached.");
                        }
                      }} 
                      className={`w-full py-4 rounded-2xl text-[11px] font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center space-x-3 ${
                        c.isFinalist 
                          ? 'bg-amber-500 text-black shadow-xl shadow-amber-500/40' 
                          : 'bg-white/5 text-gray-300 hover:text-white border border-white/10 hover:border-amber-500/30'
                      }`}
                    >
                      {c.isFinalist ? (
                        <><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg><span>Finalist Active</span></>
                      ) : (
                        <span>Promote to Finals</span>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'judges' && (
          <div className="space-y-8">
             <div className="flex justify-between items-center">
              <h3 className="text-2xl font-serif font-bold text-white">Professional Jury</h3>
              <button onClick={() => setModalType('judge')} className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-bold text-white uppercase tracking-widest transition-all">+ Add Judge</button>
            </div>
            <div className="overflow-hidden glass rounded-3xl border border-white/5 shadow-2xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5">
                  <tr className="text-gray-500 font-bold uppercase tracking-[0.2em] text-[9px] border-b border-white/5">
                    <th className="px-8 py-5">Full Name</th>
                    <th className="px-8 py-5">Security Code</th>
                    <th className="px-8 py-5">Live Progress</th>
                    <th className="px-8 py-5 text-right">Management</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {event.judges.map(j => {
                    const judgeProgress = calculateJudgeProgress(event, j.id, data.scores);
                    return (
                      <tr key={j.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-8 py-6 font-bold text-white tracking-tight">{j.name}</td>
                        <td className="px-8 py-6 font-mono text-amber-500 font-bold tracking-[0.3em]">{j.code}</td>
                        <td className="px-8 py-6 min-w-[200px]">
                           <div className="flex flex-col space-y-2">
                             <div className="flex justify-between items-end">
                               <span className={`text-[8px] font-bold uppercase tracking-widest ${judgeProgress === 100 ? 'text-green-500' : 'text-gray-600'}`}>
                                 {judgeProgress === 100 ? 'BALLOT VAULTED' : 'SCORES PENDING'}
                               </span>
                               <span className="text-[10px] font-bold text-white">{judgeProgress.toFixed(0)}%</span>
                             </div>
                             <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                               <div 
                                 className={`h-full transition-all duration-700 ${judgeProgress === 100 ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'}`} 
                                 style={{ width: `${judgeProgress}%` }}
                               ></div>
                             </div>
                           </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex justify-end space-x-4">
                            <button onClick={() => openEditJudge(j)} className="text-gray-600 hover:text-amber-500 text-[10px] font-bold uppercase tracking-widest transition-colors opacity-0 group-hover:opacity-100">Edit</button>
                            <button onClick={() => deleteItem('judge', j.id)} className="text-gray-700 hover:text-red-500 text-[10px] font-bold uppercase tracking-widest transition-colors">Remove</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'criteria' && (
          <div className="space-y-8">
             <div className="flex justify-between items-center">
              <h3 className="text-2xl font-serif font-bold text-white">Scoring Framework</h3>
              <button onClick={() => setModalType('criterion')} className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-bold text-white uppercase tracking-widest transition-all">+ Add Criteria</button>
            </div>
            <div className="grid gap-6">
              {event.criteria.map(crit => (
                <div key={crit.id} className="glass p-8 rounded-[2rem] flex justify-between items-center border border-white/5 group hover:border-amber-500/20 transition-all">
                  <div className="flex-grow">
                    <h4 className="font-serif font-bold text-white text-2xl tracking-tight">{crit.name}</h4>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] mt-1">Weight: {crit.weight}% • Scale: 0-{crit.maxScore} PTS</p>
                  </div>
                  <div className="flex items-center space-x-8">
                    <div className="h-1.5 w-48 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" style={{ width: `${crit.weight}%` }}></div>
                    </div>
                    <div className="flex space-x-2">
                      <button onClick={() => openEditCriterion(crit)} className="p-2 text-gray-600 hover:text-amber-500 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></button>
                      <button onClick={() => deleteItem('criterion', crit.id)} className="p-2 text-gray-800 hover:text-red-500 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg></button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="p-8 glass rounded-[2rem] border border-dashed border-white/10 text-center">
                <p className={`text-xs font-bold uppercase tracking-[0.3em] ${event.criteria.reduce((a, b) => a + b.weight, 0) === 100 ? 'text-green-500' : 'text-amber-500'}`}>AGGREGATE WEIGHT: {event.criteria.reduce((a, b) => a + b.weight, 0)}%</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <ImageModal 
        isOpen={!!previewImage} 
        onClose={() => setPreviewImage(null)} 
        imageUrl={previewImage?.avatar} 
        title={previewImage?.name} 
        subtitle={`${previewImage?.location} • Candidate #${previewImage?.number}`}
      />

      {/* Entry Modal */}
      {modalType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="glass w-full max-w-lg p-10 rounded-[3rem] border-amber-500/20 shadow-2xl animate-scaleIn max-h-[90vh] overflow-y-auto no-scrollbar">
            <h3 className="text-3xl font-serif font-bold text-white mb-2 capitalize tracking-tight text-center">{editingId ? `Update ${modalType}` : `New ${modalType}`}</h3>
            <p className="text-[9px] text-gray-600 font-bold text-center uppercase tracking-widest mb-8">Registry Synchronization: Active</p>
            
            {syncError && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-500 text-[10px] font-bold uppercase tracking-widest text-center animate-pulse">
                Cloud Sync Error: {syncError}
              </div>
            )}

            <div className="space-y-6">
              {modalType === 'contestant' && (
                <div className="grid grid-cols-3 gap-6">
                  <div className="col-span-3 flex justify-center mb-4">
                    <div onClick={() => !isSaving && fileInputRef.current?.click()} className={`w-32 h-40 rounded-[2rem] bg-white/5 border-2 border-dashed border-white/10 hover:border-amber-500/50 transition-all cursor-pointer flex items-center justify-center overflow-hidden relative group ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      {formAvatar ? <img src={formAvatar} alt="" className="w-full h-full object-cover" /> : <span className="text-[8px] font-bold text-gray-700 uppercase tracking-widest text-center px-4">Click to Upload Portrait</span>}
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                    </div>
                  </div>
                  <div className="col-span-1">
                    <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1"># Entry ID</label>
                    <input type="number" disabled={isSaving} value={formNumber} onChange={e => setFormNumber(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white font-mono text-center" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1">Candidate Name</label>
                    <input autoFocus disabled={isSaving} type="text" value={formName} onChange={e => setFormName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white" />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1">Origin / Location Representation</label>
                    <input type="text" disabled={isSaving} value={formLocation} onChange={e => setFormLocation(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white" />
                  </div>
                </div>
              )}
              {modalType !== 'contestant' && (
                <div>
                  <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1">Descriptive Label</label>
                  <input autoFocus disabled={isSaving} type="text" value={formName} onChange={e => setFormName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white" />
                </div>
              )}
              {modalType === 'criterion' && (
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1">Weight (%)</label>
                    <input type="number" disabled={isSaving} value={formWeight} onChange={e => setFormWeight(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white font-mono text-center" />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-3 px-1">Max Scale</label>
                    <input type="number" disabled={isSaving} value={formMaxScore} onChange={e => setFormMaxScore(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white font-mono text-center" />
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-10 flex space-x-4">
               <button onClick={resetForm} disabled={isSaving} className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-gray-500 font-bold rounded-2xl transition-all uppercase text-[10px] tracking-widest">Discard</button>
               <button onClick={handleSave} disabled={isSaving} className="flex-[2] py-4 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-2xl transition-all shadow-xl shadow-amber-500/20 uppercase text-[10px] tracking-[0.2em]">
                 {isSaving ? 'Vaulting to Cloud...' : (editingId ? 'Push Updates' : 'Initialize Record')}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventDetail;
