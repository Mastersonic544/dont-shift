export interface Timer {
  duration: number; // in seconds
  remaining: number; // in seconds
  isRunning: boolean;
  isPaused: boolean;
  lastStarted: string | null;
}

export class TimerEntity implements Timer {
  constructor(
    public duration: number,
    public remaining: number,
    public isRunning: boolean,
    public isPaused: boolean,
    public lastStarted: string | null
  ) {}

  static create(duration: number = 1500): TimerEntity {
    // Default 25 minutes (1500 seconds)
    return new TimerEntity(duration, duration, false, false, null);
  }

  start(): TimerEntity {
    return new TimerEntity(
      this.duration,
      this.remaining,
      true,
      false,
      new Date().toISOString()
    );
  }

  pause(): TimerEntity {
    return new TimerEntity(
      this.duration,
      this.remaining,
      false,
      true,
      this.lastStarted
    );
  }

  reset(): TimerEntity {
    return new TimerEntity(this.duration, this.duration, false, false, null);
  }

  tick(): TimerEntity {
    if (!this.isRunning || this.remaining <= 0) {
      return this;
    }

    const newRemaining = Math.max(0, this.remaining - 1);
    const isStillRunning = newRemaining > 0;

    return new TimerEntity(
      this.duration,
      newRemaining,
      isStillRunning,
      this.isPaused,
      this.lastStarted
    );
  }

  isComplete(): boolean {
    return this.remaining === 0 && this.lastStarted !== null;
  }
}
