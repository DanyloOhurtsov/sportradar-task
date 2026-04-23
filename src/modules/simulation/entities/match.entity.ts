export class Match {
  public homeScore = 0;
  public awayScore = 0;

  constructor(
    public readonly home: string,
    public readonly away: string,
  ) {}

  public resetScore(): void {
    this.homeScore = 0;
    this.awayScore = 0;
  }

  public scoreHome(): void {
    this.homeScore += 1;
  }

  public scoreAway(): void {
    this.awayScore += 1;
  }

  public toJSON(): { home: string; away: string; homeScore: number; awayScore: number } {
    return {
      home: this.home,
      away: this.away,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
    };
  }
}
