import { Task, TaskEntity } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class TaskService {
  constructor(private taskRepository: ITaskRepository) {}

  async getAllTasks(): Promise<Task[]> {
    return await this.taskRepository.getAll();
  }

  async addTask(text: string): Promise<Task> {
    const task = TaskEntity.create(text);
    await this.taskRepository.add(task);
    return task;
  }

  async toggleTask(taskId: string): Promise<void> {
    const tasks = await this.taskRepository.getAll();
    const task = tasks.find((t) => t.id === taskId);
    
    if (task) {
      const taskEntity = new TaskEntity(
        task.id,
        task.text,
        task.isChecked,
        task.createdAt
      );
      const toggled = taskEntity.toggle();
      await this.taskRepository.update(toggled);
    }
  }

  async updateTaskText(taskId: string, newText: string): Promise<void> {
    const tasks = await this.taskRepository.getAll();
    const task = tasks.find((t) => t.id === taskId);
    
    if (task) {
      const taskEntity = new TaskEntity(
        task.id,
        task.text,
        task.isChecked,
        task.createdAt
      );
      const updated = taskEntity.updateText(newText);
      await this.taskRepository.update(updated);
    }
  }

  async deleteTask(taskId: string): Promise<void> {
    await this.taskRepository.delete(taskId);
  }
}
