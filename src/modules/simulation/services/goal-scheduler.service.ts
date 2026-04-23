import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Clock } from '../../../common/clock/clock.service';

@Injectable()
export class GoalSchedulerService {
  private readonly logger = new Logger(GoalSchedulerService.name);
  private running = false;

  constructor(
    private readonly _clock: Clock,
    private readonly _events: EventEmitter2,
  ) {}

  public isRunning(): boolean {
    return this.running;
  }

  public start(): void {
    throw new Error('GoalSchedulerService.start not implemented');
  }

  public stop(): void {
    // skeleton
  }
}
