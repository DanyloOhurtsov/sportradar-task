import { HttpStatus } from '@nestjs/common';
import { DomainException, DomainExceptionCode } from './domain.exception';

export class CannotRestartException extends DomainException {
  public readonly code: DomainExceptionCode = 'CANNOT_RESTART';
  public readonly httpStatus: number = HttpStatus.CONFLICT;

  constructor(reason: string) {
    super(`Cannot restart simulation: ${reason}`);
  }
}
