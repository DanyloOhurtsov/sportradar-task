import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';
import type { AppConfig } from './config/configuration';
import { ConfigService } from '@nestjs/config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new DomainExceptionFilter());
  app.useWebSocketAdapter(new IoAdapter(app));

  const config = app.get(ConfigService);
  const port = config.get<AppConfig['port']>('port') ?? 3000;
  const corsOrigin = config.get<AppConfig['corsOrigin']>('corsOrigin') ?? true;
  app.enableCors({ origin: corsOrigin });

  await app.listen(port);
  Logger.log(`Application is running on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();
