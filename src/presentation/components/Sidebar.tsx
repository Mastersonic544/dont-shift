import React, { useState, useEffect, useRef } from 'react';
import { Task } from '../../domain/entities/Task';
import { Timer } from '../../domain/entities/Timer';
import { TimerDisplay } from './TimerDisplay';
import { TaskList } from './TaskList';
import { X, FileText, Trash2 } from 'lucide-react';
import '../styles/Sidebar.css';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  timer: Timer;
  tasks: Task[];
  onTimerStart: () => void;
  onTimerPause: () => void;
  onTimerReset: () => void;
  onSetDuration?: (minutes: number) => void;
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onUpdateTask: (id: string, text: string) => void;
  onDeleteTask: (id: string) => void;
  onClearAllTasks?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  timer,
  tasks,
  onTimerStart,
  onTimerPause,
  onTimerReset,
  onSetDuration,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onClearAllTasks,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [bgColor, setBgColor] = useState(() => {
    return localStorage.getItem('bgColor') || '#1a1a1a';
  });
  const [lastSaved, setLastSaved] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const taskInputRef = useRef<HTMLInputElement>(null);

  // Update last saved time whenever tasks change
  useEffect(() => {
    if (tasks.length > 0) {
      setLastSaved(new Date().toLocaleTimeString());
    }
  }, [tasks]);

  const handleLoadFromNotes = () => {
    fileInputRef.current?.click();
  };

  const handleClearList = async () => {
    if (tasks.length === 0) return;
    
    const confirmed = window.confirm(`Are you sure you want to delete all ${tasks.length} tasks? This cannot be undone.`);
    if (confirmed) {
      // Use optimized bulk delete if available, otherwise fall back to sequential
      if (onClearAllTasks) {
        await onClearAllTasks();
      } else {
        // Fallback: Delete all tasks sequentially
        for (const task of tasks) {
          await onDeleteTask(task.id);
        }
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      // Parse text file - each line becomes a task
      const lines = text.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && !line.startsWith('#')); // Skip empty lines and comments

      // Process and add each line as a new task sequentially
      let taskCount = 0;
      for (const line of lines) {
        // Remove common list markers (-, *, •, [ ], [x])
        // Handles both "-task" and "- task" formats
        const cleanedLine = line
          .replace(/^[-*•]\s?/, '')  // Remove dash/asterisk/bullet with optional space
          .replace(/^\[[ x]\]\s?/, '')  // Remove checkbox with optional space
          .trim();
        
        if (cleanedLine) {
          // Call onAddTask and wait for it to complete
          try {
            console.log('Adding task:', cleanedLine);
            await onAddTask(cleanedLine);
            taskCount++;
            console.log('Task added successfully, total:', taskCount);
            // Wait longer to ensure each task is fully processed
            await new Promise(resolve => setTimeout(resolve, 150));
          } catch (error) {
            console.error('Error adding task:', cleanedLine, error);
          }
        }
      }
      
      console.log(`Successfully imported ${taskCount} tasks from file`);
    };

    reader.readAsText(file);
    // Reset input so same file can be loaded again
    e.target.value = '';
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskText.trim()) {
      onAddTask(newTaskText.trim());
      setNewTaskText('');
    }
  };

  // Generate color palette from base color
  const generateColorPalette = (baseColor: string) => {
    // Convert hex to RGB
    const hex = baseColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);

    // Calculate brightness (perceived luminance)
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    const isLight = brightness > 128;

    // Generate lighter shade (add 30 to each channel, max 255)
    const lighter = `rgb(${Math.min(r + 30, 255)}, ${Math.min(g + 30, 255)}, ${Math.min(b + 30, 255)})`;
    
    // Generate darker shade (subtract 40 from each channel, min 0)
    const darker = `rgb(${Math.max(r - 40, 0)}, ${Math.max(g - 40, 0)}, ${Math.max(b - 40, 0)})`;
    
    // Generate accent color (slightly lighter with more saturation)
    const accent = `rgb(${Math.min(r + 50, 255)}, ${Math.min(g + 50, 255)}, ${Math.min(b + 50, 255)})`;

    // Set text colors based on background brightness
    const textColor = isLight ? '#000000' : '#ffffff';
    const textColorSecondary = isLight ? '#333333' : '#cccccc';
    const textColorMuted = isLight ? '#666666' : '#999999';
    const borderColor = isLight ? '#cccccc' : '#444444';

    return { 
      base: baseColor, 
      lighter, 
      darker, 
      accent,
      textColor,
      textColorSecondary,
      textColorMuted,
      borderColor
    };
  };

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value;
    setBgColor(newColor);
    localStorage.setItem('bgColor', newColor);

    // Generate and apply color palette
    const palette = generateColorPalette(newColor);
    
    // Apply CSS variables to root
    document.documentElement.style.setProperty('--bg-base', palette.base);
    document.documentElement.style.setProperty('--bg-lighter', palette.lighter);
    document.documentElement.style.setProperty('--bg-darker', palette.darker);
    document.documentElement.style.setProperty('--bg-accent', palette.accent);
    document.documentElement.style.setProperty('--text-color', palette.textColor);
    document.documentElement.style.setProperty('--text-color-secondary', palette.textColorSecondary);
    document.documentElement.style.setProperty('--text-color-muted', palette.textColorMuted);
    document.documentElement.style.setProperty('--border-color', palette.borderColor);
    
    // Save palette to localStorage
    localStorage.setItem('colorPalette', JSON.stringify(palette));
  };

  useEffect(() => {
    // Load saved color and palette on mount
    const savedColor = localStorage.getItem('bgColor') || '#000000';
    setBgColor(savedColor);
    
    // Apply saved palette or generate new one
    const savedPalette = localStorage.getItem('colorPalette');
    let palette;
    if (savedPalette) {
      palette = JSON.parse(savedPalette);
    } else {
      // Generate palette from saved color
      palette = generateColorPalette(savedColor);
    }
    
    // Ensure palette has all required properties (for backwards compatibility)
    if (!palette.textColor) {
      palette = generateColorPalette(savedColor);
    }
    
    document.documentElement.style.setProperty('--bg-base', palette.base);
    document.documentElement.style.setProperty('--bg-lighter', palette.lighter);
    document.documentElement.style.setProperty('--bg-darker', palette.darker);
    document.documentElement.style.setProperty('--bg-accent', palette.accent);
    document.documentElement.style.setProperty('--text-color', palette.textColor);
    document.documentElement.style.setProperty('--text-color-secondary', palette.textColorSecondary);
    document.documentElement.style.setProperty('--text-color-muted', palette.textColorMuted);
    document.documentElement.style.setProperty('--border-color', palette.borderColor);
  }, []);

  // Auto-focus task input when sidebar opens
  useEffect(() => {
    if (isOpen && taskInputRef.current) {
      // Small delay to ensure sidebar animation completes
      setTimeout(() => {
        taskInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="sidebar-overlay">
      <div className="sidebar" style={{ background: bgColor }}>
        <button className="close-button" onClick={onClose}>
          <X size={24} />
        </button>

        <div className="sidebar-content">
          <div className="color-picker-section">
            <label htmlFor="bg-color-picker" className="color-picker-label">
              Background Color
            </label>
            <input
              id="bg-color-picker"
              type="color"
              value={bgColor}
              onChange={handleColorChange}
              className="color-picker"
            />
          </div>

          <div className="divider" />

          <TimerDisplay
            timer={timer}
            onStart={onTimerStart}
            onPause={onTimerPause}
            onReset={onTimerReset}
            onSetDuration={onSetDuration}
          />

          <div className="divider" />

          <TaskList
            tasks={tasks}
            onToggle={onToggleTask}
            onUpdate={onUpdateTask}
            onDelete={onDeleteTask}
          />

          <div className="task-input-section">
            <form onSubmit={handleAddTask} className="add-task-form">
              <input
                ref={taskInputRef}
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Add a task..."
                className="task-input"
              />
            </form>
            
            <button 
              onClick={handleLoadFromNotes}
              className="load-notes-button"
              title="Load tasks from notes file"
            >
              <FileText size={20} />
            </button>

            <button 
              onClick={handleClearList}
              className="clear-list-button"
              title="Clear all tasks"
              disabled={tasks.length === 0}
            >
              <Trash2 size={20} />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
          </div>

          {lastSaved && (
            <div className="save-status">
              Auto-saved at {lastSaved}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
