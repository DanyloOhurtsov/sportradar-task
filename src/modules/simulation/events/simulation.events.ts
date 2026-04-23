import type { ScoreUpdatePayload, SimulationStateSnapshot } from '../entities/simulation.entity';

export interface SchedulerTickEvent {
  tickNumber: number;
  secondsElapsed: number;
}

export interface SchedulerCompletedEvent {
  totalTicks: number;
}

export type SimulationStartedEvent = SimulationStateSnapshot;
export type SimulationFinishedEvent = SimulationStateSnapshot;
export type SimulationScoreUpdatedEvent = ScoreUpdatePayload;
