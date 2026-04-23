import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { StartSimulationDto } from './start-simulation.dto';

async function validateDto(payload: unknown): Promise<string[]> {
  const instance = plainToInstance(StartSimulationDto, payload);
  const errors = await validate(instance as object);
  return errors.flatMap((err) => Object.values(err.constraints ?? {}));
}

describe('StartSimulationDto', () => {
  it('accepts a valid name like "Katar 2023"', async () => {
    const errors = await validateDto({ name: 'Katar 2023' });
    expect(errors).toHaveLength(0);
  });

  it('accepts a name at min length (8 chars)', async () => {
    const errors = await validateDto({ name: 'AbCdEfGh' });
    expect(errors).toHaveLength(0);
  });

  it('accepts a name at max length (30 chars)', async () => {
    const errors = await validateDto({ name: 'A'.repeat(30) });
    expect(errors).toHaveLength(0);
  });

  it('rejects a name that is too short', async () => {
    const errors = await validateDto({ name: 'short' });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects a 31-character name', async () => {
    const errors = await validateDto({ name: 'A'.repeat(31) });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects names with disallowed characters', async () => {
    const errors = await validateDto({ name: 'bad-name!' });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects non-string values', async () => {
    const errors = await validateDto({ name: 12345678 });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects when name is missing', async () => {
    const errors = await validateDto({});
    expect(errors.length).toBeGreaterThan(0);
  });
});
