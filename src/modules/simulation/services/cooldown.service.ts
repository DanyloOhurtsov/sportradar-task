import { Injectable } from '@nestjs/common';
import { Clock } from '../../../common/clock/clock.service';
import { COOLDOWN_MS } from '../constants';

@Injectable()
export class CooldownService {
  private lastStartAt: number | null = null;
  private readonly cooldownMs: number;

  constructor(private readonly clock: Clock) {
    this.cooldownMs = COOLDOWN_MS;
  }

  public remainingMs(): number {
    if (this.lastStartAt === null) {
      return 0;
    }
    const elapsed = this.clock.now() - this.lastStartAt;
    const remaining = this.cooldownMs - elapsed;
    return remaining > 0 ? remaining : 0;
  }

  public isActive(): boolean {
    return this.remainingMs() > 0;
  }

  public markStarted(): void {
    this.lastStartAt = this.clock.now();
  }

  public reset(): void {
    this.lastStartAt = null;
  }
}
