import { Injectable } from '@nestjs/common';

export type TimerHandle = ReturnType<typeof setTimeout>;

export abstract class Clock {
  abstract now(): number;
  abstract setTimeout(callback: () => void, ms: number): TimerHandle;
  abstract clearTimeout(handle: TimerHandle): void;
}

@Injectable()
export class SystemClock extends Clock {
  public now(): number {
    return Date.now();
  }

  public setTimeout(callback: () => void, ms: number): TimerHandle {
    return globalThis.setTimeout(callback, ms);
  }

  public clearTimeout(handle: TimerHandle): void {
    globalThis.clearTimeout(handle);
  }
}
