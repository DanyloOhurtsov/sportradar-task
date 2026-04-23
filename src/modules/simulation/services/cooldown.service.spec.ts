import { Clock } from '../../../common/clock/clock.service';
import { COOLDOWN_MS } from '../constants';
import { CooldownService } from './cooldown.service';

class FakeClock extends Clock {
  private current = 0;

  public now(): number {
    return this.current;
  }

  public setTimeout(): never {
    throw new Error('Not used in these tests.');
  }

  public clearTimeout(): void {
    // no-op
  }

  public advance(ms: number): void {
    this.current += ms;
  }

  public setNow(ms: number): void {
    this.current = ms;
  }
}

describe('CooldownService', () => {
  let clock: FakeClock;
  let service: CooldownService;

  beforeEach(() => {
    clock = new FakeClock();
    service = new CooldownService(clock);
  });

  it('has no cooldown initially', () => {
    expect(service.isActive()).toBe(false);
    expect(service.remainingMs()).toBe(0);
  });

  it('blocks within the 5s window after start', () => {
    clock.setNow(10_000);
    service.markStarted();

    clock.advance(1_000);
    expect(service.isActive()).toBe(true);
    expect(service.remainingMs()).toBe(COOLDOWN_MS - 1_000);

    clock.advance(3_999);
    expect(service.isActive()).toBe(true);
    expect(service.remainingMs()).toBe(1);
  });

  it('allows after the 5s window elapses exactly', () => {
    clock.setNow(10_000);
    service.markStarted();

    clock.advance(COOLDOWN_MS);
    expect(service.isActive()).toBe(false);
    expect(service.remainingMs()).toBe(0);
  });

  it('resets cooldown', () => {
    service.markStarted();
    service.reset();
    expect(service.isActive()).toBe(false);
  });
});
