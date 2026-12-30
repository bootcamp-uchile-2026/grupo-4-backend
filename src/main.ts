import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { isIPv4 } from 'node:net';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { RequestIdMiddleware } from './common/middleware/request-id/request-id.middleware';
import { HttpExceptionFilter } from './common/filters/http-exception/http-exception.filter';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

async function bootstrap() {
  const { version } = JSON.parse(
    readFileSync(join(process.cwd(), 'package.json'), 'utf8'),
  ) as { version: string };
  const tlsDomain = process.env.TLS_DOMAIN;

  const proxy = process.env.TRUSTED_PROXY_IP?.trim();
  if (proxy && !isIPv4(proxy)) {
    throw new Error('TRUSTED_PROXY_IP debe ser la IPv4 interna de Nginx.');
  }

  const app = tlsDomain
    ? await NestFactory.create<NestExpressApplication>(AppModule, {
        bufferLogs: true,
        httpsOptions: {
          key: readFileSync(
            join('/etc/letsencrypt/live', tlsDomain, 'privkey.pem'),
          ),
          cert: readFileSync(
            join('/etc/letsencrypt/live', tlsDomain, 'fullchain.pem'),
          ),
        },
      })
    : await NestFactory.create<NestExpressApplication>(AppModule, {
        bufferLogs: true,
      });
  // Nginx reemplaza X-Forwarded-For con la IP del cliente.
  if (proxy) app.set('trust proxy', proxy);
  app.useLogger(app.get(Logger));
  app.use(new RequestIdMiddleware().use);
  // Cabeceras HTTP de seguridad
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
        },
      },
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    }),
  );

  const corsOrigins = process.env.CORS_ORIGINS ?? '*';

  app.enableCors({
    origin:
      corsOrigins === '*'
        ? '*'
        : corsOrigins.split(',').map((origin) => origin.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    exposedHeaders: ['x-request-id'],
    credentials: false,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('LaSobremesa API')
    .setDescription('API Backend para el ecommerce LaSobremesa')
    .setVersion(version)
    .addBearerAuth()
    .addGlobalParameters({
      in: 'header',
      name: 'x-request-id',
      required: false,
      description:
        'Identificador opcional de la petición. Si se omite, se genera automáticamente.',
      schema: {
        type: 'string',
      },
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // El filtro global devuelve el mismo formato para los errores de la API.
  document.components ??= {};
  document.components.schemas ??= {};
  document.components.schemas.ErrorApi = {
    type: 'object',
    required: ['statusCode', 'error', 'message', 'timestamp', 'path'],
    properties: {
      statusCode: { type: 'integer' },
      error: { type: 'string', example: 'VALIDATION_ERROR' },
      message: {
        oneOf: [
          { type: 'string' },
          { type: 'array', items: { type: 'string' } },
        ],
      },
      timestamp: { type: 'string', format: 'date-time' },
      path: { type: 'string' },
      requestId: { type: 'string' },
      campo: {
        type: 'string',
        enum: ['email', 'rut'],
        description: 'Solo en conflictos 409 por correo o RUT duplicado.',
      },
    },
  };
  for (const ruta of Object.values(document.paths)) {
    for (const operacion of [
      ruta.get,
      ruta.post,
      ruta.put,
      ruta.patch,
      ruta.delete,
    ]) {
      if (!operacion) continue;
      for (const [codigo, respuesta] of Object.entries(operacion.responses)) {
        if (!respuesta) continue;
        if (/^[45]\d{2}$/.test(codigo) && !('$ref' in respuesta)) {
          respuesta.content ??= {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorApi' },
            },
          };
        }
      }
    }
  }

  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap().catch(() => {
  process.stderr.write('No se pudo iniciar la aplicación.\n');
  process.exit(1);
});
