import { Task } from '../../domain/entities/Task';
import { Timer } from '../../domain/entities/Timer';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';
import { ITimerRepository } from '../../domain/repositories/ITimerRepository';
import * as fs from 'fs/promises';
import * as path from 'path';

interface StorageData {
  tasks: Task[];
  timer: {
    duration: number;
    lastStarted: string | null;
  };
}

class DataStore {
  private filePath: string;
  private data: StorageData | null = null;

  constructor(appDataPath: string) {
    this.filePath = path.join(appDataPath, 'dont-shift-data.json');
  }

  async ensureFile(): Promise<void> {
    try {
      await fs.access(this.filePath);
    } catch {
      const defaultData: StorageData = {
        tasks: [],
        timer: {
          duration: 1500,
          lastStarted: null,
        },
      };
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify(defaultData, null, 2));
    }
  }

  async loadData(): Promise<StorageData> {
    if (this.data) return this.data;

    await this.ensureFile();
    const content = await fs.readFile(this.filePath, 'utf-8');
    const parsedData = JSON.parse(content);
    
    // Validate and fix data structure
    this.data = {
      tasks: Array.isArray(parsedData.tasks) ? parsedData.tasks : [],
      timer: {
        duration: parsedData.timer?.duration && !isNaN(parsedData.timer.duration) ? parsedData.timer.duration : 1500,
        lastStarted: parsedData.timer?.lastStarted || null,
      },
    };
    
    return this.data;
  }

  async saveData(data: StorageData): Promise<void> {
    this.data = data;
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
  }
}

export class TaskRepository implements ITaskRepository {
  constructor(private store: DataStore) {}

  async getAll(): Promise<Task[]> {
    const data = await this.store.loadData();
    return data.tasks;
  }

  async save(tasks: Task[]): Promise<void> {
    const data = await this.store.loadData();
    await this.store.saveData({ ...data, tasks });
  }

  async add(task: Task): Promise<void> {
    const tasks = await this.getAll();
    tasks.push(task);
    await this.save(tasks);
  }

  async update(task: Task): Promise<void> {
    const tasks = await this.getAll();
    const index = tasks.findIndex((t) => t.id === task.id);
    if (index !== -1) {
      tasks[index] = task;
      await this.save(tasks);
    }
  }

  async delete(id: string): Promise<void> {
    const tasks = await this.getAll();
    const filtered = tasks.filter((t) => t.id !== id);
    await this.save(filtered);
  }
}

export class TimerRepository implements ITimerRepository {
  constructor(private store: DataStore) {}

  async get(): Promise<Timer> {
    const data = await this.store.loadData();
    // Ensure duration has a valid default value if undefined or invalid
    const duration = data.timer?.duration && !isNaN(data.timer.duration) ? data.timer.duration : 1500;
    return {
      duration: duration,
      remaining: duration,
      isRunning: false,
      isPaused: false,
      lastStarted: data.timer?.lastStarted || null,
    };
  }

  async save(timer: Timer): Promise<void> {
    const data = await this.store.loadData();
    await this.store.saveData({
      ...data,
      timer: {
        duration: timer.duration,
        lastStarted: timer.lastStarted,
      },
    });
  }
}

export { DataStore };
