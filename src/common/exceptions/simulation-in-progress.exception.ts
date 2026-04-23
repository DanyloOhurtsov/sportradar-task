import { HttpStatus } from '@nestjs/common';
import { DomainException, DomainExceptionCode } from './domain.exception';

export class SimulationInProgressException extends DomainException {
  public readonly code: DomainExceptionCode = 'SIMULATION_IN_PROGRESS';
  public readonly httpStatus: number = HttpStatus.CONFLICT;

  constructor() {
    super('A simulation is already running.');
  }
}
