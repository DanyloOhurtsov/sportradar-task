export const SIMULATION_DURATION_MS = 9_000;
export const GOAL_TICK_INTERVAL_MS = 1_000;
export const TOTAL_GOAL_TICKS = 9;
export const COOLDOWN_MS = 5_000;

export const NAME_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 30;
export const NAME_REGEX = /^[A-Za-z0-9\s]{8,30}$/;

export const WS_NAMESPACE = '/simulation';

export const MATCH_FIXTURES: ReadonlyArray<{ home: string; away: string }> = [
  { home: 'Germany', away: 'Poland' },
  { home: 'Brazil', away: 'Mexico' },
  { home: 'Argentina', away: 'Uruguay' },
] as const;

export const SIMULATION_EVENTS = {
  SCHEDULER_TICK: 'simulation.scheduler.tick',
  SCHEDULER_COMPLETED: 'simulation.scheduler.completed',
  STARTED: 'simulation.started',
  SCORE_UPDATED: 'simulation.score_updated',
  FINISHED: 'simulation.finished',
} as const;

export const WS_EVENTS = {
  SIMULATION_STARTED: 'simulationStarted',
  SCORE_UPDATE: 'scoreUpdate',
  SIMULATION_FINISHED: 'simulationFinished',
} as const;
