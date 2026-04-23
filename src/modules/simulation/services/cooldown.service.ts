import { Injectable } from '@nestjs/common';
import { Clock } from '../../../common/clock/clock.service';

@Injectable()
export class CooldownService {
  constructor(private readonly _clock: Clock) {}

  public remainingMs(): number {
    return 0;
  }

  public isActive(): boolean {
    return false;
  }

  public markStarted(): void {
    // intentionally empty skeleton
  }

  public reset(): void {
    // intentionally empty skeleton
  }
}
