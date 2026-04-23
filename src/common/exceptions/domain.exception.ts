export type DomainExceptionCode =
  | 'SIMULATION_IN_PROGRESS'
  | 'NO_ACTIVE_SIMULATION'
  | 'CANNOT_RESTART'
  | 'COOLDOWN_ACTIVE';

export abstract class DomainException extends Error {
  public abstract readonly code: DomainExceptionCode;
  public abstract readonly httpStatus: number;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
