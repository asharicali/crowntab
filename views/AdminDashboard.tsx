
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageantEvent, Phase } from '../types';
import { getInitialData, cloudMutations, subscribeToUpdates, fetchCloudData, calculateEventProgress } from '../services/db';

const AdminDashboard: React.FC = () => {
  const [data, setData] = useState(getInitialData());
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cloningId, setCloningId] = useState<string | null>(null);
  
  // Security States
  const [showDeleteSecurity, setShowDeleteSecurity] = useState(false);
  const [eventToPurge, setEventToPurge] = useState<PageantEvent | null>(null);
  const [deleteVerification, setDeleteVerification] = useState('');
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [newPasskey, setNewPasskey] = useState(data.adminPasskey);

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    const unsubscribe = subscribeToUpdates(() => setData(getInitialData()));
    return () => unsubscribe();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingEventId(null);
    setEventForm({ title: '', description: '', date: new Date().toISOString().split('T')[0] });
    setShowModal(true);
  };

  const openEditModal = (event: PageantEvent) => {
    setModalMode('edit');
    setEditingEventId(event.id);
    setEventForm({
      title: event.title,
      description: event.description,
      date: event.date
    });
    setShowModal(true);
  };

  const handleSaveEvent = async () => {
    if (!eventForm.title) return;
    setIsProcessing(true);
    
    try {
      if (modalMode === 'create') {
        const newEvent: Partial<PageantEvent> = {
          title: eventForm.title,
          description: eventForm.description,
          date: eventForm.date,
          currentPhase: Phase.PRELIMINARY,
          settings: {
            finalistsCount: 5,
            separateByGender: false,
            isPublic: false
          }
        };
        await cloudMutations.createEvent(newEvent);
      } else if (editingEventId) {
        await cloudMutations.updateEvent(editingEventId, {
          title: eventForm.title,
          description: eventForm.description,
          date: eventForm.date
        });
      }
      
      await fetchCloudData();
      setShowModal(false);
    } catch (error) {
      console.error("Cloud Error:", error);
      alert("Failed to sync changes to Supabase.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCloneEvent = async (event: PageantEvent) => {
    if (cloningId) return;
    setCloningId(event.id);
    try {
      await cloudMutations.cloneEvent(event);
      await fetchCloudData();
    } catch (err) {
      alert("Failed to clone event framework.");
    } finally {
      setCloningId(null);
    }
  };

  const initiateDelete = (event: PageantEvent) => {
    setEventToPurge(event);
    setDeleteVerification('');
    setShowDeleteSecurity(true);
  };

  const confirmPurge = async () => {
    if (!eventToPurge || deleteVerification !== eventToPurge.title) return;
    setIsProcessing(true);

    try {
      await cloudMutations.deleteEvent(eventToPurge.id);
      await fetchCloudData();
      setShowDeleteSecurity(false);
      setEventToPurge(null);
    } catch (error) {
      alert("Failed to delete event from cloud.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdatePasskey = async () => {
    if (newPasskey.length < 4) {
      alert("Passkey must be at least 4 digits.");
      return;
    }
    setIsProcessing(true);
    try {
      await cloudMutations.updatePasskey(newPasskey);
      await fetchCloudData();
      setShowPasskeyModal(false);
      alert("System Authorization Key updated successfully.");
    } catch (error) {
      alert("Failed to update passkey.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-12 animate-fadeIn">
      {/* Top Header & Security Action */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-serif font-bold text-white tracking-tight">Command Center</h2>
          <p className="text-gray-500 mt-1 font-medium text-sm">Orchestrate and manage elite pageant operations.</p>
        </div>
        <div className="flex space-x-4 w-full md:w-auto">
            <button 
              onClick={() => {
                setNewPasskey(data.adminPasskey);
                setShowPasskeyModal(true);
              }}
              className="flex-1 md:flex-none glass border-amber-500/20 text-amber-500 px-6 py-4 rounded-2xl flex items-center justify-center space-x-2 text-[10px] font-bold uppercase tracking-widest hover:bg-amber-500/5 transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              <span>Passkey Vault</span>
            </button>
            <button 
              onClick={openCreateModal}
              className="flex-1 md:flex-none bg-amber-500 hover:bg-amber-600 text-black font-bold py-4 px-8 rounded-2xl transition-all shadow-xl shadow-amber-500/20 active:scale-95 uppercase tracking-widest text-[10px]"
            >
              + Initialize Event
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {data.events.length === 0 ? (
          <div className="col-span-full py-32 text-center glass rounded-[3rem] border-dashed border-2 border-white/5">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
            </div>
            <p className="text-gray-600 font-bold uppercase tracking-widest text-xs">Registry is Empty</p>
          </div>
        ) : (
          data.events.map(event => {
            const progress = calculateEventProgress(event, data.scores);
            const isCloning = cloningId === event.id;

            return (
              <div key={event.id} className="glass p-8 rounded-[2.5rem] flex flex-col justify-between hover:border-amber-500/30 transition-all group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-white/5 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ${progress === 100 ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'}`} 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex flex-col space-y-2">
                      <span className="text-[9px] bg-amber-500/10 text-amber-500 px-3 py-1.5 rounded-full border border-amber-500/20 font-bold uppercase tracking-[0.2em] w-fit">
                        {event.currentPhase}
                      </span>
                      <span className="text-[8px] text-gray-600 font-bold uppercase tracking-widest pl-1">
                        Live Progress: {progress.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex space-x-1">
                      <button 
                        onClick={() => handleCloneEvent(event)}
                        disabled={isCloning}
                        className={`p-2 transition-colors ${isCloning ? 'text-amber-500 animate-spin' : 'text-gray-700 hover:text-amber-500'}`}
                        title="Duplicate Event framework"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"></path></svg>
                      </button>
                      <button 
                        onClick={() => openEditModal(event)} 
                        className="p-2 text-gray-700 hover:text-amber-500 transition-colors"
                        title="Edit Event Parameters"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                      </button>
                      <button 
                        onClick={() => initiateDelete(event)} 
                        className="p-2 text-gray-700 hover:text-red-500 transition-colors"
                        title="Purge Event Data"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                      </button>
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-serif font-bold text-white mb-3 tracking-tight">{event.title}</h3>
                  <p className="text-gray-500 text-sm line-clamp-2 mb-6 leading-relaxed">{event.description || 'Professional pageant event configured with CrownTab elite scoring parameters.'}</p>
                  
                  <div className="flex items-center space-x-6 text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-8">
                     <span className="flex items-center"><svg className="w-3.5 h-3.5 mr-2 text-amber-500/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>{event.date}</span>
                     <span className="flex items-center"><svg className="w-3.5 h-3.5 mr-2 text-amber-500/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>{event.contestants.length} Candidates</span>
                  </div>
                </div>

                <Link 
                  to={`/admin/event/${event.id}`}
                  className="w-full text-center py-4 bg-white/5 hover:bg-white/10 text-white text-[10px] font-bold uppercase tracking-[0.3em] rounded-2xl transition-all border border-white/5"
                >
                  Access Command detail
                </Link>
              </div>
            );
          })
        )}
      </div>

      {/* Main Creation/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-4">
          <div className="glass w-full max-w-lg p-10 rounded-[3rem] animate-scaleIn border border-amber-500/20 shadow-2xl">
            <h3 className="text-3xl font-serif font-bold text-white mb-8 tracking-tight">
              {modalMode === 'create' ? 'Initialize Event' : 'Modify Parameters'}
            </h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Event Designation</label>
                <input 
                  type="text" 
                  autoFocus
                  disabled={isProcessing}
                  value={eventForm.title}
                  onChange={e => setEventForm({...eventForm, title: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 transition-all"
                  placeholder="e.g. Global Elite 2025"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Scheduled Date</label>
                <input 
                  type="date" 
                  disabled={isProcessing}
                  value={eventForm.date}
                  onChange={e => setEventForm({...eventForm, date: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Context / Summary</label>
                <textarea 
                  disabled={isProcessing}
                  value={eventForm.description}
                  onChange={e => setEventForm({...eventForm, description: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-amber-500/50 h-32 resize-none transition-all"
                  placeholder="Narrative summary for the scoreboard..."
                />
              </div>
            </div>

            <div className="mt-10 flex space-x-4">
              <button 
                onClick={() => setShowModal(false)}
                disabled={isProcessing}
                className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-gray-600 font-bold rounded-2xl transition-all uppercase text-[10px] tracking-widest"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveEvent}
                disabled={isProcessing}
                className="flex-[2] py-4 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-2xl transition-all shadow-xl shadow-amber-500/20 uppercase text-[10px] tracking-[0.2em]"
              >
                {isProcessing ? 'Syncing...' : (modalMode === 'create' ? 'Launch System' : 'Apply Changes')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Deletion Modal */}
      {showDeleteSecurity && eventToPurge && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-xl flex items-center justify-center z-[200] p-4">
          <div className="glass w-full max-w-md p-10 rounded-[3rem] border-red-500/40 shadow-[0_0_50px_rgba(239,68,68,0.15)] animate-scaleIn text-center space-y-8">
            <div className="w-20 h-20 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-500/20 shadow-inner animate-pulse">
               <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-3xl font-serif font-bold text-white tracking-tight">System Purge</h3>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest leading-relaxed">
                You are about to permanently scrub <span className="text-red-400">"{eventToPurge.title}"</span>. 
                This action will destroy all scores, contestants, and judge records.
              </p>
            </div>

            <div className="space-y-4">
              <label className="block text-[9px] font-bold text-gray-700 uppercase tracking-[0.3em]">Type event title to authorize</label>
              <input 
                type="text"
                autoFocus
                disabled={isProcessing}
                value={deleteVerification}
                onChange={e => setDeleteVerification(e.target.value)}
                className="w-full bg-red-500/5 border border-red-500/20 rounded-2xl px-6 py-4 text-white text-center font-bold placeholder-red-900/40 focus:outline-none focus:border-red-500/50 transition-all"
                placeholder={eventToPurge.title}
              />
            </div>

            <div className="flex flex-col space-y-4 pt-4">
              <button 
                onClick={confirmPurge}
                disabled={isProcessing || deleteVerification !== eventToPurge.title}
                className="w-full py-5 bg-red-600 hover:bg-red-700 disabled:opacity-20 disabled:grayscale text-white font-bold rounded-2xl shadow-2xl shadow-red-600/20 uppercase tracking-[0.3em] text-[10px] transition-all"
              >
                {isProcessing ? 'Purging Registry...' : 'Execute Full Purge'}
              </button>
              <button 
                onClick={() => setShowDeleteSecurity(false)}
                disabled={isProcessing}
                className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 font-bold rounded-2xl transition-all uppercase tracking-widest text-[9px]"
              >
                Abort Deletion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passkey Modification Modal */}
      {showPasskeyModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[300] p-4">
          <div className="glass w-full max-sm:px-6 w-full max-w-sm p-10 rounded-[3rem] animate-scaleIn border border-amber-500/20 shadow-2xl text-center">
             <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>
             </div>
             <h3 className="text-2xl font-serif font-bold text-white mb-2">Vault Access</h3>
             <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-8">Update Master Command Passkey</p>

             <div className="space-y-6">
                <div className="text-left">
                  <label className="block text-[9px] font-bold text-gray-700 uppercase tracking-widest mb-2 px-1">New Secure Authorization Code</label>
                  <input 
                    type="text" 
                    autoFocus
                    disabled={isProcessing}
                    value={newPasskey}
                    onChange={e => setNewPasskey(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center text-2xl font-mono text-amber-400 focus:outline-none focus:border-amber-500/50 transition-all tracking-[0.5em]"
                    placeholder="1234"
                    maxLength={8}
                  />
                </div>

                <div className="flex flex-col space-y-4">
                  <button 
                    onClick={handleUpdatePasskey}
                    disabled={isProcessing}
                    className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-2xl shadow-xl shadow-amber-500/20 uppercase text-[10px] tracking-[0.2em]"
                  >
                    {isProcessing ? 'Updating Vault...' : 'Confirm New Passkey'}
                  </button>
                  <button 
                    onClick={() => setShowPasskeyModal(false)}
                    disabled={isProcessing}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-600 font-bold rounded-2xl transition-all uppercase text-[10px] tracking-widest"
                  >
                    Discard Changes
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
