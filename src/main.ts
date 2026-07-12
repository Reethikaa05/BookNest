import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { seedDatabaseIfEmpty } from './database/seeds/auto-seed';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // Auto-run database seed if empty
  const dataSource = app.get(DataSource);
  await seedDatabaseIfEmpty(dataSource);

  app.use(helmet());
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  const config = new DocumentBuilder()
    .setTitle('EN2H Booking Platform API')
    .setDescription(
      'REST API for managing services and customer bookings. Built for the EN2H Software Engineer Intern (NestJS) technical assignment.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT access token',
        in: 'header',
      },
      'access-token',
    )
    .addTag('Auth', 'Registration & login endpoints')
    .addTag('Services', 'Manage bookable services (auth required)')
    .addTag('Bookings', 'Create & manage customer bookings')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
    customSiteTitle: 'EN2H Booking Platform API Docs',
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`🚀 EN2H Booking Platform API running on: http://localhost:${port}/api/v1`);
  // eslint-disable-next-line no-console
  console.log(`📄 Swagger docs available at: http://localhost:${port}/api/docs`);
}
bootstrap();
