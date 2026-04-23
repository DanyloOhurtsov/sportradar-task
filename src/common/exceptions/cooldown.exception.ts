import { HttpStatus } from '@nestjs/common';
import { DomainException, DomainExceptionCode } from './domain.exception';

export class CooldownException extends DomainException {
  public readonly code: DomainExceptionCode = 'COOLDOWN_ACTIVE';
  public readonly httpStatus: number = HttpStatus.TOO_MANY_REQUESTS;

  constructor(public readonly retryAfterMs: number) {
    super(`Cooldown is active. Retry after ${Math.ceil(retryAfterMs / 1000)}s.`);
  }
}
