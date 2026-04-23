import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Clock } from '../../common/clock/clock.service';
import {
  CannotRestartException,
  CooldownException,
  NoActiveSimulationException,
  SimulationInProgressException,
} from '../../common/exceptions';
import { SIMULATION_EVENTS } from './constants';
import type {
  ScoreUpdatePayload,
  SimulationState,
  SimulationStateSnapshot,
} from './entities/simulation.entity';
import type {
  SchedulerCompletedEvent,
  SchedulerTickEvent,
  SimulationFinishedEvent,
  SimulationStartedEvent,
} from './events/simulation.events';
import { CooldownService } from './services/cooldown.service';
import { MatchService } from './services/match.service';
import { GoalSchedulerService } from './services/goal-scheduler.service';

@Injectable()
export class SimulationService {
  private readonly logger = new Logger(SimulationService.name);
  private state: SimulationState = {
    status: 'IDLE',
    name: null,
    startedAt: null,
    finishedAt: null,
  };

  constructor(
    private readonly clock: Clock,
    private readonly cooldown: CooldownService,
    private readonly matches: MatchService,
    private readonly scheduler: GoalSchedulerService,
    private readonly events: EventEmitter2,
  ) {}

  public getState(): SimulationStateSnapshot {
    return this.snapshot();
  }

  public start(name: string): SimulationStateSnapshot {
    if (this.state.status === 'RUNNING') {
      throw new SimulationInProgressException();
    }
    return this.beginRun(name);
  }

  public finish(): SimulationStateSnapshot {
    if (this.state.status !== 'RUNNING') {
      throw new NoActiveSimulationException();
    }
    return this.completeRun();
  }

  public restart(name: string): SimulationStateSnapshot {
    if (this.state.status === 'IDLE') {
      throw new CannotRestartException('simulation has never been started.');
    }
    if (this.state.status === 'RUNNING') {
      throw new CannotRestartException('a simulation is still running.');
    }
    return this.beginRun(name);
  }

  @OnEvent(SIMULATION_EVENTS.SCHEDULER_TICK)
  public handleSchedulerTick(event: SchedulerTickEvent): void {
    if (this.state.status !== 'RUNNING') {
      return;
    }
    const goal = this.matches.scoreRandomGoal();
    const payload: ScoreUpdatePayload = {
      matchIndex: goal.matchIndex,
      homeScore: goal.homeScore,
      awayScore: goal.awayScore,
      totalGoals: this.matches.getTotalGoals(),
      secondsElapsed: event.secondsElapsed,
    };
    this.events.emit(SIMULATION_EVENTS.SCORE_UPDATED, payload);
  }

  @OnEvent(SIMULATION_EVENTS.SCHEDULER_COMPLETED)
  public handleSchedulerCompleted(_event: SchedulerCompletedEvent): void {
    if (this.state.status !== 'RUNNING') {
      return;
    }
    this.completeRun();
  }

  private beginRun(name: string): SimulationStateSnapshot {
    const remaining = this.cooldown.remainingMs();
    if (remaining > 0) {
      throw new CooldownException(remaining);
    }

    this.matches.reset();
    const startedAt = this.clock.now();
    this.state = {
      status: 'RUNNING',
      name,
      startedAt,
      finishedAt: null,
    };
    this.cooldown.markStarted();
    this.scheduler.start();

    const snapshot = this.snapshot();
    const startedEvent: SimulationStartedEvent = snapshot;
    this.events.emit(SIMULATION_EVENTS.STARTED, startedEvent);
    return snapshot;
  }

  private completeRun(): SimulationStateSnapshot {
    if (this.state.status !== 'RUNNING') {
      throw new NoActiveSimulationException();
    }
    this.scheduler.stop();
    this.state = {
      status: 'FINISHED',
      name: this.state.name,
      startedAt: this.state.startedAt,
      finishedAt: this.clock.now(),
    };
    const snapshot = this.snapshot();
    const finishedEvent: SimulationFinishedEvent = snapshot;
    this.events.emit(SIMULATION_EVENTS.FINISHED, finishedEvent);
    return snapshot;
  }

  private snapshot(): SimulationStateSnapshot {
    return {
      name: this.state.name,
      status: this.state.status,
      startedAt:
        this.state.startedAt !== null ? new Date(this.state.startedAt).toISOString() : null,
      finishedAt:
        this.state.finishedAt !== null ? new Date(this.state.finishedAt).toISOString() : null,
      totalGoals: this.matches.getTotalGoals(),
      matches: this.matches.getSnapshot(),
    };
  }
}
