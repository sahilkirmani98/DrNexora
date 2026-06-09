// src/main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // CORS
  app.enableCors({
    origin: process.env['CORS_ORIGIN']?.split(',') ?? [
      'http://localhost:5173',
      'http://localhost:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Refresh-Token'],
  });

  // Validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ── Swagger / OpenAPI ──────────────────────────────────────────────────────
  if (process.env['NODE_ENV'] !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('DrNexora API')
      .setDescription(
        'RESTful API for the DrNexora clinic management platform.\n\n' +
        '**Auth**: Use `POST /api/v1/auth/login` to get a JWT, then click ' +
        '**Authorize** and enter `Bearer <token>`.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('Auth',                   'Login, refresh, logout')
      .addTag('Prescriptions',          'Create, autosave, finalize, PDF download')
      .addTag('Prescription Templates', 'CRUD + apply (usageCount increment)')
      .addTag('Medicines',              'Search, favorites, dosage presets')
      .addTag('Medicines Admin',        'Clinic admin: create/update/deactivate medicines')
      .addTag('Queue',                  'Token-based walk-in queue with calling mechanism')
      .addTag('Reports',                'Prescriptions per day/doctor, top medicines, visits')
      .addTag('Audit Logs',             'Write-operation log (admin only)')
      .addTag('Subscriptions',          'Trial, payment submit, status')
      .addTag('Patients',               'Patient registration and search')
      .addTag('Appointments',           'Appointment scheduling')
      .addTag('Clinics',                'Clinic settings')
      .addTag('Users',                  'Staff management')
      .addServer('http://localhost:4000', 'Local')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });

    console.log('\n📚 Swagger UI: http://localhost:4000/api/docs');
  }

  const port = parseInt(process.env['PORT'] ?? '4000', 10);
  await app.listen(port);

  console.log(`\n🚀 DrNexora API running on http://localhost:${port}/api/v1`);
  console.log(`   Environment : ${process.env['NODE_ENV'] ?? 'development'}`);
  console.log(`   Health      : http://localhost:${port}/api/v1/health\n`);
}

bootstrap().catch((err) => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
