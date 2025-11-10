import { Timer } from '../entities/Timer';

export interface ITimerRepository {
  get(): Promise<Timer>;
  save(timer: Timer): Promise<void>;
}
