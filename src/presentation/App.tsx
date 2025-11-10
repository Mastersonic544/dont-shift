import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Widget } from './components/Widget';
import { Task } from '../domain/entities/Task';
import { Timer } from '../domain/entities/Timer';
import './styles/App.css';

// Services will be injected via window object from main process
declare global {
  interface Window {
    electronAPI?: {
      setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => void;
      updateWidgetBounds: (bounds: { x: number; y: number; width: number; height: number }) => void;
      setSidebarState: (isOpen: boolean) => void;
      onToggleSidebar: (callback: () => void) => void;
      onCloseSidebar: (callback: () => void) => void;
      onToggleWidgetVisibility: (callback: (isVisible: boolean) => void) => void;
    };
    taskService?: {
      getAllTasks: () => Promise<Task[]>;
      addTask: (text: string) => Promise<Task>;
      toggleTask: (id: string) => Promise<void>;
      updateTaskText: (id: string, text: string) => Promise<void>;
      deleteTask: (id: string) => Promise<void>;
    };
    timerService?: {
      getTimer: () => Timer;
      start: () => void;
      pause: () => void;
      reset: () => void;
      setDuration: (minutes: number) => void;
      onTick: (callback: (timer: Timer) => void) => void;
      onComplete: (callback: () => void) => void;
    };
  }
}

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isWidgetVisible, setIsWidgetVisible] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);

  const handleOpenSidebar = () => {
    setIsSidebarOpen(true);
    if (window.electronAPI) {
      window.electronAPI.setSidebarState(true);
    }
  };

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
    if (window.electronAPI) {
      window.electronAPI.setSidebarState(false);
    }
  };
  const [timer, setTimer] = useState<Timer>({
    duration: 1500,
    remaining: 1500,
    isRunning: false,
    isPaused: false,
    lastStarted: null,
  });

  // Initialize services and load tasks on mount only
  useEffect(() => {
    // Load tasks on mount
    loadTasks();
    
    // Check if running in Electron
    if (window.taskService && window.timerService) {
      // Set up timer tick callback
      window.timerService.onTick((updatedTimer) => {
        setTimer(updatedTimer);
      });

      window.timerService.onComplete(() => {
        console.log('Timer completed!');
      });

      // Initialize timer state
      const currentTimer = window.timerService.getTimer();
      setTimer(currentTimer);
    } else {
      console.warn('Running in browser mode - services not available');
    }
  }, []); // Run only once on mount

  // Set up keyboard shortcut listeners
  useEffect(() => {
    if (window.electronAPI) {
      console.log('Setting up keyboard shortcut listeners');
      // Listen for keyboard shortcut to toggle sidebar (Shift+Alt+Left)
      window.electronAPI.onToggleSidebar(() => {
        console.log('Keyboard shortcut received - toggling sidebar');
        setIsSidebarOpen(prev => {
          const newState = !prev;
          if (window.electronAPI) {
            window.electronAPI.setSidebarState(newState);
          }
          return newState;
        });
      });
      
      // Listen for widget visibility toggle from tray menu
      window.electronAPI.onToggleWidgetVisibility((isVisible) => {
        console.log('Widget visibility toggled:', isVisible);
        setIsWidgetVisible(isVisible);
      });
    }
  }, []); // Run only once on mount

  // Local Escape key handler (only when window is focused)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isSidebarOpen) {
        console.log('Escape key pressed locally - closing sidebar');
        setIsSidebarOpen(false);
        if (window.electronAPI) {
          window.electronAPI.setSidebarState(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen]); // Re-run when sidebar state changes

  // Periodic backup save (every hour)
  useEffect(() => {
    const backupInterval = setInterval(() => {
      if (tasks.length > 0) {
        console.log('Periodic backup: Tasks saved');
        // In Electron mode, data is already saved on each change
        // In browser mode, save to localStorage as backup
        if (!window.taskService) {
          localStorage.setItem('tasks', JSON.stringify(tasks));
          localStorage.setItem('lastBackup', new Date().toISOString());
        }
      }
    }, 3600000); // 1 hour = 3600000ms

    return () => clearInterval(backupInterval);
  }, [tasks]);

  // Browser mode: Timer countdown
  useEffect(() => {
    if (!window.timerService && timer.isRunning) {
      const interval = setInterval(() => {
        setTimer(prev => {
          if (prev.remaining <= 0) {
            // Timer completed
            alert('Pomodoro completed!');
            return {
              ...prev,
              remaining: 0,
              isRunning: false,
            };
          }
          return {
            ...prev,
            remaining: prev.remaining - 1,
          };
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [timer.isRunning]);

  const loadTasks = async () => {
    if (window.taskService) {
      const allTasks = await window.taskService.getAllTasks();
      setTasks(allTasks);
    } else {
      // Browser mode: load from localStorage
      const savedTasks = localStorage.getItem('tasks');
      if (savedTasks) {
        setTasks(JSON.parse(savedTasks));
      }
    }
  };

  const handleAddTask = async (text: string) => {
    if (window.taskService) {
      await window.taskService.addTask(text);
      await loadTasks();
    } else {
      // Browser mode: use local state
      // Generate unique ID using timestamp + random number to avoid collisions
      const newTask = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        text,
        isChecked: false,
        createdAt: new Date().toISOString(),
      };
      
      // Use functional update to ensure we always have the latest state
      setTasks(prevTasks => {
        const updatedTasks = [...prevTasks, newTask];
        localStorage.setItem('tasks', JSON.stringify(updatedTasks));
        return updatedTasks;
      });
    }
  };

  const handleToggleTask = async (id: string) => {
    if (window.taskService) {
      await window.taskService.toggleTask(id);
      await loadTasks();
    } else {
      // Browser mode: toggle in local state
      const updatedTasks = tasks.map(task =>
        task.id === id ? { ...task, isChecked: !task.isChecked } : task
      );
      setTasks(updatedTasks);
      localStorage.setItem('tasks', JSON.stringify(updatedTasks));
    }
  };

  const handleUpdateTask = async (id: string, text: string) => {
    if (window.taskService) {
      await window.taskService.updateTaskText(id, text);
      await loadTasks();
    } else {
      // Browser mode: update in local state
      const updatedTasks = tasks.map(task =>
        task.id === id ? { ...task, text } : task
      );
      setTasks(updatedTasks);
      localStorage.setItem('tasks', JSON.stringify(updatedTasks));
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (window.taskService) {
      await window.taskService.deleteTask(id);
      await loadTasks();
    } else {
      // Browser mode: delete from local state
      const updatedTasks = tasks.filter(task => task.id !== id);
      setTasks(updatedTasks);
      localStorage.setItem('tasks', JSON.stringify(updatedTasks));
    }
  };

  const handleClearAllTasks = async () => {
    if (window.taskService) {
      // Electron mode: Clear all tasks at once
      // Delete each task but don't reload between each one
      const taskIds = tasks.map(t => t.id);
      for (const id of taskIds) {
        await window.taskService.deleteTask(id);
      }
      await loadTasks();
    } else {
      // Browser mode: Clear all in one operation
      setTasks([]);
      localStorage.setItem('tasks', JSON.stringify([]));
    }
  };

  const handleTimerStart = () => {
    if (window.timerService) {
      window.timerService.start();
    } else {
      // Browser mode: simple timer simulation
      setTimer(prev => ({ ...prev, isRunning: true, isPaused: false }));
    }
  };

  const handleTimerPause = () => {
    if (window.timerService) {
      window.timerService.pause();
    } else {
      // Browser mode: pause timer
      setTimer(prev => ({ ...prev, isRunning: false, isPaused: true }));
    }
  };

  const handleTimerReset = () => {
    if (window.timerService) {
      window.timerService.reset();
    } else {
      // Browser mode: reset timer
      setTimer(prev => ({ ...prev, remaining: prev.duration, isRunning: false, isPaused: false }));
    }
  };

  const handleSetDuration = (minutes: number) => {
    if (window.timerService) {
      window.timerService.setDuration(minutes);
    } else {
      // Browser mode: set duration
      const seconds = minutes * 60;
      setTimer(prev => ({ ...prev, duration: seconds, remaining: seconds }));
    }
  };

  return (
    <div className="app">
      {isWidgetVisible && (
        <Widget
          timer={timer}
          tasks={tasks.slice(0, 5)}
          onOpen={handleOpenSidebar}
          isHidden={isSidebarOpen}
        />
      )}
      
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
        timer={timer}
        tasks={tasks}
        onTimerStart={handleTimerStart}
        onTimerPause={handleTimerPause}
        onTimerReset={handleTimerReset}
        onSetDuration={handleSetDuration}
        onAddTask={handleAddTask}
        onToggleTask={handleToggleTask}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onClearAllTasks={handleClearAllTasks}
      />
    </div>
  );
}

export default App;
