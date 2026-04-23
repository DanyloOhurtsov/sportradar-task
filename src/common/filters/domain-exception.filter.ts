import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { CooldownException, DomainException } from '../exceptions';

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter<DomainException> {
  public catch(exception: DomainException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof CooldownException) {
      response.setHeader('Retry-After', Math.ceil(exception.retryAfterMs / 1000).toString());
    }

    response.status(exception.httpStatus).json({
      statusCode: exception.httpStatus,
      code: exception.code,
      message: exception.message,
    });
  }
}
