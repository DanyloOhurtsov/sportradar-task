import { INestApplication, ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Test, TestingModule } from '@nestjs/testing';
import type { AddressInfo } from 'net';
import { io, Socket } from 'socket.io-client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DomainExceptionFilter } from '../src/common/filters/domain-exception.filter';
import { TOTAL_GOAL_TICKS, WS_EVENTS, WS_NAMESPACE } from '../src/modules/simulation/constants';

describe('Simulation WebSocket (e2e)', () => {
  let app: INestApplication;
  let url: string;
  let client: Socket;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    app.useWebSocketAdapter(new IoAdapter(app));
    await app.listen(0);

    const server = app.getHttpServer();
    const address = server.address() as AddressInfo;
    url = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    if (client?.connected) {
      client.disconnect();
    }
    await app.close();
  });

  it('receives simulationStarted, 9x scoreUpdate, and simulationFinished for a full run', async () => {
    client = io(`${url}${WS_NAMESPACE}`, {
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise<void>((resolve, reject) => {
      client.once('connect', () => resolve());
      client.once('connect_error', (err) => reject(err));
    });

    const started: unknown[] = [];
    const updates: Array<{ secondsElapsed: number; totalGoals: number }> = [];
    const finishedPromise = new Promise<{ status: string; totalGoals: number }>((resolve) => {
      client.on(WS_EVENTS.SIMULATION_STARTED, (payload) => started.push(payload));
      client.on(WS_EVENTS.SCORE_UPDATE, (payload) => updates.push(payload));
      client.on(WS_EVENTS.SIMULATION_FINISHED, (payload) => resolve(payload));
    });

    const res = await request(url).post('/simulation/start').send({ name: 'Katar 2023' });
    expect(res.status).toBe(201);

    const finished = await finishedPromise;

    expect(started).toHaveLength(1);
    expect(updates).toHaveLength(TOTAL_GOAL_TICKS);
    expect(finished.status).toBe('FINISHED');
    expect(finished.totalGoals).toBe(TOTAL_GOAL_TICKS);

    const secondsSequence = updates.map((u) => u.secondsElapsed);
    expect(secondsSequence).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    client.disconnect();
  }, 20_000);
});
