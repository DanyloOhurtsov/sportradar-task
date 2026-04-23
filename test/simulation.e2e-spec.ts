import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Clock } from '../src/common/clock/clock.service';
import { DomainExceptionFilter } from '../src/common/filters/domain-exception.filter';
import { COOLDOWN_MS, TOTAL_GOAL_TICKS } from '../src/modules/simulation/constants';

class SystemTimerClock extends Clock {
  public now(): number {
    return Date.now();
  }

  public setTimeout(callback: () => void, ms: number): ReturnType<typeof setTimeout> {
    return globalThis.setTimeout(callback, ms);
  }

  public clearTimeout(handle: ReturnType<typeof setTimeout>): void {
    globalThis.clearTimeout(handle);
  }
}

describe('Simulation REST (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Clock)
      .useClass(SystemTimerClock)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.useRealTimers();
  });

  it('GET /simulation returns initial IDLE state', async () => {
    const res = await request(app.getHttpServer()).get('/simulation');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('IDLE');
    expect(res.body.name).toBeNull();
    expect(res.body.totalGoals).toBe(0);
    expect(res.body.matches).toHaveLength(3);
  });

  it('POST /simulation/start with a valid name returns 201 and RUNNING', async () => {
    const res = await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('RUNNING');
    expect(res.body.name).toBe('Katar 2023');
  });

  it('POST /simulation/start with invalid name returns 400', async () => {
    const res = await request(app.getHttpServer()).post('/simulation/start').send({ name: 'bad!' });
    expect(res.status).toBe(400);
  });

  it('starting twice returns 409 Conflict the second time', async () => {
    const first = await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' });
    expect(first.status).toBe(201);

    const second = await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' });
    expect(second.status).toBe(409);
    expect(second.body.code).toBe('SIMULATION_IN_PROGRESS');
  });

  it('start → finish → immediate start returns 429 with Retry-After header', async () => {
    await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' })
      .expect(201);

    await request(app.getHttpServer()).post('/simulation/finish').expect(200);

    const restart = await request(app.getHttpServer())
      .post('/simulation/restart')
      .send({ name: 'Katar 2023' });
    expect(restart.status).toBe(429);
    expect(restart.body.code).toBe('COOLDOWN_ACTIVE');
    expect(restart.headers['retry-after']).toBeDefined();
  });

  it('full flow: start → advance 9s → GET returns FINISHED with totalGoals 9', async () => {
    await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' })
      .expect(201);

    jest.advanceTimersByTime(9_000);
    await Promise.resolve();
    await Promise.resolve();

    const res = await request(app.getHttpServer()).get('/simulation');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('FINISHED');
    expect(res.body.totalGoals).toBe(TOTAL_GOAL_TICKS);
  });

  it('finish when IDLE returns 409 NoActiveSimulation', async () => {
    const res = await request(app.getHttpServer()).post('/simulation/finish');
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ACTIVE_SIMULATION');
  });

  it('restart when IDLE returns 409 CannotRestart', async () => {
    const res = await request(app.getHttpServer())
      .post('/simulation/restart')
      .send({ name: 'Katar 2023' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CANNOT_RESTART');
  });

  it('restart after cooldown elapsed resets scores and starts again', async () => {
    await request(app.getHttpServer())
      .post('/simulation/start')
      .send({ name: 'Katar 2023' })
      .expect(201);
    jest.advanceTimersByTime(9_000);
    await Promise.resolve();

    jest.advanceTimersByTime(COOLDOWN_MS);

    const res = await request(app.getHttpServer())
      .post('/simulation/restart')
      .send({ name: 'Katar 2023' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('RUNNING');
    expect(res.body.totalGoals).toBe(0);
  });
});
