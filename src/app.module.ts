import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClockModule } from './common/clock/clock.module';
import { loadConfiguration } from './config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [loadConfiguration] }),
    EventEmitterModule.forRoot({ wildcard: false, verboseMemoryLeak: false }),
    ClockModule,
  ],
})
export class AppModule {}
