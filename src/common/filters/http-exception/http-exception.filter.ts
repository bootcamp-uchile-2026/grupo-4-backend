import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { Request, Response } from 'express';

const errores: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'TOO_MANY_REQUESTS',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    let campo: 'email' | 'rut' | undefined;
    let statusCode = 500;
    let message: string | string[] = 'Error interno del servidor';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();

      const detail = exception.getResponse();

      if (typeof detail === 'string') {
        message = detail;
      } else if (typeof detail === 'object' && detail !== null) {
        const details = detail as {
          campo?: unknown;
          message?: string | string[];
        };

        if (
          statusCode === 409 &&
          (details.campo === 'email' || details.campo === 'rut')
        )
          campo = details.campo;
        message = details.message ?? exception.message;
      }
    }

    // MySQL también valida las claves foráneas si cambia una relación entre la consulta y la escritura.
    if (exception instanceof QueryFailedError && 'code' in exception) {
      if (exception.code === 'ER_ROW_IS_REFERENCED_2') {
        statusCode = 409;
        message =
          'No se puede eliminar o modificar el registro porque tiene datos asociados.';
      } else if (exception.code === 'ER_NO_REFERENCED_ROW_2') {
        statusCode = 404;
        message = 'El registro relacionado no existe.';
      }
    }

    if (statusCode >= 500) message = 'Error interno del servidor';

    // Un JSON inválido puede ser rechazado antes del middleware de Pino.
    if (!request.log) {
      const datos = {
        requestId: request.id,
        method: request.method,
        statusCode,
      };
      if (statusCode >= 500) this.logger.error(datos);
      else this.logger.warn(datos);
    }

    response.status(statusCode).json({
      statusCode,
      error:
        statusCode >= 500
          ? 'INTERNAL_SERVER_ERROR'
          : (errores[statusCode] ?? 'HTTP_ERROR'),
      message,
      ...(campo ? { campo } : {}),
      timestamp: new Date().toISOString(),
      path: request.path,
      requestId: request.id,
    });
  }
}
