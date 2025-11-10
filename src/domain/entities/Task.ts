export interface Task {
  id: string;
  text: string;
  isChecked: boolean;
  createdAt: string;
}

export class TaskEntity implements Task {
  constructor(
    public id: string,
    public text: string,
    public isChecked: boolean,
    public createdAt: string
  ) {}

  static create(text: string): TaskEntity {
    return new TaskEntity(
      crypto.randomUUID(),
      text,
      false,
      new Date().toISOString()
    );
  }

  toggle(): TaskEntity {
    return new TaskEntity(this.id, this.text, !this.isChecked, this.createdAt);
  }

  updateText(newText: string): TaskEntity {
    return new TaskEntity(this.id, newText, this.isChecked, this.createdAt);
  }
}
