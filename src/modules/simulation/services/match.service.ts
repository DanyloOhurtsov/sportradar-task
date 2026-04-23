import { Injectable } from '@nestjs/common';
import { Match } from '../entities/match.entity';
import type { MatchSnapshot } from '../entities/simulation.entity';

export interface GoalRecord {
  matchIndex: number;
  team: 'home' | 'away';
  teamName: string;
  homeScore: number;
  awayScore: number;
}

@Injectable()
export class MatchService {
  public reset(): void {
    // skeleton
  }

  public getMatches(): Match[] {
    return [];
  }

  public getSnapshot(): MatchSnapshot[] {
    return [];
  }

  public getTotalGoals(): number {
    return 0;
  }

  public scoreRandomGoal(_random: () => number = Math.random): GoalRecord {
    throw new Error('MatchService.scoreRandomGoal not implemented');
  }
}
