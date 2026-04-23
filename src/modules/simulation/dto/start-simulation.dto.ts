import { IsString, Matches } from 'class-validator';
import { NAME_REGEX } from '../constants';

export class StartSimulationDto {
  @IsString({ message: 'name must be a string' })
  @Matches(NAME_REGEX, {
    message: 'name must be 8-30 characters long and contain only letters, digits, and whitespace',
  })
  public readonly name!: string;
}
