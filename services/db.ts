
import { createClient } from '@supabase/supabase-js';
import { AppState, PageantEvent, Score, Phase, Criterion, Contestant, Judge, Gender } from '../types';

// Supabase Configuration using user-provided credentials
const SUPABASE_URL = 'https://nylhrrykwubwxyxqwkym.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im55bGhycnlrd3Vid3h5eHF3a3ltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg5MDg2MTcsImV4cCI6MjA4NDQ4NDYxN30.wYHLR5vxILy7oqRJvgEAYU9310mGtRB39UNAPPy_ruw';

// Initialize Supabase Client
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const STORAGE_KEY = 'crowntab_cache';
let cachedState: AppState = { events: [], scores: [], adminPasskey: '1234' };

const loadCache = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) cachedState = JSON.parse(data);
};
loadCache();

export const getInitialData = (): AppState => cachedState;

export const fetchCloudData = async (): Promise<AppState> => {
  try {
    const [
      { data: events },
      { data: contestants },
      { data: judges },
      { data: criteria },
      { data: scores },
      { data: config }
    ] = await Promise.all([
      supabase.from('events').select('*').order('created_at', { ascending: false }),
      supabase.from('contestants').select('*').order('number', { ascending: true }),
      supabase.from('judges').select('*'),
      supabase.from('criteria').select('*'),
      supabase.from('scores').select('*'),
      supabase.from('system_config').select('*').eq('key', 'admin_passkey').single()
    ]);

    const structuredEvents: PageantEvent[] = (events || []).map(e => ({
      id: e.id,
      title: e.title,
      description: e.description,
      date: e.event_date,
      currentPhase: e.current_phase as Phase,
      settings: e.settings,
      contestants: (contestants || []).filter(c => c.event_id === e.id).map(c => ({
        id: c.id,
        number: c.number,
        name: c.name,
        location: c.location,
        gender: c.gender as Gender,
        isFinalist: c.is_finalist,
        avatar: c.avatar
      })),
      judges: (judges || []).filter(j => j.event_id === e.id).map(j => ({
        id: j.id,
        name: j.name,
        code: j.code,
        isActive: j.is_active
      })),
      criteria: (criteria || []).filter(cr => cr.event_id === e.id).map(cr => ({
        id: cr.id,
        name: cr.name,
        weight: cr.weight,
        maxScore: cr.max_score
      }))
    }));

    const newState: AppState = {
      events: structuredEvents,
      scores: (scores || []).map(s => ({
        eventId: s.event_id,
        phase: s.phase as Phase,
        judgeId: s.judge_id,
        contestantId: s.contestant_id,
        criterionId: s.criterion_id,
        value: s.value,
        isLocked: s.is_locked
      })),
      adminPasskey: config?.value || '1234'
    };

    cachedState = newState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    return newState;
  } catch (error) {
    console.error("Cloud Sync Error:", error);
    return cachedState;
  }
};

