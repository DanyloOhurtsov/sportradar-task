import { Injectable } from '@nestjs/common';
import { MATCH_FIXTURES } from '../constants';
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
  private matches: Match[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.matches = MATCH_FIXTURES.map((fixture) => new Match(fixture.home, fixture.away));
  }

  public getMatches(): Match[] {
    return this.matches;
  }

  public getSnapshot(): MatchSnapshot[] {
    return this.matches.map((match) => match.toJSON());
  }

  public getTotalGoals(): number {
    return this.matches.reduce((sum, match) => sum + match.homeScore + match.awayScore, 0);
  }

  public scoreRandomGoal(random: () => number = Math.random): GoalRecord {
    const teamCount = this.matches.length * 2;
    if (teamCount === 0) {
      throw new Error('No matches available for scoring.');
    }
    const pick = Math.floor(random() * teamCount);
    const matchIndex = Math.floor(pick / 2);
    const isHome = pick % 2 === 0;

    const match = this.matches[matchIndex];
    if (!match) {
      throw new Error(`Match at index ${matchIndex} not found.`);
    }

    if (isHome) {
      match.scoreHome();
    } else {
      match.scoreAway();
    }

    return {
      matchIndex,
      team: isHome ? 'home' : 'away',
      teamName: isHome ? match.home : match.away,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
    };
  }
}
