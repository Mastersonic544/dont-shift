import { Notification } from 'electron';

export interface INotificationService {
  showTimerComplete(): void;
  requestPermission(): Promise<void>;
}

export class NotificationService implements INotificationService {
  showTimerComplete(): void {
    // Use Electron's Notification API
    const notification = new Notification({
      title: 'Pomodoro Complete',
      body: 'Time to take a break!',
    });
    notification.show();
  }

  async requestPermission(): Promise<void> {
    // Electron notifications don't require permission
    // This is a no-op for compatibility
  }
}
