import { MATCH_FIXTURES } from '../constants';
import { MatchService } from './match.service';

describe('MatchService', () => {
  let service: MatchService;

  beforeEach(() => {
    service = new MatchService();
  });

  it('initializes 3 matches with 0:0 scores', () => {
    const snapshot = service.getSnapshot();
    expect(snapshot).toHaveLength(MATCH_FIXTURES.length);
    for (const match of snapshot) {
      expect(match.homeScore).toBe(0);
      expect(match.awayScore).toBe(0);
    }
    expect(service.getTotalGoals()).toBe(0);
  });

  it('scores a home goal when random picks an even slot', () => {
    const result = service.scoreRandomGoal(() => 0); // picks slot 0 → match 0, home
    expect(result.matchIndex).toBe(0);
    expect(result.team).toBe('home');
    expect(result.homeScore).toBe(1);
    expect(result.awayScore).toBe(0);
    expect(service.getTotalGoals()).toBe(1);
  });

  it('scores an away goal when random picks an odd slot', () => {
    const result = service.scoreRandomGoal(() => 0.2); // slot 1 → match 0, away
    expect(result.matchIndex).toBe(0);
    expect(result.team).toBe('away');
    expect(result.awayScore).toBe(1);
  });

  it('reset() clears all scores and rebuilds matches', () => {
    service.scoreRandomGoal(() => 0);
    service.scoreRandomGoal(() => 0.9);
    expect(service.getTotalGoals()).toBe(2);
    service.reset();
    expect(service.getTotalGoals()).toBe(0);
  });
});
