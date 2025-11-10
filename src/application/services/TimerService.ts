import { Timer, TimerEntity } from '../../domain/entities/Timer';
import { ITimerRepository } from '../../domain/repositories/ITimerRepository';
import { INotificationService } from '../../infrastructure/notifications/NotificationService';

export class TimerService {
  private currentTimer: TimerEntity;
  private intervalId: NodeJS.Timeout | null = null;
  private onTickCallback?: (timer: Timer) => void;
  private onCompleteCallback?: () => void;

  constructor(
    private timerRepository: ITimerRepository,
    private notificationService: INotificationService
  ) {
    this.currentTimer = TimerEntity.create();
  }

  async initialize(): Promise<void> {
    const savedTimer = await this.timerRepository.get();
    this.currentTimer = new TimerEntity(
      savedTimer.duration,
      savedTimer.remaining,
      false,
      false,
      savedTimer.lastStarted
    );
  }

  onTick(callback: (timer: Timer) => void): void {
    this.onTickCallback = callback;
  }

  onComplete(callback: () => void): void {
    this.onCompleteCallback = callback;
  }

  getTimer(): Timer {
    return this.currentTimer;
  }

  start(): void {
    if (this.currentTimer.isRunning) return;

    this.currentTimer = this.currentTimer.start();
    this.startInterval();
    this.saveTimer();
  }

  pause(): void {
    if (!this.currentTimer.isRunning) return;

    this.currentTimer = this.currentTimer.pause();
    this.stopInterval();
    this.saveTimer();
  }

  reset(): void {
    this.currentTimer = this.currentTimer.reset();
    this.stopInterval();
    this.saveTimer();
    this.onTickCallback?.(this.currentTimer);
  }

  setDuration(minutes: number): void {
    if (this.currentTimer.isRunning) return; // Can't change while running
    
    const seconds = minutes * 60;
    this.currentTimer = TimerEntity.create(seconds);
    this.saveTimer();
    this.onTickCallback?.(this.currentTimer);
  }

  private startInterval(): void {
    this.stopInterval();
    
    this.intervalId = setInterval(() => {
      const wasComplete = this.currentTimer.isComplete();
      this.currentTimer = this.currentTimer.tick();
      
      this.onTickCallback?.(this.currentTimer);

      if (this.currentTimer.isComplete() && !wasComplete) {
        this.stopInterval();
        this.notificationService.showTimerComplete();
        this.onCompleteCallback?.();
        this.saveTimer();
      }
    }, 1000);
  }

  private stopInterval(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async saveTimer(): Promise<void> {
    await this.timerRepository.save(this.currentTimer);
  }

  cleanup(): void {
    this.stopInterval();
  }
}
