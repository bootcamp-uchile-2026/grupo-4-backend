
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { LoggingInterceptor } from './common/interceptors/logging/logging.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception/http-exception.filter';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

async function bootstrap() {

  const tlsDomain = process.env.TLS_DOMAIN;
  
  const app = tlsDomain
  ? await NestFactory.create(AppModule, {
      httpsOptions: {
        key: readFileSync(
          join('/etc/letsencrypt/live', tlsDomain, 'privkey.pem'),
        ),
        cert: readFileSync(
          join('/etc/letsencrypt/live', tlsDomain, 'fullchain.pem'),
        ),
      },
    })
  : await NestFactory.create(AppModule);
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
    credentials: false,
  });

  app.useGlobalInterceptors(new LoggingInterceptor());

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
    .setVersion('1.3.0')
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

  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap().catch((error: unknown) => {
  console.error('No se pudo iniciar la aplicación:', error);
  process.exit(1);
});
