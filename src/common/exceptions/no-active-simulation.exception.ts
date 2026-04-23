import { HttpStatus } from '@nestjs/common';
import { DomainException, DomainExceptionCode } from './domain.exception';

export class NoActiveSimulationException extends DomainException {
  public readonly code: DomainExceptionCode = 'NO_ACTIVE_SIMULATION';
  public readonly httpStatus: number = HttpStatus.CONFLICT;

  constructor() {
    super('No active simulation to finish.');
  }
}
