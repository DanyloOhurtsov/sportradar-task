import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { StartSimulationDto } from './dto/start-simulation.dto';
import type { SimulationStateSnapshot } from './entities/simulation.entity';
import { SimulationService } from './simulation.service';

@Controller('simulation')
export class SimulationController {
  constructor(private readonly simulation: SimulationService) {}

  @Get()
  public getState(): SimulationStateSnapshot {
    return this.simulation.getState();
  }

  @Post('start')
  @HttpCode(HttpStatus.CREATED)
  public start(@Body() dto: StartSimulationDto): SimulationStateSnapshot {
    return this.simulation.start(dto.name);
  }

  @Post('finish')
  @HttpCode(HttpStatus.OK)
  public finish(): SimulationStateSnapshot {
    return this.simulation.finish();
  }

  @Post('restart')
  @HttpCode(HttpStatus.CREATED)
  public restart(@Body() dto: StartSimulationDto): SimulationStateSnapshot {
    return this.simulation.restart(dto.name);
  }
}
