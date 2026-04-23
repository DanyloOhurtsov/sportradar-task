import { EventEmitter2 } from '@nestjs/event-emitter';
import { Clock } from '../../../common/clock/clock.service';
import { MATCH_FIXTURES, SIMULATION_EVENTS, TOTAL_GOAL_TICKS } from '../constants';
import { GoalSchedulerService } from './goal-scheduler.service';
import { MatchService } from './match.service';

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

describe('GoalSchedulerService', () => {
  let events: EventEmitter2;
  let scheduler: GoalSchedulerService;

  beforeEach(() => {
    jest.useFakeTimers();
    events = new EventEmitter2();
    scheduler = new GoalSchedulerService(new SystemTimerClock(), events);
  });

  afterEach(() => {
    scheduler.stop();
    jest.useRealTimers();
  });

  it('emits exactly 9 ticks over 9 seconds', () => {
    const tickHandler = jest.fn();
    const completedHandler = jest.fn();
    events.on(SIMULATION_EVENTS.SCHEDULER_TICK, tickHandler);
    events.on(SIMULATION_EVENTS.SCHEDULER_COMPLETED, completedHandler);

    scheduler.start();

    for (let s = 1; s <= TOTAL_GOAL_TICKS; s += 1) {
      jest.advanceTimersByTime(1_000);
    }

    expect(tickHandler).toHaveBeenCalledTimes(TOTAL_GOAL_TICKS);
    expect(completedHandler).toHaveBeenCalledTimes(1);
    expect(scheduler.isRunning()).toBe(false);

    const tickNumbers = tickHandler.mock.calls.map((args) => args[0].tickNumber);
    expect(tickNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('each tick, integrated with MatchService, picks a valid team from the 6 available', () => {
    const matchService = new MatchService();

    events.on(SIMULATION_EVENTS.SCHEDULER_TICK, () => {
      matchService.scoreRandomGoal();
    });

    const validTeams = new Set(MATCH_FIXTURES.flatMap((m) => [m.home, m.away]));

    scheduler.start();
    for (let s = 1; s <= TOTAL_GOAL_TICKS; s += 1) {
      jest.advanceTimersByTime(1_000);
    }

    expect(matchService.getTotalGoals()).toBe(TOTAL_GOAL_TICKS);

    const goalsPerTeam = new Map<string, number>();
    for (const match of matchService.getMatches()) {
      goalsPerTeam.set(match.home, match.homeScore);
      goalsPerTeam.set(match.away, match.awayScore);
    }
    for (const team of goalsPerTeam.keys()) {
      expect(validTeams.has(team)).toBe(true);
    }
  });

  it('stop() cancels pending timers and stops emitting', () => {
    const tickHandler = jest.fn();
    events.on(SIMULATION_EVENTS.SCHEDULER_TICK, tickHandler);

    scheduler.start();
    jest.advanceTimersByTime(1_000);
    expect(tickHandler).toHaveBeenCalledTimes(1);

    scheduler.stop();
    jest.advanceTimersByTime(10_000);
    expect(tickHandler).toHaveBeenCalledTimes(1);
    expect(scheduler.isRunning()).toBe(false);
  });

  it('throws if start() is called while already running', () => {
    scheduler.start();
    expect(() => scheduler.start()).toThrow();
  });
});
