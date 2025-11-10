import React, { useState } from 'react';
import { Task } from '../../domain/entities/Task';
import { Trash2 } from 'lucide-react';
import '../styles/TaskItem.css';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onToggle,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);

  const handleClick = () => {
    setIsEditing(true);
    setEditText(task.text);
  };

  const handleBlur = () => {
    if (editText.trim() && editText !== task.text) {
      onUpdate(task.id, editText.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setEditText(task.text);
      setIsEditing(false);
    }
  };

  return (
    <div className="task-item">
      <input
        type="checkbox"
        checked={task.isChecked}
        onChange={() => onToggle(task.id)}
        className="task-checkbox"
      />
      
      {isEditing ? (
        <input
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="task-edit-input"
          autoFocus
        />
      ) : (
        <span
          className={`task-text ${task.isChecked ? 'checked' : ''}`}
          onClick={handleClick}
          title="Click to edit"
        >
          {task.text}
        </span>
      )}
      
      <button
        onClick={() => onDelete(task.id)}
        className="delete-button"
        aria-label="Delete task"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
};
