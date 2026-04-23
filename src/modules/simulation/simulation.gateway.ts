import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { SIMULATION_EVENTS, WS_EVENTS, WS_NAMESPACE } from './constants';
import type {
  SimulationFinishedEvent,
  SimulationScoreUpdatedEvent,
  SimulationStartedEvent,
} from './events/simulation.events';
import { SimulationService } from './simulation.service';

@WebSocketGateway({ namespace: WS_NAMESPACE, cors: { origin: true } })
export class SimulationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(SimulationGateway.name);

  @WebSocketServer()
  public server!: Server;

  constructor(private readonly simulation: SimulationService) {}

  public handleConnection(client: Socket): void {
    this.logger.debug(`Client connected: ${client.id}`);
  }

  public handleDisconnect(client: Socket): void {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @OnEvent(SIMULATION_EVENTS.STARTED)
  public onStarted(event: SimulationStartedEvent): void {
    this.server?.emit(WS_EVENTS.SIMULATION_STARTED, event);
  }

  @OnEvent(SIMULATION_EVENTS.SCORE_UPDATED)
  public onScoreUpdated(event: SimulationScoreUpdatedEvent): void {
    this.server?.emit(WS_EVENTS.SCORE_UPDATE, event);
  }

  @OnEvent(SIMULATION_EVENTS.FINISHED)
  public onFinished(event: SimulationFinishedEvent): void {
    this.server?.emit(WS_EVENTS.SIMULATION_FINISHED, event);
  }
}
