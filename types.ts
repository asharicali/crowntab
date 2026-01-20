
export enum Phase {
  PRELIMINARY = 'PRELIMINARY',
  FINALS = 'FINALS'
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  NONE = 'NONE'
}

export interface Criterion {
  id: string;
  name: string;
  weight: number; // percentage
  maxScore: number;
}

export interface Contestant {
  id: string;
  number: number;
  name: string;
  location: string; // New field for representation
  gender: Gender;
  isFinalist: boolean;
  avatar?: string;
}

export interface Judge {
  id: string;
  name: string;
  code: string; // Unique login code
  isActive: boolean;
}

export interface Score {
  eventId: string;
  phase: Phase;
  judgeId: string;
  contestantId: string;
  criterionId: string;
  value: number;
  isLocked: boolean;
}

export interface PageantEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  criteria: Criterion[];
  contestants: Contestant[];
  judges: Judge[];
  currentPhase: Phase;
  settings: {
    finalistsCount: number;
    separateByGender: boolean;
    isPublic: boolean;
  };
}

export interface AppState {
  events: PageantEvent[];
  scores: Score[];
  adminPasskey: string;
}
