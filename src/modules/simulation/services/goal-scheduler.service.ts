import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Clock, TimerHandle } from '../../../common/clock/clock.service';
import { GOAL_TICK_INTERVAL_MS, SIMULATION_EVENTS, TOTAL_GOAL_TICKS } from '../constants';
import type { SchedulerCompletedEvent, SchedulerTickEvent } from '../events/simulation.events';

@Injectable()
export class GoalSchedulerService {
  private readonly logger = new Logger(GoalSchedulerService.name);
  private timers: TimerHandle[] = [];
  private running = false;

  constructor(
    private readonly clock: Clock,
    private readonly events: EventEmitter2,
  ) {}

  public isRunning(): boolean {
    return this.running;
  }

  public start(): void {
    if (this.running) {
      throw new Error('GoalSchedulerService already running.');
    }
    this.running = true;
    this.timers = [];

    for (let tick = 1; tick <= TOTAL_GOAL_TICKS; tick += 1) {
      const delay = tick * GOAL_TICK_INTERVAL_MS;
      const handle = this.clock.setTimeout(() => this.emitTick(tick), delay);
      this.timers.push(handle);
    }
  }

  public stop(): void {
    if (!this.running) {
      return;
    }
    for (const handle of this.timers) {
      this.clock.clearTimeout(handle);
    }
    this.timers = [];
    this.running = false;
  }

  private emitTick(tick: number): void {
    const payload: SchedulerTickEvent = { tickNumber: tick, secondsElapsed: tick };
    this.events.emit(SIMULATION_EVENTS.SCHEDULER_TICK, payload);

    if (tick === TOTAL_GOAL_TICKS) {
      this.running = false;
      this.timers = [];
      const completed: SchedulerCompletedEvent = { totalTicks: TOTAL_GOAL_TICKS };
      this.events.emit(SIMULATION_EVENTS.SCHEDULER_COMPLETED, completed);
    }
  }
}
