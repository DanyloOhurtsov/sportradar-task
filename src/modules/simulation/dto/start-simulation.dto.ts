import { IsString } from 'class-validator';

export class StartSimulationDto {
  @IsString({ message: 'name must be a string' })
  public readonly name!: string;
}
