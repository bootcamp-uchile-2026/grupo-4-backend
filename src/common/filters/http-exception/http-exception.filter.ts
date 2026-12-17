import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request & { requestId?: string }>();

    let statusCode = 500;
    let error = 'INTERNAL_SERVER_ERROR';
    let message: string | string[] = 'Error interno del servidor';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();

      const detail = exception.getResponse();

      if (typeof detail === 'string') {
        message = detail;
        error = exception.name;
      } else if (typeof detail === 'object' && detail !== null) {
        const details = detail as {
          error?: string;
          message?: string | string[];
        };

        error = details.error ?? exception.name;
        message = details.message ?? exception.message;
      }
    }

    // MySQL también valida las claves foráneas si cambia una relación entre la consulta y la escritura.
    if (exception instanceof QueryFailedError && 'code' in exception) {
      if (exception.code === 'ER_ROW_IS_REFERENCED_2') {
        statusCode = 409;
        error = 'Conflict';
        message =
          'No se puede eliminar o modificar el registro porque tiene datos asociados.';
      } else if (exception.code === 'ER_NO_REFERENCED_ROW_2') {
        statusCode = 404;
        error = 'Not Found';
        message = 'El registro relacionado no existe.';
      }
    }

    if (statusCode >= 500) {
      this.logger.error(
        `[${request.requestId ?? 'sin-id'}] ${request.method} ${request.path} - ${statusCode}`,
        exception instanceof Error ? exception.stack : undefined,
      );

      error = 'INTERNAL_SERVER_ERROR';
      message = 'Error interno del servidor';
    }

    response.status(statusCode).json({
      statusCode,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.path,
      requestId: request.requestId,
    });
  }
}