export const cloudMutations = {
  createEvent: async (event: Partial<PageantEvent>) => {
    return supabase.from('events').insert({
      title: event.title,
      description: event.description,
      event_date: event.date,
      current_phase: event.currentPhase,
      settings: event.settings
    }).select();
  },
  updateEvent: async (id: string, updates: Partial<PageantEvent>) => {
    const payload: any = {};
    if (updates.title) payload.title = updates.title;
    if (updates.description) payload.description = updates.description;
    if (updates.date) payload.event_date = updates.date;
    if (updates.currentPhase) payload.current_phase = updates.currentPhase;
    if (updates.settings) payload.settings = updates.settings;
    return supabase.from('events').update(payload).eq('id', id);
  },
  deleteEvent: async (id: string) => {
    return supabase.from('events').delete().eq('id', id);
  },
  cloneEvent: async (sourceEvent: PageantEvent) => {
    const { data: newEvent, error: eError } = await supabase.from('events').insert({
      title: `${sourceEvent.title} (Copy)`,
      description: sourceEvent.description,
      event_date: sourceEvent.date,
      current_phase: sourceEvent.currentPhase,
      settings: sourceEvent.settings
    }).select().single();

    if (eError || !newEvent) throw eError;

    if (sourceEvent.criteria.length > 0) {
      const criteriaToInsert = sourceEvent.criteria.map(cr => ({
        event_id: newEvent.id,
        name: cr.name,
        weight: cr.weight,
        max_score: cr.maxScore
      }));
      await supabase.from('criteria').insert(criteriaToInsert);
    }

    if (sourceEvent.contestants.length > 0) {
      const contestantsToInsert = sourceEvent.contestants.map(c => ({
        event_id: newEvent.id,
        number: c.number,
        name: c.name,
        location: c.location,
        gender: c.gender,
        is_finalist: c.isFinalist,
        avatar: c.avatar
      }));
      await supabase.from('contestants').insert(contestantsToInsert);
    }

    if (sourceEvent.judges.length > 0) {
      const judgesToInsert = sourceEvent.judges.map(j => ({
        event_id: newEvent.id,
        name: j.name,
        code: j.code,
        is_active: j.isActive
      }));
      await supabase.from('judges').insert(judgesToInsert);
    }

    return newEvent;
  },
  upsertContestant: async (eventId: string, c: Contestant) => {
    const isNew = c.id.length < 20; 
    return supabase.from('contestants').upsert({
      id: isNew ? undefined : c.id,
      event_id: eventId,
      number: c.number,
      name: c.name,
      location: c.location,
      gender: c.gender,
      is_finalist: c.isFinalist,
      avatar: c.avatar
    });
  },
  deleteContestant: async (id: string) => {
    return supabase.from('contestants').delete().eq('id', id);
  },
  upsertJudge: async (eventId: string, j: Judge) => {
    const isNew = j.id.length < 20;
    return supabase.from('judges').upsert({
      id: isNew ? undefined : j.id,
      event_id: eventId,
      name: j.name,
      code: j.code,
      is_active: j.isActive
    });
  },
  deleteJudge: async (id: string) => {
    return supabase.from('judges').delete().eq('id', id);
  },
  upsertCriterion: async (eventId: string, cr: Criterion) => {
    const isNew = cr.id.length < 20;
    return supabase.from('criteria').upsert({
      id: isNew ? undefined : cr.id,
      event_id: eventId,
      name: cr.name,
      weight: cr.weight,
      max_score: cr.maxScore
    });
  },
  deleteCriterion: async (id: string) => {
    return supabase.from('criteria').delete().eq('id', id);
  },
  updatePasskey: async (newPasskey: string) => {
    return supabase.from('system_config').upsert({
      key: 'admin_passkey',
      value: newPasskey
    });
  }
};

export const calculateEventProgress = (event: PageantEvent, scores: Score[]) => {
  const currentPhase = event.currentPhase;
  const activeContestants = currentPhase === Phase.PRELIMINARY 
    ? event.contestants.length 
    : event.contestants.filter(c => c.isFinalist).length;
  
  if (activeContestants === 0 || event.judges.length === 0) return 0;

  const expectedScoresCount = event.judges.length * activeContestants * event.criteria.length;
  if (expectedScoresCount === 0) return 0;

  const lockedScoresCount = scores.filter(s => 
    s.eventId === event.id && 
    s.phase === currentPhase && 
    s.isLocked
  ).length;

  return (lockedScoresCount / expectedScoresCount) * 100;
};

export const calculateJudgeProgress = (event: PageantEvent, judgeId: string, scores: Score[]) => {
  const currentPhase = event.currentPhase;
  const activeContestants = currentPhase === Phase.PRELIMINARY 
    ? event.contestants.length 
    : event.contestants.filter(c => c.isFinalist).length;
  
  if (activeContestants === 0 || event.criteria.length === 0) return 0;

  const expectedScoresForJudge = activeContestants * event.criteria.length;
  const lockedScoresForJudge = scores.filter(s => 
    s.eventId === event.id && 
    s.phase === currentPhase && 
    s.judgeId === judgeId &&
    s.isLocked
  ).length;

  return (lockedScoresForJudge / expectedScoresForJudge) * 100;
};

export const saveData = async (data: AppState) => {
  cachedState = data;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

export const getSupabase = () => supabase;

export const subscribeToUpdates = (callback: () => void) => {
  const channel = supabase
    .channel('realtime-pageant-sync')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => {
      fetchCloudData().then(() => callback());
    })
    .subscribe();

  return () => { supabase.removeChannel(channel); };
};

export const calculateRanking = (event: PageantEvent, scores: Score[], phase: Phase) => {
  return event.contestants
    .filter(c => phase === Phase.PRELIMINARY || c.isFinalist)
    .map(c => {
      let totalWeightedScore = 0;
      let totalRawScore = 0;
      const relevantScores = scores.filter(s => s.eventId === event.id && s.phase === phase && s.contestantId === c.id);
      
      event.criteria.forEach(crit => {
        const critScores = relevantScores.filter(s => s.criterionId === crit.id);
        if (critScores.length > 0) {
          const avg = critScores.reduce((acc, s) => acc + s.value, 0) / critScores.length;
          totalRawScore += avg;
          totalWeightedScore += (avg / crit.maxScore) * crit.weight;
        }
      });
      return { ...c, totalWeightedScore, totalRawScore };
    })
    .sort((a, b) => b.totalWeightedScore - a.totalWeightedScore);
};
