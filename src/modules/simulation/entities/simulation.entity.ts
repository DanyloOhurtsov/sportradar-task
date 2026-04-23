export type SimulationStatus = 'IDLE' | 'RUNNING' | 'FINISHED';

export interface MatchSnapshot {
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
}

interface IdleState {
  status: 'IDLE';
  name: null;
  startedAt: null;
  finishedAt: null;
}

interface RunningState {
  status: 'RUNNING';
  name: string;
  startedAt: number;
  finishedAt: null;
}

interface FinishedState {
  status: 'FINISHED';
  name: string;
  startedAt: number;
  finishedAt: number;
}

export type SimulationState = IdleState | RunningState | FinishedState;

export interface SimulationStateSnapshot {
  name: string | null;
  status: SimulationStatus;
  startedAt: string | null;
  finishedAt: string | null;
  totalGoals: number;
  matches: MatchSnapshot[];
}

export interface ScoreUpdatePayload {
  matchIndex: number;
  homeScore: number;
  awayScore: number;
  totalGoals: number;
  secondsElapsed: number;
}
