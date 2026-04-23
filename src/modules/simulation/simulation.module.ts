import { Module } from '@nestjs/common';
import { SimulationController } from './simulation.controller';
import { SimulationGateway } from './simulation.gateway';
import { SimulationService } from './simulation.service';
import { CooldownService } from './services/cooldown.service';
import { GoalSchedulerService } from './services/goal-scheduler.service';
import { MatchService } from './services/match.service';

@Module({
  controllers: [SimulationController],
  providers: [
    SimulationService,
    SimulationGateway,
    CooldownService,
    GoalSchedulerService,
    MatchService,
  ],
  exports: [SimulationService],
})
export class SimulationModule {}
