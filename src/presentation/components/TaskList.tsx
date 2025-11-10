import React, { useRef, useEffect } from 'react';
import { Task } from '../../domain/entities/Task';
import { TaskItem } from './TaskItem';
import '../styles/TaskList.css';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onToggle,
  onUpdate,
  onDelete,
}) => {
  const taskListRef = useRef<HTMLDivElement>(null);
  const scrollPositionRef = useRef<number>(0);

  // Save scroll position whenever it changes
  const handleScroll = () => {
    if (taskListRef.current) {
      scrollPositionRef.current = taskListRef.current.scrollTop;
    }
  };

  // Restore scroll position when component mounts or tasks change
  useEffect(() => {
    if (taskListRef.current && scrollPositionRef.current > 0) {
      taskListRef.current.scrollTop = scrollPositionRef.current;
    }
  }, [tasks]);

  return (
    <div 
      className="task-list" 
      ref={taskListRef}
      onScroll={handleScroll}
    >
      {tasks.length === 0 ? (
        <div className="empty-state">No tasks yet. Add one above!</div>
      ) : (
        tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={onToggle}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        ))
      )}
    </div>
  );
};
