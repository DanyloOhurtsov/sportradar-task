import { EventEmitter2 } from '@nestjs/event-emitter';
import { Clock } from '../../common/clock/clock.service';
import {
  CannotRestartException,
  CooldownException,
  NoActiveSimulationException,
  SimulationInProgressException,
} from '../../common/exceptions';
import { COOLDOWN_MS, SIMULATION_EVENTS, TOTAL_GOAL_TICKS } from './constants';
import { CooldownService } from './services/cooldown.service';
import { GoalSchedulerService } from './services/goal-scheduler.service';
import { MatchService } from './services/match.service';
import { SimulationService } from './simulation.service';

class SystemTimerClock extends Clock {
  public now(): number {
    return Date.now();
  }

  public setTimeout(callback: () => void, ms: number): ReturnType<typeof setTimeout> {
    return globalThis.setTimeout(callback, ms);
  }

  public clearTimeout(handle: ReturnType<typeof setTimeout>): void {
    globalThis.clearTimeout(handle);
  }
}

function buildService(): {
  service: SimulationService;
  events: EventEmitter2;
  scheduler: GoalSchedulerService;
} {
  const clock = new SystemTimerClock();
  const events = new EventEmitter2();
  const cooldown = new CooldownService(clock);
  const matches = new MatchService();
  const scheduler = new GoalSchedulerService(clock, events);
  const service = new SimulationService(clock, cooldown, matches, scheduler, events);

  events.on(SIMULATION_EVENTS.SCHEDULER_TICK, (payload) => service.handleSchedulerTick(payload));
  events.on(SIMULATION_EVENTS.SCHEDULER_COMPLETED, (payload) =>
    service.handleSchedulerCompleted(payload),
  );

  return { service, events, scheduler };
}

describe('SimulationService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts from IDLE and transitions to RUNNING', () => {
    const { service } = buildService();
    const snapshot = service.start('Katar 2023');
    expect(snapshot.status).toBe('RUNNING');
    expect(snapshot.name).toBe('Katar 2023');
    expect(snapshot.startedAt).not.toBeNull();
    expect(snapshot.finishedAt).toBeNull();
    expect(snapshot.totalGoals).toBe(0);
  });

  it('throws SimulationInProgressException when starting while RUNNING', () => {
    const { service } = buildService();
    service.start('Katar 2023');
    expect(() => service.start('Another Name')).toThrow(SimulationInProgressException);
  });

  it('throws NoActiveSimulationException when finishing in IDLE state', () => {
    const { service } = buildService();
    expect(() => service.finish()).toThrow(NoActiveSimulationException);
  });

  it('throws CannotRestartException when restart is called from IDLE', () => {
    const { service } = buildService();
    expect(() => service.restart('Katar 2023')).toThrow(CannotRestartException);
  });

  it('throws CannotRestartException when restart is called during RUNNING', () => {
    const { service } = buildService();
    service.start('Katar 2023');
    expect(() => service.restart('Katar 2023')).toThrow(CannotRestartException);
  });

  it('auto-finishes after 9 seconds with 9 total goals', () => {
    const { service } = buildService();
    service.start('Katar 2023');

    jest.advanceTimersByTime(9_000);

    const state = service.getState();
    expect(state.status).toBe('FINISHED');
    expect(state.totalGoals).toBe(TOTAL_GOAL_TICKS);
    expect(state.finishedAt).not.toBeNull();
  });

  it('manual finish before 9s stops scoring and cancels auto-finish', () => {
    const { service } = buildService();
    service.start('Katar 2023');
    jest.advanceTimersByTime(3_000);
    expect(service.getState().totalGoals).toBe(3);

    service.finish();
    const afterFinish = service.getState();
    expect(afterFinish.status).toBe('FINISHED');
    expect(afterFinish.totalGoals).toBe(3);

    jest.advanceTimersByTime(10_000);
    expect(service.getState().totalGoals).toBe(3);
    expect(service.getState().status).toBe('FINISHED');
  });

  it('enforces 5-second cooldown between starts (measured from previous start)', () => {
    const { service } = buildService();
    service.start('Katar 2023');
    jest.advanceTimersByTime(1_000);
    service.finish();
    expect(service.getState().status).toBe('FINISHED');

    expect(() => service.restart('Katar 2023')).toThrow(CooldownException);

    jest.advanceTimersByTime(COOLDOWN_MS - 1_000);
    const snapshot = service.restart('Katar 2023');
    expect(snapshot.status).toBe('RUNNING');
  });

  it('restart resets scores to 0:0 and runs again', () => {
    const { service } = buildService();
    service.start('Katar 2023');
    jest.advanceTimersByTime(9_000);
    expect(service.getState().totalGoals).toBe(TOTAL_GOAL_TICKS);

    jest.advanceTimersByTime(COOLDOWN_MS);

    const restarted = service.restart('Katar 2023');
    expect(restarted.status).toBe('RUNNING');
    expect(restarted.totalGoals).toBe(0);
    for (const match of restarted.matches) {
      expect(match.homeScore).toBe(0);
      expect(match.awayScore).toBe(0);
    }
  });

  it('emits STARTED, SCORE_UPDATED (9x), and FINISHED events during a full run', () => {
    const { service, events } = buildService();

    const started = jest.fn();
    const scoreUpdated = jest.fn();
    const finished = jest.fn();
    events.on(SIMULATION_EVENTS.STARTED, started);
    events.on(SIMULATION_EVENTS.SCORE_UPDATED, scoreUpdated);
    events.on(SIMULATION_EVENTS.FINISHED, finished);

    service.start('Katar 2023');
    jest.advanceTimersByTime(9_000);

    expect(started).toHaveBeenCalledTimes(1);
    expect(scoreUpdated).toHaveBeenCalledTimes(TOTAL_GOAL_TICKS);
    expect(finished).toHaveBeenCalledTimes(1);
  });
});
