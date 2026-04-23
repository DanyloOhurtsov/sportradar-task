import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Clock } from '../../common/clock/clock.service';
import type {
  SimulationState,
  SimulationStateSnapshot,
} from './entities/simulation.entity';
import type {
  SchedulerCompletedEvent,
  SchedulerTickEvent,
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
    private readonly _clock: Clock,
    private readonly _cooldown: CooldownService,
    private readonly _matches: MatchService,
    private readonly _scheduler: GoalSchedulerService,
    private readonly _events: EventEmitter2,
  ) {}

  public getState(): SimulationStateSnapshot {
    throw new Error('SimulationService.getState not implemented');
  }

  public start(_name: string): SimulationStateSnapshot {
    throw new Error('SimulationService.start not implemented');
  }

  public finish(): SimulationStateSnapshot {
    throw new Error('SimulationService.finish not implemented');
  }

  public restart(_name: string): SimulationStateSnapshot {
    throw new Error('SimulationService.restart not implemented');
  }

  public handleSchedulerTick(_event: SchedulerTickEvent): void {
    // skeleton
  }

  public handleSchedulerCompleted(_event: SchedulerCompletedEvent): void {
    // skeleton
  }
}
