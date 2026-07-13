export class Poll {
  constructor(
    public readonly id: string | undefined,
    public readonly question: string,
    public readonly startDate: Date,
    public readonly endDate: Date,
    public readonly options: Array<{ id?: string; text: string }>,
  ) {}

  get status(): 'not_started' | 'started' | 'finished' {
    const now = new Date();

    if (now < this.startDate) {
      return 'not_started';
    }

    if (now >= this.startDate && now < this.endDate) {
      return 'started';
    }

    return 'finished';
  }
}
